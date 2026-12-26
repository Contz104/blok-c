/**
 * BLOK C — Sistem Peristiwa Paranormal (Phase 06 / Milestone 03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memuatkan dan menilai peristiwa paranormal merentasi 7 kategori mengikut lokasi,
 * chapter, Story Flags, bukti dan syarat cerita. Menyokong Player Freedom penuh
 * (pemain boleh menyiasat atau mengabaikan gangguan tanpa hukuman rawak).
 */

import { EVENTS } from "../core/event-bus.js";
import { evaluateConditions } from "../engine/condition-evaluator.js";

function interpolateText(text, state) {
  if (typeof text !== "string") return "";
  const playerName = state?.player?.name?.trim() || "Kau";
  return text.replace(/\{playerName\}/g, playerName);
}

export class EventSystem {
  /**
   * @param {{ config: object, eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager, storyFoundation: import("../engine/story-foundation.js").StoryFoundation, fearSystem: import("./fear-system.js").FearSystem, playerStatus: import("./player-status.js").PlayerStatusSystem, atmosphere: import("./horror-atmosphere.js").HorrorAtmosphereSystem, consequenceSystem: import("./consequence-system.js").ConsequenceSystem, evidenceSystem: import("./evidence.js").EvidenceSystem, playerFreedom: import("./player-freedom.js").PlayerFreedomSystem }} options
   */
  constructor({
    config,
    eventBus,
    stateManager,
    storyFoundation,
    fearSystem,
    playerStatus,
    atmosphere,
    consequenceSystem,
    evidenceSystem,
    playerFreedom
  }) {
    this._config = config;
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._storyFoundation = storyFoundation;
    this._fearSystem = fearSystem;
    this._playerStatus = playerStatus;
    this._atmosphere = atmosphere;
    this._consequenceSystem = consequenceSystem;
    this._evidenceSystem = evidenceSystem;
    this._playerFreedom = playerFreedom;

    this._events = new Map();
    this._loaded = false;
    this._boundListeners = false;
  }

  async init() {
    const path = this._config.environment.dataPaths.events;
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Gagal memuatkan data peristiwa paranormal (${path}): HTTP ${res.status}`);
    }

    const payload = await res.json();
    if (!payload || !Array.isArray(payload.events)) {
      throw new Error("Format fail events.json tidak sah.");
    }

    this._events.clear();
    for (const evt of payload.events) {
      if (!evt?.id || !evt?.name || !evt?.category) {
        throw new Error("Setiap rekod peristiwa dalam events.json mesti mempunyai 'id', 'name' dan 'category'.");
      }
      this._events.set(evt.id, Object.freeze({ ...evt }));
    }

    if (!this._boundListeners) {
      this._eventBus.on(EVENTS.LOCATION_ENTERED, ({ locationId }) => {
        if (locationId) {
          this.evaluateLocationTriggers(locationId);
        }
      });
      this._boundListeners = true;
    }

    this._loaded = true;
    return this.getAllEvents();
  }

  isLoaded() {
    return this._loaded;
  }

  getEvent(eventId) {
    return this._events.get(eventId) ?? null;
  }

  getAllEvents() {
    return Array.from(this._events.values());
  }

  getActiveEvent() {
    const activeId = this._stateManager.getSection("horror").activeEventId;
    if (!activeId) return null;
    const def = this.getEvent(activeId);
    if (!def) return null;
    return {
      ...def,
      description: interpolateText(def.description, this._stateManager.getState())
    };
  }

  isEventCompleted(eventId) {
    const horror = this._stateManager.getSection("horror");
    return (horror.completedEvents || []).includes(eventId);
  }

  isEventIgnored(eventId) {
    const horror = this._stateManager.getSection("horror");
    return (horror.ignoredEvents || []).includes(eventId);
  }

  /**
   * Semak sama ada sesuatu peristiwa paranormal layak dicetuskan pada keadaan sekarang.
   * @param {object} evt
   * @param {string} locationId
   * @returns {{ eligible: boolean, reason?: string }}
   */
  checkEventEligibility(evt, locationId = this._stateManager.getSection("currentLocation")) {
    if (!evt) return { eligible: false, reason: "not_found" };

    // 1. Semak lokasi dibenarkan
    if (Array.isArray(evt.locations) && evt.locations.length > 0 && !evt.locations.includes(locationId)) {
      return { eligible: false, reason: "wrong_location" };
    }

    const state = this._stateManager.getState();
    const horror = state.horror || {};

    // 2. Semak repeatability & cooldown
    if (!evt.repeatable) {
      if ((horror.completedEvents || []).includes(evt.id) || (horror.ignoredEvents || []).includes(evt.id)) {
        return { eligible: false, reason: "already_completed" };
      }
    } else if (evt.cooldownMs > 0) {
      const lastTs = horror.lastTriggeredAt?.[evt.id];
      if (lastTs && (Date.now() - lastTs) < evt.cooldownMs) {
        return { eligible: false, reason: "on_cooldown" };
      }
    }

    // 3. Semak julat chapter
    const chapters = this._storyFoundation.getAllChapters();
    const currentChap = this._storyFoundation.getCurrentChapter();
    const order = currentChap?.order ?? 1;
    if (evt.chapterRange) {
      if (Number.isFinite(evt.chapterRange.minOrder) && order < evt.chapterRange.minOrder) {
        return { eligible: false, reason: "chapter_too_early" };
      }
      if (Number.isFinite(evt.chapterRange.maxOrder) && order > evt.chapterRange.maxOrder) {
        return { eligible: false, reason: "chapter_too_late" };
      }
    }

    // 4. Semak Story Flags & bukti wajib
    const flags = state.storyFlags || {};
    if (Array.isArray(evt.requiredFlags)) {
      for (const f of evt.requiredFlags) {
        if (!flags[f]) return { eligible: false, reason: `missing_flag:${f}` };
      }
    }

    if (Array.isArray(evt.requiredEvidence)) {
      for (const evId of evt.requiredEvidence) {
        if (!this._stateManager.hasEvidence(evId)) {
          return { eligible: false, reason: `missing_evidence:${evId}` };
        }
      }
    }

    // 5. Semak triggerConditions lanjutan melalui ConditionEvaluator
    if (evt.triggerConditions) {
      const passed = evaluateConditions(evt.triggerConditions, { state, chapters });
      if (!passed) return { eligible: false, reason: "conditions_not_met" };
    }

    return { eligible: true };
  }

  /**
   * Nilai peristiwa paranormal paling berkeutamaan yang layak dicetuskan di lokasi semasa.
   * @param {string} [locationId]
   */
  evaluateLocationTriggers(locationId = this._stateManager.getSection("currentLocation")) {
    const candidates = this.getAllEvents()
      .filter((evt) => this.checkEventEligibility(evt, locationId).eligible)
      .sort((a, b) => (b.priority || 0) - (a.priority || 0));

    if (candidates.length === 0) {
      return null;
    }

    return this.triggerEvent(candidates[0].id);
  }

  /**
   * Cetuskan satu peristiwa paranormal beserta kesan Fear, Focus, visual dan audio.
   * @param {string} eventId
   * @param {{ force?: boolean }} [options]
   */
  triggerEvent(eventId, { force = false } = {}) {
    const evt = this.getEvent(eventId);
    if (!evt) {
      return { ok: false, reason: "event_not_found" };
    }

    const currentLoc = this._stateManager.getSection("currentLocation");
    if (!force) {
      const check = this.checkEventEligibility(evt, currentLoc);
      if (!check.eligible) {
        return { ok: false, reason: check.reason };
      }
    }

    if (Number.isFinite(evt.fearDelta) && evt.fearDelta > 0) {
      this._fearSystem.increaseFear(evt.fearDelta, {
        source: evt.id,
        reason: evt.name
      });
    }

    if (Number.isFinite(evt.focusDelta) && evt.focusDelta !== 0) {
      this._playerStatus.adjustFocus(evt.focusDelta, evt.name);
    }

    const visualResult = evt.visualEffect
      ? this._atmosphere.triggerVisualEffect(evt.visualEffect)
      : { played: false };
    const audioResult = evt.audioCue
      ? this._atmosphere.playAudioCue(evt.audioCue)
      : { played: false };

    if (evt.consequences && this._consequenceSystem) {
      this._consequenceSystem.applyImmediateEffects(`paranormalEvent:${evt.id}`, evt.consequences);
    }

    const now = Date.now();
    this._stateManager.updateHorror((h) => {
      h.activeEventId = evt.id;
      h.lastTriggeredAt[evt.id] = now;
      if (!evt.repeatable && !h.completedEvents.includes(evt.id)) {
        h.completedEvents.push(evt.id);
      }
      h.eventHistory.push({
        id: evt.id,
        name: evt.name,
        category: evt.category,
        locationId: currentLoc,
        chapterId: this._stateManager.getSection("currentChapter"),
        timestamp: new Date(now).toISOString()
      });
      return h;
    });

    const rendered = {
      ...evt,
      description: interpolateText(evt.description, this._stateManager.getState()),
      visualResult,
      audioResult
    };

    this._eventBus.emit(EVENTS.PARANORMAL_EVENT_TRIGGERED, rendered);
    return { ok: true, event: rendered };
  }

  /**
   * Player Freedom: Pemain memilih menyiasat gangguan paranormal yang sedang berlaku.
   * @param {string} [eventId]
   */
  investigateActiveEvent(eventId = this._stateManager.getSection("horror").activeEventId) {
    const evt = this.getEvent(eventId);
    if (!evt) return { ok: false, reason: "no_active_event" };

    const inv = evt.investigateResult || {};
    if (inv.note && this._evidenceSystem) {
      this._evidenceSystem.addNote(inv.note);
    }
    if (inv.consequences && this._consequenceSystem) {
      this._consequenceSystem.applyImmediateEffects(`paranormalInvestigate:${evt.id}`, inv.consequences);
    }

    this._stateManager.updateHorror((h) => {
      if (h.activeEventId === evt.id) h.activeEventId = null;
      if (!h.completedEvents.includes(evt.id)) h.completedEvents.push(evt.id);
      return h;
    });

    const resolution = {
      ok: true,
      eventId: evt.id,
      action: "investigated",
      text: inv.text || "Kau meneliti gangguan itu dengan lebih dekat."
    };

    this._eventBus.emit(EVENTS.PARANORMAL_EVENT_RESOLVED, resolution);
    return resolution;
  }

  /**
   * Player Freedom: Pemain bebas mengabaikan gangguan paranormal tanpa hukuman rawak.
   * @param {string} [eventId]
   */
  ignoreActiveEvent(eventId = this._stateManager.getSection("horror").activeEventId) {
    const evt = this.getEvent(eventId);
    if (!evt) return { ok: false, reason: "no_active_event" };

    this._stateManager.updateHorror((h) => {
      if (h.activeEventId === evt.id) h.activeEventId = null;
      if (!h.ignoredEvents.includes(evt.id)) h.ignoredEvents.push(evt.id);
      return h;
    });

    this._playerFreedom?.recordAction({
      id: `ignored_event_${evt.id}`,
      type: "ignore_paranormal",
      targetId: evt.id,
      summary: `Memilih untuk mengabaikan gangguan '${evt.name}'.`
    });

    const resolution = {
      ok: true,
      eventId: evt.id,
      action: "ignored",
      text: evt.ignoreResult || "Kau memilih untuk mengabaikan gangguan itu dan terus bergerak."
    };

    this._eventBus.emit(EVENTS.PARANORMAL_EVENT_RESOLVED, resolution);
    return resolution;
  }
}
