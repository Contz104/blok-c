/**
 * BLOK C — Sistem Akibat Keputusan & Akibat Tertunda (Phase 03 / Milestone 04C)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus pelaksanaan akibat keputusan secara serta-merta dan akibat tertunda
 * (delayed consequences) yang hanya muncul beberapa chapter atau lokasi kemudian,
 * serta perubahan akses lokasi melalui laluan alternatif.
 */

import { EVENTS } from "../core/event-bus.js";
import { evaluateConditions } from "../engine/condition-evaluator.js";

export class ConsequenceSystem {
  /**
   * @param {{ eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager, storyFlags: import("./story-flags.js").StoryFlagsSystem, relationship: import("./relationship.js").RelationshipSystem, playerFreedom: import("./player-freedom.js").PlayerFreedomSystem, storyFoundation: import("../engine/story-foundation.js").StoryFoundation }} options
   */
  constructor({ eventBus, stateManager, storyFlags, relationship, playerFreedom, storyFoundation }) {
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._storyFlags = storyFlags;
    this._relationship = relationship;
    this._playerFreedom = playerFreedom;
    this._storyFoundation = storyFoundation;
    this._boundListeners = false;

    // Pautan perkhidmatan permainan (Phase 05–07) disuntik oleh GameEngine
    this._fearSystem = null;
    this._playerStatus = null;
    this._evidenceSystem = null;
    this._inventorySystem = null;
    this._horrorAtmosphere = null;
  }

  bindStoryServices({
    fearSystem = null,
    playerStatus = null,
    evidenceSystem = null,
    inventorySystem = null,
    horrorAtmosphere = null
  } = {}) {
    this._fearSystem = fearSystem;
    this._playerStatus = playerStatus;
    this._evidenceSystem = evidenceSystem;
    this._inventorySystem = inventorySystem;
    this._horrorAtmosphere = horrorAtmosphere;
  }

  init() {
    if (!this._boundListeners) {
      this._eventBus.on(EVENTS.CHAPTER_CHANGED, () => this.evaluatePending());
      this._eventBus.on(EVENTS.CHAPTER_UNLOCKED, () => this.evaluatePending());
      this._eventBus.on(EVENTS.LOCATION_CHANGED, () => this.evaluatePending());
      this._eventBus.on(EVENTS.FLAG_CHANGED, () => this.evaluatePending());
      this._boundListeners = true;
    }
    return this.getPendingConsequences();
  }

  /**
   * Jadualkan akibat tertunda yang hanya diaktifkan apabila syarat pencetus dipenuhi
   * (contohnya pada chapter atau lokasi tertentu kemudian).
   * @param {{ id: string, sourceDecisionId?: string, summary?: string, trigger: { onChapter?: string, onLocation?: string, conditions?: object }, effects: object }} entry
   */
  scheduleDelayedConsequence(entry) {
    if (!entry || typeof entry.id !== "string" || entry.id.trim() === "") {
      throw new TypeError("Akibat tertunda mesti mempunyai 'id' yang sah.");
    }

    const id = entry.id.trim();
    const freedom = this._stateManager.getSection("playerFreedom");

    if (
      freedom.triggeredConsequences.some((item) => item.id === id)
      || freedom.pendingConsequences.some((item) => item.id === id)
    ) {
      return { scheduled: false, reason: "already_exists" };
    }

    const record = {
      id,
      sourceDecisionId: entry.sourceDecisionId || null,
      summary: entry.summary || "",
      trigger: entry.trigger ? { ...entry.trigger } : {},
      effects: entry.effects ? { ...entry.effects } : {},
      scheduledAt: new Date().toISOString()
    };

    this._stateManager.updatePlayerFreedom((draft) => {
      draft.pendingConsequences.push(record);
    });

    this._eventBus?.emit(EVENTS.CONSEQUENCE_SCHEDULED, record);
    return { scheduled: true, record };
  }

  /**
   * Menilai semua akibat tertunda terhadap keadaan permainan semasa dan melaksanakan
   * mana-mana yang sudah memenuhi syarat (sekali sahaja).
   * @returns {object[]} Senarai akibat yang baru dicetuskan.
   */
  evaluatePending() {
    const freedom = this._stateManager.getSection("playerFreedom");
    const pending = freedom.pendingConsequences || [];
    if (pending.length === 0) return [];

    const state = this._stateManager.getState();
    const chapters = this._storyFoundation.getAllChapters();
    const newlyTriggered = [];

    for (const item of pending) {
      if (!this._isTriggerMatched(item.trigger, state, chapters)) {
        continue;
      }

      const effectKey = `delayedConsequence:${item.id}`;
      const feedback = this.applyImmediateEffects(effectKey, item.effects);

      const triggeredRecord = {
        id: item.id,
        sourceDecisionId: item.sourceDecisionId,
        summary: item.summary,
        triggeredInChapter: state.currentChapter,
        triggeredInLocation: state.currentLocation,
        triggeredAt: new Date().toISOString(),
        feedback
      };

      this._stateManager.updatePlayerFreedom((draft) => {
        draft.pendingConsequences = draft.pendingConsequences.filter((p) => p.id !== item.id);
        if (!draft.triggeredConsequences.some((t) => t.id === item.id)) {
          draft.triggeredConsequences.push(triggeredRecord);
        }
      });

      this._eventBus?.emit(EVENTS.CONSEQUENCE_TRIGGERED, triggeredRecord);
      newlyTriggered.push(triggeredRecord);
    }

    return newlyTriggered;
  }

  /**
   * Melaksanakan blok akibat (flags, hubungan, cabang dibuka/ditutup, akses lokasi,
   * isyarat paranormal, objektif pilihan, dan pemberat ending) sekali sahaja.
   * @param {string} effectKey
   * @param {object} effects
   * @returns {string[]}
   */
  applyImmediateEffects(effectKey, effects) {
    const feedback = [];
    if (!effects || typeof effects !== "object") {
      return feedback;
    }

    if (this._stateManager.hasEffectApplied(effectKey)) {
      return feedback;
    }

    this._stateManager.markEffectApplied(effectKey);

    if (effects.setFlags && typeof effects.setFlags === "object") {
      this._storyFlags.setMany(effects.setFlags);
    }

    if (Number.isFinite(effects.trustDelta) && effects.trustDelta !== 0) {
      this._relationship.adjustTrust(effects.trustDelta, effects.trustReason || "");
      feedback.push(
        effects.trustDelta > 0
          ? "Kepercayaan Farid meningkat."
          : "Kepercayaan Farid berkurang."
      );
    }

    if (Number.isFinite(effects.safetyDelta) && effects.safetyDelta !== 0) {
      this._relationship.adjustSafety(effects.safetyDelta, effects.safetyReason || "");
      feedback.push(
        effects.safetyDelta > 0
          ? "Keadaan keselamatan Farid lebih terkawal."
          : "Risiko keselamatan Farid meningkat."
      );
    }

    if (effects.addFriendClue && typeof effects.addFriendClue === "object") {
      const added = this._relationship.addClue(effects.addFriendClue.id, effects.addFriendClue.summary);
      if (added) {
        feedback.push(`Petunjuk dicatat: ${effects.addFriendClue.summary}`);
      }
    }

    if (effects.setFriendFlags && typeof effects.setFriendFlags === "object") {
      for (const [k, v] of Object.entries(effects.setFriendFlags)) {
        this._relationship.setFriendFlag(k, Boolean(v));
      }
    }

    if (effects.recordInfo) {
      const infos = Array.isArray(effects.recordInfo) ? effects.recordInfo : [effects.recordInfo];
      for (const infoId of infos) {
        this._stateManager.recordKnownInfo(infoId);
      }
    }

    if (effects.paranormalCue && typeof effects.paranormalCue === "object") {
      const cue = {
        ...effects.paranormalCue,
        timestamp: new Date().toISOString()
      };
      this._stateManager.recordParanormalCue(cue);
      this._eventBus.emit(EVENTS.PARANORMAL_CUE, cue);
      if (cue.notice) {
        feedback.push(cue.notice);
      }
    }

    if (effects.setLocation && typeof effects.setLocation === "string") {
      this._stateManager.setCurrentLocation(effects.setLocation);
    }

    if (Number.isFinite(effects.fearDelta) && effects.fearDelta !== 0 && this._fearSystem) {
      if (effects.fearDelta > 0) {
        this._fearSystem.increaseFear(effects.fearDelta, {
          source: "story_event",
          reason: effects.fearReason || "Gangguan cerita utama"
        });
      } else {
        this._fearSystem.decreaseFear(Math.abs(effects.fearDelta), {
          source: "story_event",
          reason: effects.fearReason || "Keadaan menjadi lebih tenang"
        });
      }
    }

    if (Number.isFinite(effects.focusDelta) && effects.focusDelta !== 0 && this._playerStatus) {
      this._playerStatus.adjustFocus(effects.focusDelta, effects.focusReason || "");
    }

    if (Number.isFinite(effects.conditionDelta) && effects.conditionDelta !== 0 && this._playerStatus) {
      this._playerStatus.adjustCondition(effects.conditionDelta, effects.conditionReason || "");
    }

    if (effects.visualEffect && this._horrorAtmosphere) {
      this._horrorAtmosphere.triggerVisualEffect(effects.visualEffect);
    }

    if (effects.audioCue && this._horrorAtmosphere) {
      this._horrorAtmosphere.playAudioCue(effects.audioCue);
    }

    if (effects.jumpscare && this._horrorAtmosphere) {
      const cfg = typeof effects.jumpscare === "object" ? effects.jumpscare : {};
      this._horrorAtmosphere.triggerJumpscare(cfg);
    }

    if (effects.addItem && this._inventorySystem) {
      const itemsToAdd = Array.isArray(effects.addItem) ? effects.addItem : [effects.addItem];
      for (const itemSpec of itemsToAdd) {
        const res = this._inventorySystem.addItem(itemSpec);
        if (res?.added && res.item?.name) {
          feedback.push(`Item diperoleh: ${res.item.name}.`);
        }
      }
    }

    if (effects.collectEvidence && this._evidenceSystem) {
      const evList = Array.isArray(effects.collectEvidence)
        ? effects.collectEvidence
        : [effects.collectEvidence];
      for (const evSpec of evList) {
        const res = this._evidenceSystem.collectEvidence(evSpec);
        if (res?.added && res.evidence?.name) {
          feedback.push(`Bukti direkodkan: ${res.evidence.name}.`);
        }
      }
    }

    if (effects.addJournalNote && this._evidenceSystem) {
      const notes = Array.isArray(effects.addJournalNote)
        ? effects.addJournalNote
        : [effects.addJournalNote];
      for (const note of notes) {
        const res = this._evidenceSystem.addNote(note);
        if (res?.added && res.note?.title) {
          feedback.push(`Nota jurnal: ${res.note.title}.`);
        }
      }
    }

    if (effects.locationAccess && typeof effects.locationAccess === "object") {
      for (const [locId, allowed] of Object.entries(effects.locationAccess)) {
        this.setLocationAccessOverride(locId, Boolean(allowed));
      }
    }

    if (this._playerFreedom && effects.freedom && typeof effects.freedom === "object") {
      const f = effects.freedom;

      if (typeof f.setRoute === "string") {
        this._playerFreedom.setRoute(f.setRoute, f.routeReason || "");
      }

      if (f.unlockBranch) {
        const branches = Array.isArray(f.unlockBranch) ? f.unlockBranch : [f.unlockBranch];
        for (const b of branches) {
          this._playerFreedom.unlockBranch(b);
        }
      }

      if (f.closeBranch) {
        const branches = Array.isArray(f.closeBranch) ? f.closeBranch : [f.closeBranch];
        for (const b of branches) {
          this._playerFreedom.closeBranch(b);
        }
      }

      if (f.traitDelta && typeof f.traitDelta === "object") {
        this._playerFreedom.adjustTraits(f.traitDelta);
      }

      if (f.optionalObjective && typeof f.optionalObjective === "object") {
        this._playerFreedom.setOptionalObjective(f.optionalObjective);
      }

      if (f.endingWeight && typeof f.endingWeight === "object") {
        this._playerFreedom.adjustEndingWeights(f.endingWeight);
      }

      if (f.disqualifyEnding) {
        const list = Array.isArray(f.disqualifyEnding) ? f.disqualifyEnding : [f.disqualifyEnding];
        for (const eid of list) {
          this._playerFreedom.disqualifyEnding(eid);
        }
      }

      if (f.endingHint) {
        const list = Array.isArray(f.endingHint) ? f.endingHint : [f.endingHint];
        for (const hid of list) {
          this._playerFreedom.recordEndingHint(hid);
        }
      }

      if (f.action && typeof f.action === "object") {
        this._playerFreedom.recordAction(f.action);
      }

      if (f.majorChoice && typeof f.majorChoice === "object") {
        this._playerFreedom.recordMajorChoice({
          ...f.majorChoice,
          flagImpacts: effects.setFlags ? { ...effects.setFlags } : {},
          relationshipImpacts: {
            trustDelta: Number(effects.trustDelta || 0),
            safetyDelta: Number(effects.safetyDelta || 0)
          },
          branchesOpened: f.unlockBranch
            ? (Array.isArray(f.unlockBranch) ? [...f.unlockBranch] : [f.unlockBranch])
            : [],
          branchesClosed: f.closeBranch
            ? (Array.isArray(f.closeBranch) ? [...f.closeBranch] : [f.closeBranch])
            : []
        });
      }
    }

    if (effects.delayedConsequence && typeof effects.delayedConsequence === "object") {
      this.scheduleDelayedConsequence(effects.delayedConsequence);
    }

    if (Array.isArray(effects.delayedConsequences)) {
      for (const dc of effects.delayedConsequences) {
        this.scheduleDelayedConsequence(dc);
      }
    }

    return feedback;
  }

  /**
   * Tetapkan perubahan akses lokasi hasil daripada laluan cerita alternatif.
   * @param {string} locationId
   * @param {boolean} unlocked
   */
  setLocationAccessOverride(locationId, unlocked) {
    if (typeof locationId !== "string" || locationId.trim() === "") return;
    const id = locationId.trim();

    this._stateManager.updatePlayerFreedom((draft) => {
      draft.locationAccessOverrides[id] = Boolean(unlocked);
    });

    if (unlocked) {
      this._stateManager.updateExploration((draft) => {
        if (!draft.unlockedLocations.includes(id)) {
          draft.unlockedLocations.push(id);
        }
      });
    }
  }

  getLocationAccessOverride(locationId) {
    const overrides = this._stateManager.getSection("playerFreedom").locationAccessOverrides || {};
    return Object.prototype.hasOwnProperty.call(overrides, locationId) ? overrides[locationId] : null;
  }

  getPendingConsequences() {
    return this._stateManager.getSection("playerFreedom").pendingConsequences || [];
  }

  getTriggeredConsequences() {
    return this._stateManager.getSection("playerFreedom").triggeredConsequences || [];
  }

  _isTriggerMatched(trigger, state, chapters) {
    if (!trigger || typeof trigger !== "object") return false;

    if (trigger.onChapter && state.currentChapter !== trigger.onChapter) {
      return false;
    }

    if (trigger.onLocation && state.currentLocation !== trigger.onLocation) {
      return false;
    }

    if (trigger.conditions) {
      return evaluateConditions(trigger.conditions, { state, chapters });
    }

    return Boolean(trigger.onChapter || trigger.onLocation);
  }
}
