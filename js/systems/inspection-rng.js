/**
 * BLOK C — Sistem Kejadian Paranormal Rawak Terkawal (v1.0.4)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memuatkan definisi kejadian rawak dari js/data/random-encounters.json dan
 * menilai kelayakan penuh berdasarkan lokasi, chapter, interaksi, Story Flags
 * (required/excluded), tahap ketakutan minimum, kebarangkalian, dan peraturan ulangan.
 *
 * Sebahagian interaksi kekal normal sepenuhnya (normalOutcomeChance), dan sejarah
 * kejadian direkodkan dalam StateManager.horror.randomEncounters supaya terpelihara
 * merentas Save & Load tanpa ulangan tidak munasabah.
 */

import { GAME_CONFIG } from "../core/config.js";

const ELIGIBLE_ACTIONS = new Set(["inspect", "investigate", "open"]);

export class InspectionRngSystem {
  /**
   * @param {{
   *   config?: object,
   *   stateManager: import("../core/state-manager.js").StateManager,
   *   storyFoundation?: import("../engine/story-foundation.js").StoryFoundation,
   *   fearSystem?: import("./fear-system.js").FearSystem,
   *   playerStatus?: import("./player-status.js").PlayerStatusSystem,
   *   atmosphere?: import("./horror-atmosphere.js").HorrorAtmosphereSystem,
   *   evidenceSystem?: import("./evidence.js").EvidenceSystem,
   *   consequenceSystem?: import("./consequence-system.js").ConsequenceSystem
   * }} options
   */
  constructor({
    config = GAME_CONFIG,
    stateManager,
    storyFoundation = null,
    fearSystem = null,
    playerStatus = null,
    atmosphere = null,
    evidenceSystem = null,
    consequenceSystem = null
  }) {
    this._config = config;
    this._stateManager = stateManager;
    this._storyFoundation = storyFoundation;
    this._fearSystem = fearSystem;
    this._playerStatus = playerStatus;
    this._atmosphere = atmosphere;
    this._evidenceSystem = evidenceSystem;
    this._consequenceSystem = consequenceSystem;

    this._encounters = [];
    this._normalOutcomeChance = 0.35;
    this._loaded = false;
  }

  async init() {
    const path = this._config.environment?.dataPaths?.randomEncounters || "./js/data/random-encounters.json";
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Gagal memuatkan data kejadian rawak (${path}): HTTP ${res.status}`);
    }
    const payload = await res.json();
    if (!payload || !Array.isArray(payload.encounters)) {
      throw new Error("Format fail random-encounters.json tidak sah.");
    }

    this._encounters = payload.encounters.map((e) => Object.freeze({ ...e }));
    if (Number.isFinite(Number(payload.normalOutcomeChance))) {
      this._normalOutcomeChance = Math.min(0.85, Math.max(0, Number(payload.normalOutcomeChance)));
    }
    this._loaded = true;
    return this._encounters.length;
  }

  isLoaded() {
    return this._loaded;
  }

  getAllEncounters() {
    return [...this._encounters];
  }

  bindServices({
    storyFoundation = null,
    fearSystem = null,
    playerStatus = null,
    atmosphere = null,
    evidenceSystem = null,
    consequenceSystem = null
  } = {}) {
    if (storyFoundation) this._storyFoundation = storyFoundation;
    if (fearSystem) this._fearSystem = fearSystem;
    if (playerStatus) this._playerStatus = playerStatus;
    if (atmosphere) this._atmosphere = atmosphere;
    if (evidenceSystem) this._evidenceSystem = evidenceSystem;
    if (consequenceSystem) this._consequenceSystem = consequenceSystem;
  }

  _getEncounterStore() {
    const horror = this._stateManager.getSection("horror") || {};
    const store = horror.randomEncounters || {};
    return {
      completedIds: Array.isArray(store.completedIds) ? store.completedIds : [],
      lastTriggeredAt: store.lastTriggeredAt && typeof store.lastTriggeredAt === "object" ? store.lastTriggeredAt : {},
      recentIds: Array.isArray(store.recentIds) ? store.recentIds : []
    };
  }

  _getCurrentChapterOrder(chapterId) {
    const ch = this._storyFoundation?.getChapter(chapterId);
    if (ch && Number.isFinite(ch.order)) return ch.order;
    const match = String(chapterId || "").match(/(\d+)/);
    return match ? Number(match[1]) : 1;
  }

  /**
   * Menyemak kelayakan satu kejadian rawak berdasarkan konteks cerita semasa.
   * @param {object} enc
   * @param {{ locationId: string, objectId: string, actionType: string }} ctx
   */
  isEncounterEligible(enc, { locationId, objectId, actionType }) {
    if (!enc) return false;

    const state = this._stateManager.getState();
    const flags = state.storyFlags || {};
    const fearValue = Number(state.playerStatus?.fear ?? 0);
    const chapterId = state.currentChapter;
    const chapterOrder = this._getCurrentChapterOrder(chapterId);
    const store = this._getEncounterStore();

    // 1. Lokasi layak
    if (Array.isArray(enc.eligibleLocations) && enc.eligibleLocations.length > 0) {
      if (!enc.eligibleLocations.includes(locationId)) return false;
    }

    // 2. Interaksi layak
    if (Array.isArray(enc.eligibleInteractions) && enc.eligibleInteractions.length > 0) {
      if (!enc.eligibleInteractions.includes(actionType)) return false;
    }

    // 3. Objek khusus layak (jika ditetapkan)
    if (Array.isArray(enc.eligibleObjects) && enc.eligibleObjects.length > 0) {
      if (!enc.eligibleObjects.includes(objectId)) return false;
    }

    // 4. Chapter layak (julat order atau senarai ID)
    if (enc.eligibleChapters) {
      if (Array.isArray(enc.eligibleChapters)) {
        if (!enc.eligibleChapters.includes(chapterId)) return false;
      } else if (typeof enc.eligibleChapters === "object") {
        if (Number.isFinite(enc.eligibleChapters.minOrder) && chapterOrder < enc.eligibleChapters.minOrder) {
          return false;
        }
        if (Number.isFinite(enc.eligibleChapters.maxOrder) && chapterOrder > enc.eligibleChapters.maxOrder) {
          return false;
        }
      }
    }

    // 5. Required Story Flags
    if (Array.isArray(enc.requiredFlags)) {
      for (const flagId of enc.requiredFlags) {
        if (!flags[flagId]) return false;
      }
    }

    // 6. Excluded Story Flags (elak percanggahan cerita/kehadiran watak)
    if (Array.isArray(enc.excludedFlags)) {
      for (const flagId of enc.excludedFlags) {
        if (flags[flagId]) return false;
      }
    }

    // 7. Tahap Ketakutan minimum
    if (Number.isFinite(enc.minFear) && fearValue < enc.minFear) {
      return false;
    }

    // 8. Peraturan ulangan & cooldown
    if (!enc.repeatable && store.completedIds.includes(enc.id)) {
      return false;
    }

    if (enc.repeatable && Number.isFinite(enc.cooldownMs) && enc.cooldownMs > 0) {
      const lastTs = store.lastTriggeredAt[enc.id];
      if (lastTs && (Date.now() - lastTs) < enc.cooldownMs) {
        return false;
      }
    }

    return true;
  }

  getEligibleEncounters({ locationId, objectId, actionType }) {
    return this._encounters.filter((enc) => this.isEncounterEligible(enc, { locationId, objectId, actionType }));
  }

  /**
   * Melancarkan kejadian rawak terkawal selepas interaksi sah.
   * Sebahagian interaksi kekal biasa tanpa kejadian paranormal supaya tidak keterlaluan.
   * @param {{ actionType: string, locationId?: string, objectId?: string, randomFn?: () => number, forceTrigger?: boolean }} options
   */
  rollForInteraction({
    actionType,
    locationId = this._stateManager.getSection("currentLocation"),
    objectId = "",
    randomFn = Math.random,
    forceTrigger = false
  } = {}) {
    if (!ELIGIBLE_ACTIONS.has(actionType)) {
      return null;
    }

    const eligible = this.getEligibleEncounters({ locationId, objectId, actionType });
    if (eligible.length === 0) {
      return null;
    }

    // Tidak setiap interaksi wajib mencetuskan kejadian paranormal (normalOutcomeChance ~35%)
    if (!forceTrigger && randomFn() < this._normalOutcomeChance) {
      return null;
    }

    const store = this._getEncounterStore();
    const nonRecent = eligible.filter((e) => !store.recentIds.includes(e.id));
    const pool = nonRecent.length > 0 ? nonRecent : eligible;

    const weighted = pool.map((enc) => {
      let weight = Math.max(0.05, Number(enc.chance) || 0.2);
      if (actionType === "investigate" && (enc.tier === "paranormal" || enc.tier === "entity")) {
        weight *= 1.25;
      }
      return { enc, weight };
    });

    const totalWeight = weighted.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = randomFn() * totalWeight;
    let chosen = weighted[0].enc;

    for (const entry of weighted) {
      roll -= entry.weight;
      if (roll <= 0) {
        chosen = entry.enc;
        break;
      }
    }

    return this._executeEncounter(chosen, { locationId, objectId });
  }

  _executeEncounter(enc, { locationId, objectId }) {
    const playerName = this._stateManager?.getSection("player")?.name || "Kau";
    const interpolate = (str) => (typeof str === "string" ? str.replace(/\{playerName\}/g, playerName) : "");

    // Rekodkan ke dalam StateManager supaya kekal merentas Save & Load
    this._stateManager.updateHorror((draft) => {
      if (!draft.randomEncounters || typeof draft.randomEncounters !== "object") {
        draft.randomEncounters = { completedIds: [], lastTriggeredAt: {}, recentIds: [] };
      }
      if (!Array.isArray(draft.randomEncounters.completedIds)) draft.randomEncounters.completedIds = [];
      if (!draft.randomEncounters.lastTriggeredAt || typeof draft.randomEncounters.lastTriggeredAt !== "object") {
        draft.randomEncounters.lastTriggeredAt = {};
      }
      if (!Array.isArray(draft.randomEncounters.recentIds)) draft.randomEncounters.recentIds = [];

      if (!enc.repeatable && !draft.randomEncounters.completedIds.includes(enc.id)) {
        draft.randomEncounters.completedIds.push(enc.id);
      }
      draft.randomEncounters.lastTriggeredAt[enc.id] = Date.now();
      draft.randomEncounters.recentIds.push(enc.id);
      if (draft.randomEncounters.recentIds.length > 4) {
        draft.randomEncounters.recentIds.shift();
      }
    });

    const cons = enc.consequences || {};

    if (this._fearSystem) {
      if (cons.fearDelta > 0) {
        this._fearSystem.increaseFear(cons.fearDelta, {
          source: `random_encounter:${enc.id}`,
          reason: enc.name
        });
      } else if (cons.fearDelta < 0) {
        this._fearSystem.decreaseFear(Math.abs(cons.fearDelta), {
          source: `random_encounter:${enc.id}`,
          reason: enc.name
        });
      }
    }

    if (this._playerStatus && Number.isFinite(cons.focusDelta) && cons.focusDelta !== 0) {
      this._playerStatus.adjustFocus(cons.focusDelta, enc.name);
    }

    if (cons.addJournalNote && this._evidenceSystem) {
      this._evidenceSystem.addNote(cons.addJournalNote);
    }

    if (cons.setFlags && this._consequenceSystem) {
      this._consequenceSystem.applyImmediateEffects(`re:${enc.id}`, { setFlags: cons.setFlags });
    }

    if (this._atmosphere) {
      if (cons.isJumpscare) {
        this._atmosphere.triggerJumpscare({
          caption: cons.jumpscareCaption || "JANGAN TUTUP PINTU ITU.",
          durationMs: 650,
          audioCue: cons.audioCue || "jumpscare"
        });
      } else {
        if (cons.visualEffect) {
          this._atmosphere.triggerVisualEffect(cons.visualEffect);
        }
        if (cons.audioCue) {
          this._atmosphere.playAudioCue(cons.audioCue);
        }
      }
    }

    const dialogueResponse = enc.dialogueResponse
      ? {
        speakerName: enc.dialogueResponse.speakerName,
        text: interpolate(enc.dialogueResponse.text)
      }
      : null;

    return {
      id: enc.id,
      name: enc.name,
      tier: enc.tier,
      badgeLabel: enc.badgeLabel,
      text: interpolate(enc.narrativeResponse),
      dialogueResponse,
      fearDelta: cons.fearDelta || 0,
      focusDelta: cons.focusDelta || 0,
      isJumpscare: Boolean(cons.isJumpscare),
      repeatable: Boolean(enc.repeatable),
      locationId,
      objectId
    };
  }
}
