/**
 * BLOK C — Asas Kebebasan Pemain & Naratif Bercabang (Phase 01 Additional Requirement)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Menyokong kebebasan penuh pemain menentukan tindakan, keputusan penting,
 * kecenderungan personaliti protagonis (tidak memaksa watak menjadi hero),
 * laluan cerita alternatif, optional objectives, serta penjejakan asas pelbagai ending.
 */

import { EVENTS } from "../core/event-bus.js";

export const STORY_ROUTES = Object.freeze({
  UNDECIDED: "undecided",
  ALLY_INVESTIGATOR: "ally_investigator",
  CAUTIOUS_ALLY: "cautious_ally",
  RELUCTANT_SURVIVOR: "reluctant_survivor",
  SOLO_INVESTIGATOR: "solo_investigator",
  SKEPTIC: "skeptic",
  SELF_PRESERVATION: "self_preservation"
});

export const OPTIONAL_OBJECTIVE_STATUS = Object.freeze({
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
  SKIPPED: "SKIPPED",
  FAILED: "FAILED"
});

const TRAIT_MIN = 0;
const TRAIT_MAX = 100;

function clampTrait(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return TRAIT_MIN;
  return Math.min(TRAIT_MAX, Math.max(TRAIT_MIN, Math.round(num)));
}

export class PlayerFreedomSystem {
  /**
   * @param {{ stateManager: import("../core/state-manager.js").StateManager, eventBus: import("../core/event-bus.js").EventBus }} options
   */
  constructor({ stateManager, eventBus }) {
    this._stateManager = stateManager;
    this._eventBus = eventBus;
  }

  init() {
    return this.getSnapshot();
  }

  getSnapshot() {
    const freedom = this._stateManager.getSection("playerFreedom");
    return {
      ...freedom,
      dominantTrait: this.getDominantTrait(freedom.personalityTraits)
    };
  }

  /**
   * Rekod pilihan penting pemain beserta kesannya kepada cerita.
   * @param {{ id: string, choiceId?: string, category?: string, sceneId?: string, chapterId?: string, summary?: string, route?: string, branches?: string[], traitDelta?: object, endingWeight?: object }} entry
   */
  recordMajorChoice(entry) {
    if (!entry || typeof entry.id !== "string" || entry.id.trim() === "") {
      throw new TypeError("Rekod pilihan penting mesti mempunyai 'id' yang sah.");
    }

    const id = entry.id.trim();
    const state = this._stateManager.getState();

    const record = {
      id,
      choiceId: entry.choiceId || id,
      choiceLabel: entry.choiceLabel || entry.summary || id,
      category: entry.category || "story",
      sceneId: entry.sceneId || state.storyProgress?.activeSceneId || null,
      chapterId: entry.chapterId || state.currentChapter || null,
      summary: entry.summary || "",
      flagImpacts: entry.flagImpacts ? { ...entry.flagImpacts } : {},
      relationshipImpacts: entry.relationshipImpacts ? { ...entry.relationshipImpacts } : {},
      branchesOpened: Array.isArray(entry.branchesOpened) ? [...entry.branchesOpened] : [],
      branchesClosed: Array.isArray(entry.branchesClosed) ? [...entry.branchesClosed] : [],
      timestamp: new Date().toISOString()
    };

    this._stateManager.recordDecision(id);
    this._stateManager.updatePlayerFreedom((draft) => {
      draft.majorChoices[id] = record;
      if (!draft.decisionHistory.some((item) => item.id === id)) {
        draft.decisionHistory.push(record);
      }
    });

    if (entry.route) {
      this.setRoute(entry.route, entry.summary || id);
    }

    if (Array.isArray(entry.branches)) {
      for (const branchId of entry.branches) {
        this.unlockBranch(branchId);
      }
    }

    if (Array.isArray(entry.closeBranches)) {
      for (const branchId of entry.closeBranches) {
        this.closeBranch(branchId);
      }
    }

    if (entry.traitDelta && typeof entry.traitDelta === "object") {
      this.adjustTraits(entry.traitDelta);
    }

    if (entry.endingWeight && typeof entry.endingWeight === "object") {
      this.adjustEndingWeights(entry.endingWeight);
    }

    this._eventBus?.emit(EVENTS.MAJOR_CHOICE_RECORDED, record);
    return record;
  }

  getDecisionHistory() {
    return this._stateManager.getSection("playerFreedom").decisionHistory || [];
  }

  getMajorChoice(id) {
    const freedom = this._stateManager.getSection("playerFreedom");
    return freedom.majorChoices[id] ?? null;
  }

  getAllMajorChoices() {
    const freedom = this._stateManager.getSection("playerFreedom");
    return Object.values(freedom.majorChoices);
  }

  /**
   * Rekod tindakan pemain (contoh: menolak bantuan, mengabaikan amaran, menyiasat sendirian).
   * @param {{ id: string, type?: string, targetId?: string, summary?: string, metadata?: object }} action
   */
  recordAction(action) {
    if (!action || typeof action.id !== "string" || action.id.trim() === "") {
      throw new TypeError("Tindakan pemain mesti mempunyai 'id' yang sah.");
    }

    const state = this._stateManager.getState();
    const record = {
      id: action.id.trim(),
      type: action.type || "decision_action",
      targetId: action.targetId || null,
      locationId: state.currentLocation || null,
      chapterId: state.currentChapter || null,
      summary: action.summary || "",
      metadata: action.metadata ? { ...action.metadata } : null,
      timestamp: new Date().toISOString()
    };

    this._stateManager.updatePlayerFreedom((draft) => {
      draft.actions.push(record);
    });

    this._eventBus?.emit(EVENTS.PLAYER_ACTION_RECORDED, record);
    return record;
  }

  hasAction(actionId) {
    const freedom = this._stateManager.getSection("playerFreedom");
    return freedom.actions.some((a) => a.id === actionId);
  }

  getActions() {
    return this._stateManager.getSection("playerFreedom").actions;
  }

  /**
   * Tetapkan laluan cerita alternatif semasa dan simpan sejarah perubahan laluan.
   * @param {string} routeId
   * @param {string} [reason]
   */
  setRoute(routeId, reason = "") {
    if (typeof routeId !== "string" || routeId.trim() === "") {
      throw new TypeError("ID laluan cerita mestilah rentetan teks yang sah.");
    }

    const cleaned = routeId.trim();
    const currentRoute = this._stateManager.getSection("playerFreedom").activeRoute;

    if (currentRoute === cleaned) {
      return cleaned;
    }

    this._stateManager.updatePlayerFreedom((draft) => {
      draft.routeHistory.push({
        from: currentRoute,
        to: cleaned,
        reason,
        timestamp: new Date().toISOString()
      });
      draft.activeRoute = cleaned;
    });

    this._eventBus?.emit(EVENTS.ROUTE_CHANGED, {
      from: currentRoute,
      to: cleaned,
      reason
    });

    return cleaned;
  }

  getActiveRoute() {
    return this._stateManager.getSection("playerFreedom").activeRoute;
  }

  /**
   * Buka cabang cerita alternatif supaya boleh digunakan oleh Dialogue Engine, Chapter & Ending System.
   * @param {string} branchId
   */
  unlockBranch(branchId) {
    if (typeof branchId !== "string" || branchId.trim() === "") {
      throw new TypeError("ID cabang cerita mestilah rentetan teks yang sah.");
    }

    const cleaned = branchId.trim();
    const freedom = this._stateManager.getSection("playerFreedom");
    if (freedom.closedBranches.includes(cleaned)) {
      return false;
    }
    if (freedom.unlockedBranches.includes(cleaned)) {
      return false;
    }

    this._stateManager.updatePlayerFreedom((draft) => {
      draft.unlockedBranches.push(cleaned);
    });
    return true;
  }

  /**
   * Tutup cabang cerita tertentu hasil daripada keputusan pemain.
   * @param {string} branchId
   */
  closeBranch(branchId) {
    if (typeof branchId !== "string" || branchId.trim() === "") {
      throw new TypeError("ID cabang cerita mestilah rentetan teks yang sah.");
    }

    const cleaned = branchId.trim();
    const freedom = this._stateManager.getSection("playerFreedom");
    if (freedom.closedBranches.includes(cleaned)) {
      return false;
    }

    this._stateManager.updatePlayerFreedom((draft) => {
      draft.closedBranches.push(cleaned);
      draft.unlockedBranches = draft.unlockedBranches.filter((b) => b !== cleaned);
    });

    this._eventBus?.emit(EVENTS.BRANCH_CLOSED, { branchId: cleaned });
    return true;
  }

  isBranchClosed(branchId) {
    return (this._stateManager.getSection("playerFreedom").closedBranches || []).includes(branchId);
  }

  hasBranch(branchId) {
    const freedom = this._stateManager.getSection("playerFreedom");
    return freedom.unlockedBranches.includes(branchId) && !freedom.closedBranches.includes(branchId);
  }

  /**
   * Laraskan kecenderungan personaliti protagonis berdasarkan tindakan bebas pemain.
   * @param {Record<string, number>} deltaMap
   */
  adjustTraits(deltaMap = {}) {
    if (!deltaMap || typeof deltaMap !== "object") {
      return this.getTraits();
    }

    const updated = this._stateManager.updatePlayerFreedom((draft) => {
      for (const [trait, delta] of Object.entries(deltaMap)) {
        const numeric = Number(delta);
        if (!Number.isFinite(numeric)) continue;
        const base = Number(draft.personalityTraits[trait] ?? 0);
        draft.personalityTraits[trait] = clampTrait(base + numeric);
      }
    });

    this._eventBus?.emit(EVENTS.TRAIT_UPDATED, {
      traits: updated.personalityTraits,
      dominantTrait: this.getDominantTrait(updated.personalityTraits)
    });

    return updated.personalityTraits;
  }

  getTraits() {
    return this._stateManager.getSection("playerFreedom").personalityTraits;
  }

  getDominantTrait(traits = this.getTraits()) {
    let bestKey = "balanced";
    let bestVal = 0;

    for (const [key, val] of Object.entries(traits || {})) {
      if (Number(val) > bestVal) {
        bestVal = Number(val);
        bestKey = key;
      }
    }

    return bestKey;
  }

  /**
   * Daftar atau kemas kini optional objective (tidak wajib diselesaikan dan tidak menyekat cerita utama).
   * @param {{ id: string, title?: string, description?: string, chapterId?: string, status?: string }} objective
   */
  setOptionalObjective(objective) {
    if (!objective || typeof objective.id !== "string" || objective.id.trim() === "") {
      throw new TypeError("Optional objective mesti mempunyai 'id' yang sah.");
    }

    const id = objective.id.trim();
    const validStatuses = Object.values(OPTIONAL_OBJECTIVE_STATUS);
    const status = validStatuses.includes(objective.status)
      ? objective.status
      : OPTIONAL_OBJECTIVE_STATUS.ACTIVE;

    const currentChapter = this._stateManager.getSection("currentChapter");

    let savedRecord = null;
    this._stateManager.updatePlayerFreedom((draft) => {
      const prev = draft.optionalObjectives[id] || {};
      savedRecord = {
        id,
        title: objective.title ?? prev.title ?? id,
        description: objective.description ?? prev.description ?? "",
        chapterId: objective.chapterId ?? prev.chapterId ?? currentChapter,
        status,
        optional: true,
        updatedAt: new Date().toISOString()
      };
      draft.optionalObjectives[id] = savedRecord;
    });

    this._eventBus?.emit(EVENTS.OPTIONAL_OBJECTIVE_UPDATED, savedRecord);
    return savedRecord;
  }

  completeOptionalObjective(id) {
    return this.setOptionalObjective({ id, status: OPTIONAL_OBJECTIVE_STATUS.COMPLETED });
  }

  skipOptionalObjective(id) {
    return this.setOptionalObjective({ id, status: OPTIONAL_OBJECTIVE_STATUS.SKIPPED });
  }

  getOptionalObjective(id) {
    return this._stateManager.getSection("playerFreedom").optionalObjectives[id] ?? null;
  }

  getAllOptionalObjectives() {
    return Object.values(this._stateManager.getSection("playerFreedom").optionalObjectives);
  }

  /**
   * Laraskan pemberat laluan ending untuk digunakan oleh Ending System (Phase 08).
   * @param {Record<string, number>} weightDelta
   */
  adjustEndingWeights(weightDelta = {}) {
    if (!weightDelta || typeof weightDelta !== "object") {
      return this.getEndingTrack();
    }

    const updated = this._stateManager.updatePlayerFreedom((draft) => {
      for (const [endingId, delta] of Object.entries(weightDelta)) {
        const numeric = Number(delta);
        if (!Number.isFinite(numeric)) continue;
        const current = Number(draft.endingTrack.weights[endingId] ?? 0);
        draft.endingTrack.weights[endingId] = Math.max(0, current + numeric);
      }
    });

    return updated.endingTrack;
  }

  disqualifyEnding(endingId) {
    if (typeof endingId !== "string" || endingId.trim() === "") return false;
    const cleaned = endingId.trim();
    const track = this.getEndingTrack();
    if (track.disqualifiedEndings.includes(cleaned)) return false;

    this._stateManager.updatePlayerFreedom((draft) => {
      draft.endingTrack.disqualifiedEndings.push(cleaned);
    });
    return true;
  }

  recordEndingHint(hintId) {
    if (typeof hintId !== "string" || hintId.trim() === "") return false;
    const cleaned = hintId.trim();
    const track = this.getEndingTrack();
    if (track.unlockedHints.includes(cleaned)) return false;

    this._stateManager.updatePlayerFreedom((draft) => {
      draft.endingTrack.unlockedHints.push(cleaned);
    });
    return true;
  }

  getEndingTrack() {
    return this._stateManager.getSection("playerFreedom").endingTrack;
  }

  /**
   * Mengembalikan senarai calon ending mengikut pemberat semasa (asas untuk Phase 08).
   */
  getEndingTendencies() {
    const track = this.getEndingTrack();
    const disqualified = new Set(track.disqualifiedEndings || []);

    return Object.entries(track.weights || {})
      .filter(([endingId]) => !disqualified.has(endingId))
      .map(([endingId, score]) => ({ endingId, score }))
      .sort((a, b) => b.score - a.score);
  }

  /**
   * Mengembalikan himpunan lengkap 7 dimensi persediaan Ending untuk Phase 08.
   * Tidak menentukan ending berdasarkan satu nilai tunggal sahaja.
   */
  getEndingPreparationSnapshot() {
    const state = this._stateManager.getState();
    const flags = state.storyFlags || {};
    const freedom = state.playerFreedom || {};
    const objectives = Object.values(freedom.optionalObjectives || {});

    const investigationKeys = [
      "discoveredOldRecords",
      "discoveredStudentIdentity",
      "discoveredEntityPast",
      "completedMainInvestigation"
    ];
    const completedInvestigationSteps = investigationKeys.filter((k) => Boolean(flags[k])).length;

    return Object.freeze({
      endingStoryFlags: { ...flags },
      decisionHistory: [...(freedom.decisionHistory || [])],
      friendRelationship: { ...state.friendRelationship },
      investigationCompletion: {
        completedSteps: completedInvestigationSteps,
        totalSteps: investigationKeys.length,
        percent: Math.round((completedInvestigationSteps / investigationKeys.length) * 100),
        completedMainInvestigation: Boolean(flags.completedMainInvestigation)
      },
      evidenceDiscovery: {
        count: (state.evidence || []).length,
        items: [...(state.evidence || [])],
        notesCount: (state.investigation?.notes || []).length,
        missedOptionalCount: (state.investigation?.missedOptional || []).length
      },
      optionalObjectiveCompletion: {
        total: objectives.length,
        completed: objectives.filter((o) => o.status === OPTIONAL_OBJECTIVE_STATUS.COMPLETED).length,
        skipped: objectives.filter((o) => o.status === OPTIONAL_OBJECTIVE_STATUS.SKIPPED).length,
        active: objectives.filter((o) => o.status === OPTIONAL_OBJECTIVE_STATUS.ACTIVE).length,
        items: objectives
      },
      branchingConditions: {
        activeRoute: freedom.activeRoute,
        unlockedBranches: [...(freedom.unlockedBranches || [])],
        closedBranches: [...(freedom.closedBranches || [])],
        dominantTrait: this.getDominantTrait(freedom.personalityTraits),
        personalityTraits: { ...freedom.personalityTraits },
        endingTendencies: this.getEndingTendencies(),
        disqualifiedEndings: [...(freedom.endingTrack?.disqualifiedEndings || [])]
      }
    });
  }
}
