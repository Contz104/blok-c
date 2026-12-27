/**
 * BLOK C — Pengurus State Permainan Teras (Phase 01 / Milestone 04B)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Menyediakan struktur data asas bagi status aplikasi, chapter, lokasi,
 * maklumat pemain, inventori, bukti, story flags, hubungan sahabat dan status pemain.
 */

import { GAME_CONFIG, getDefaultSettings } from "./config.js";
import { EVENTS } from "./event-bus.js";
import { createDefaultStoryFlags } from "../systems/story-flags.js";

export const GAME_STATES = Object.freeze({
  BOOTING: "BOOTING",
  READY: "READY",
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  ENDING: "ENDING",
  ERROR: "ERROR"
});

function clamp(value, min, max) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return min;
  return Math.min(max, Math.max(min, numeric));
}

function cloneValue(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}

export function createInitialStoryFlags() {
  return createDefaultStoryFlags();
}

export function createInitialStoryProgress() {
  return {
    chapterStates: {
      chapter_01: "ACTIVE",
      chapter_02: "LOCKED",
      chapter_03: "LOCKED",
      chapter_04: "LOCKED",
      chapter_05: "LOCKED",
      chapter_06: "LOCKED",
      chapter_07: "LOCKED"
    },
    activeSceneId: null,
    activeLineIndex: 0,
    completedScenes: [],
    decisionsMade: [],
    appliedEffects: [],
    knownInfo: [],
    paranormalCues: []
  };
}

export function createInitialPlayerFreedom() {
  return {
    activeRoute: "undecided",
    routeHistory: [],
    unlockedBranches: [],
    closedBranches: [],
    majorChoices: {},
    decisionHistory: [],
    actions: [],
    personalityTraits: {
      empathy: 0,
      caution: 0,
      skepticism: 0,
      boldness: 0,
      selfInterest: 0
    },
    optionalObjectives: {},
    pendingConsequences: [],
    triggeredConsequences: [],
    locationAccessOverrides: {},
    endingTrack: {
      weights: {
        together_again: 0,
        the_forgotten: 0,
        the_truth: 0,
        last_night: 0
      },
      unlockedHints: [],
      disqualifiedEndings: []
    }
  };
}

export function createInitialState(config = GAME_CONFIG) {
  const { gameplay, save } = config;
  const limits = gameplay.limits;

  return {
    gameState: GAME_STATES.BOOTING,
    currentChapter: gameplay.initialChapterId,
    currentLocation: gameplay.initialLocationId,

    player: {
      name: gameplay.defaultProtagonistName,
      age: gameplay.protagonistAge
    },

    inventory: [],
    evidence: [],
    investigation: {
      notes: [],
      missedOptional: []
    },
    horror: {
      completedEvents: [],
      ignoredEvents: [],
      activeEventId: null,
      eventHistory: [],
      lastTriggeredAt: {},
      randomEncounters: {
        completedIds: [],
        lastTriggeredAt: {},
        recentIds: []
      }
    },
    storyFlags: createInitialStoryFlags(),
    storyProgress: createInitialStoryProgress(),
    playerFreedom: createInitialPlayerFreedom(),

    friendRelationship: {
      friend_trust: limits.friendTrust.initial,
      friend_safety: limits.friendSafety.initial,
      friend_clues: [],
      friend_story_flags: {}
    },

    playerStatus: {
      condition: limits.condition.initial,
      fear: limits.fear.initial,
      focus: limits.focus.initial,
      explorationProgress: limits.explorationProgress.initial
    },

    exploration: {
      discoveredLocations: [gameplay.initialLocationId],
      visitedLocations: [gameplay.initialLocationId],
      unlockedLocations: [gameplay.initialLocationId],
      refusedLocations: [],
      locationHistory: [],
      inspectedObjects: [],
      documentsRead: [],
      itemsDiscovered: [],
      evidenceDiscovered: [],
      objectStates: {},
      explorationDecisions: []
    },

    endingOutcome: null,
    playtimeSeconds: 0,
    settings: getDefaultSettings(config),

    meta: {
      saveVersion: save.saveVersion,
      gameVersion: config.identity.version,
      lastUpdated: new Date().toISOString()
    }
  };
}

export class StateManager {
  /**
   * @param {{ config?: object, eventBus?: import("./event-bus.js").EventBus }} [options]
   */
  constructor(options = {}) {
    this._config = options.config ?? GAME_CONFIG;
    this._eventBus = options.eventBus ?? null;
    this._state = createInitialState(this._config);
    this._initialized = false;
  }

  init() {
    this._state = createInitialState(this._config);
    this._initialized = true;

    if (this._eventBus) {
      this._eventBus.emit(EVENTS.STATE_INITIALIZED, this.getState());
    }

    return this.getState();
  }

  isInitialized() {
    return this._initialized;
  }

  /**
   * Mengembalikan salinan snapshot state penuh (melindungi state dalaman daripada mutasi luar).
   */
  getState() {
    return cloneValue(this._state);
  }

  /**
   * Dapatkan salinan satu bahagian state.
   * @param {string} section
   */
  getSection(section) {
    if (!Object.prototype.hasOwnProperty.call(this._state, section)) {
      throw new Error(`Bahagian state '${section}' tidak wujud.`);
    }
    return cloneValue(this._state[section]);
  }

  setGameState(nextState) {
    const allowed = Object.values(GAME_STATES);
    if (!allowed.includes(nextState)) {
      throw new Error(`Nilai gameState '${nextState}' tidak sah.`);
    }

    const previous = this._state.gameState;
    if (previous === nextState) {
      return this._state.gameState;
    }

    this._state.gameState = nextState;
    this._touch("gameState", previous, nextState);
    return this._state.gameState;
  }

  setCurrentChapter(chapterId) {
    if (typeof chapterId !== "string" || chapterId.trim() === "") {
      throw new TypeError("ID chapter mestilah rentetan teks yang sah.");
    }

    const previous = this._state.currentChapter;
    this._state.currentChapter = chapterId;
    this._touch("currentChapter", previous, chapterId);

    if (this._eventBus && previous !== chapterId) {
      this._eventBus.emit(EVENTS.CHAPTER_CHANGED, {
        previousChapter: previous,
        currentChapter: chapterId
      });
    }

    return chapterId;
  }

  setCurrentLocation(locationId) {
    if (typeof locationId !== "string" || locationId.trim() === "") {
      throw new TypeError("ID lokasi mestilah rentetan teks yang sah.");
    }

    const previous = this._state.currentLocation;
    this._state.currentLocation = locationId;

    if (!this._state.exploration.visitedLocations.includes(locationId)) {
      this._state.exploration.visitedLocations.push(locationId);
    }

    this._touch("currentLocation", previous, locationId);

    if (this._eventBus && previous !== locationId) {
      this._eventBus.emit(EVENTS.LOCATION_CHANGED, {
        previousLocation: previous,
        currentLocation: locationId
      });
    }

    return locationId;
  }

  setPlayerName(name) {
    if (typeof name !== "string") {
      throw new TypeError("Nama pemain mestilah rentetan teks.");
    }

    const cleaned = name.trim();
    const previous = this._state.player.name;
    this._state.player.name = cleaned;
    this._touch("player.name", previous, cleaned);
    return cleaned;
  }

  getStoryFlag(flagKey) {
    return this._state.storyFlags[flagKey];
  }

  setStoryFlag(flagKey, value) {
    if (typeof flagKey !== "string" || flagKey.trim() === "") {
      throw new TypeError("Nama story flag mestilah rentetan teks yang sah.");
    }

    const previous = this._state.storyFlags[flagKey];
    this._state.storyFlags[flagKey] = value;
    this._touch(`storyFlags.${flagKey}`, previous, value);

    if (this._eventBus && previous !== value) {
      this._eventBus.emit(EVENTS.FLAG_CHANGED, {
        key: flagKey,
        previousValue: previous,
        value
      });
    }

    return value;
  }

  updatePlayerStatus(updates = {}) {
    if (!updates || typeof updates !== "object") {
      throw new TypeError("Data kemas kini playerStatus tidak sah.");
    }

    const limits = this._config.gameplay.limits;
    const previous = cloneValue(this._state.playerStatus);

    for (const key of ["condition", "fear", "focus", "explorationProgress"]) {
      if (Object.prototype.hasOwnProperty.call(updates, key)) {
        const range = limits[key];
        this._state.playerStatus[key] = clamp(updates[key], range.min, range.max);
      }
    }

    const current = cloneValue(this._state.playerStatus);
    this._touch("playerStatus", previous, current);
    return current;
  }

  updateFriendRelationship(updates = {}) {
    if (!updates || typeof updates !== "object") {
      throw new TypeError("Data kemas kini friendRelationship tidak sah.");
    }

    const limits = this._config.gameplay.limits;
    const previous = cloneValue(this._state.friendRelationship);

    if (Object.prototype.hasOwnProperty.call(updates, "friend_trust")) {
      this._state.friendRelationship.friend_trust = clamp(
        updates.friend_trust,
        limits.friendTrust.min,
        limits.friendTrust.max
      );
    }

    if (Object.prototype.hasOwnProperty.call(updates, "friend_safety")) {
      this._state.friendRelationship.friend_safety = clamp(
        updates.friend_safety,
        limits.friendSafety.min,
        limits.friendSafety.max
      );
    }

    if (Array.isArray(updates.friend_clues)) {
      this._state.friendRelationship.friend_clues = cloneValue(updates.friend_clues);
    }

    if (updates.friend_story_flags && typeof updates.friend_story_flags === "object") {
      this._state.friendRelationship.friend_story_flags = cloneValue(updates.friend_story_flags);
    }

    const current = cloneValue(this._state.friendRelationship);
    this._touch("friendRelationship", previous, current);
    return current;
  }

  updateStoryProgress(updates = {}) {
    if (!updates || typeof updates !== "object") {
      throw new TypeError("Data kemas kini storyProgress tidak sah.");
    }

    const previous = cloneValue(this._state.storyProgress);
    this._state.storyProgress = {
      ...this._state.storyProgress,
      ...cloneValue(updates)
    };
    const current = cloneValue(this._state.storyProgress);
    this._touch("storyProgress", previous, current);
    return current;
  }

  setChapterState(chapterId, status) {
    if (typeof chapterId !== "string" || chapterId.trim() === "") {
      throw new TypeError("ID chapter mestilah rentetan teks yang sah.");
    }
    const previous = this._state.storyProgress.chapterStates[chapterId];
    this._state.storyProgress.chapterStates[chapterId] = status;
    this._touch(`storyProgress.chapterStates.${chapterId}`, previous, status);
    return status;
  }

  recordDecision(decisionId) {
    if (typeof decisionId !== "string" || decisionId.trim() === "") return false;
    if (this._state.storyProgress.decisionsMade.includes(decisionId)) return false;
    this._state.storyProgress.decisionsMade.push(decisionId);
    this._touch("storyProgress.decisionsMade", null, decisionId);
    return true;
  }

  hasDecision(decisionId) {
    return this._state.storyProgress.decisionsMade.includes(decisionId);
  }

  markEffectApplied(effectKey) {
    if (typeof effectKey !== "string" || effectKey.trim() === "") return false;
    if (this._state.storyProgress.appliedEffects.includes(effectKey)) return false;
    this._state.storyProgress.appliedEffects.push(effectKey);
    this._touch("storyProgress.appliedEffects", null, effectKey);
    return true;
  }

  hasEffectApplied(effectKey) {
    return this._state.storyProgress.appliedEffects.includes(effectKey);
  }

  markSceneCompleted(sceneId) {
    if (typeof sceneId !== "string" || sceneId.trim() === "") return false;
    if (this._state.storyProgress.completedScenes.includes(sceneId)) return false;
    this._state.storyProgress.completedScenes.push(sceneId);
    this._touch("storyProgress.completedScenes", null, sceneId);
    return true;
  }

  isSceneCompleted(sceneId) {
    return this._state.storyProgress.completedScenes.includes(sceneId);
  }

  recordKnownInfo(infoId) {
    if (typeof infoId !== "string" || infoId.trim() === "") return false;
    if (this._state.storyProgress.knownInfo.includes(infoId)) return false;
    this._state.storyProgress.knownInfo.push(infoId);
    this._touch("storyProgress.knownInfo", null, infoId);
    return true;
  }

  recordParanormalCue(cue) {
    if (!cue || typeof cue !== "object") return false;
    this._state.storyProgress.paranormalCues.push(cloneValue(cue));
    this._touch("storyProgress.paranormalCues", null, cue);
    return true;
  }

  updatePlayerFreedom(updater) {
    const previous = cloneValue(this._state.playerFreedom);

    if (typeof updater === "function") {
      const draft = cloneValue(this._state.playerFreedom);
      const next = updater(draft) || draft;
      this._state.playerFreedom = cloneValue(next);
    } else if (updater && typeof updater === "object") {
      this._state.playerFreedom = {
        ...this._state.playerFreedom,
        ...cloneValue(updater)
      };
    } else {
      throw new TypeError("Kemas kini playerFreedom mestilah objek atau fungsi.");
    }

    const current = cloneValue(this._state.playerFreedom);
    this._touch("playerFreedom", previous, current);
    return current;
  }

  updateExploration(updater) {
    const previous = cloneValue(this._state.exploration);

    if (typeof updater === "function") {
      const draft = cloneValue(this._state.exploration);
      const next = updater(draft) || draft;
      this._state.exploration = cloneValue(next);
    } else if (updater && typeof updater === "object") {
      this._state.exploration = {
        ...this._state.exploration,
        ...cloneValue(updater)
      };
    } else {
      throw new TypeError("Kemas kini exploration mestilah objek atau fungsi.");
    }

    const current = cloneValue(this._state.exploration);
    this._touch("exploration", previous, current);
    return current;
  }

  /**
   * Antaramuka integrasi bersih untuk menambah item unik (sedia untuk Inventory System Phase 05).
   * @param {{ id: string, name: string, description?: string, category?: string }} item
   * @returns {boolean} True jika item baharu ditambah (false jika sudah wujud).
   */
  addInventoryItem(item) {
    const id = typeof item === "string" ? item.trim() : item?.id?.trim();
    if (!id) return false;

    const exists = this._state.inventory.some((entry) => (typeof entry === "string" ? entry === id : entry?.id === id));
    if (exists) return false;

    const record = typeof item === "string"
      ? { id, name: id, description: "", category: "general", acquiredAt: new Date().toISOString() }
      : {
        id,
        name: item.name || id,
        description: item.description || "",
        category: item.category || "general",
        acquiredAt: new Date().toISOString()
      };

    this._state.inventory.push(record);
    this._touch("inventory", null, record);
    return true;
  }

  hasInventoryItem(itemId) {
    return this._state.inventory.some((entry) => (typeof entry === "string" ? entry === itemId : entry?.id === itemId));
  }

  updateInventory(updater) {
    const previous = cloneValue(this._state.inventory);
    const draft = cloneValue(this._state.inventory);
    const next = typeof updater === "function" ? (updater(draft) || draft) : cloneValue(updater);
    this._state.inventory = Array.isArray(next) ? next : previous;
    this._touch("inventory", previous, this.getSection("inventory"));
    return this.getSection("inventory");
  }

  updateEvidence(updater) {
    const previous = cloneValue(this._state.evidence);
    const draft = cloneValue(this._state.evidence);
    const next = typeof updater === "function" ? (updater(draft) || draft) : cloneValue(updater);
    this._state.evidence = Array.isArray(next) ? next : previous;
    this._touch("evidence", previous, this.getSection("evidence"));
    return this.getSection("evidence");
  }

  updateInvestigation(updater) {
    const previous = cloneValue(this._state.investigation);
    const draft = cloneValue(this._state.investigation);
    const next = typeof updater === "function" ? (updater(draft) || draft) : { ...draft, ...cloneValue(updater) };
    this._state.investigation = next;
    this._touch("investigation", previous, this.getSection("investigation"));
    return this.getSection("investigation");
  }

  updateHorror(updater) {
    const previous = cloneValue(this._state.horror);
    const draft = cloneValue(this._state.horror);
    const next = typeof updater === "function" ? (updater(draft) || draft) : { ...draft, ...cloneValue(updater) };
    this._state.horror = next;
    this._touch("horror", previous, this.getSection("horror"));
    return this.getSection("horror");
  }

  /**
   * Antaramuka integrasi bersih untuk menambah bukti unik (sedia untuk Evidence System Phase 05).
   * @param {{ id: string, name: string, category?: string, description?: string, locationId?: string, chapterId?: string }} evidence
   * @returns {boolean} True jika bukti baharu ditemui (false jika sudah direkodkan).
   */
  addEvidence(evidence) {
    const id = typeof evidence === "string" ? evidence.trim() : evidence?.id?.trim();
    if (!id) return false;

    const exists = this._state.evidence.some((entry) => (typeof entry === "string" ? entry === id : entry?.id === id));
    if (exists) return false;

    const record = typeof evidence === "string"
      ? { id, name: id, discoveredAt: new Date().toISOString() }
      : {
        id,
        name: evidence.name || id,
        category: evidence.category || "document",
        description: evidence.description || "",
        locationId: evidence.locationId || this._state.currentLocation,
        chapterId: evidence.chapterId || this._state.currentChapter,
        discoveredAt: new Date().toISOString()
      };

    this._state.evidence.push(record);
    this._touch("evidence", null, record);
    return true;
  }

  hasEvidence(evidenceId) {
    return this._state.evidence.some((entry) => (typeof entry === "string" ? entry === evidenceId : entry?.id === evidenceId));
  }

  updateSettings(nextSettings) {
    if (!nextSettings || typeof nextSettings !== "object") {
      throw new TypeError("Data tetapan tidak sah.");
    }

    const previous = cloneValue(this._state.settings);
    this._state.settings = cloneValue(nextSettings);
    this._touch("settings", previous, this.getSection("settings"));
    return this.getSection("settings");
  }

  /**
   * Memulihkan data asas permainan daripada rekod simpanan yang telah disahkan.
   * @param {object} saveData
   */
  hydrateFromSave(saveData) {
    if (!saveData || typeof saveData !== "object") {
      throw new TypeError("Data simpanan tidak sah untuk dipulihkan.");
    }

    const base = createInitialState(this._config);
    const preservedSettings = cloneValue(this._state.settings);

    if (typeof saveData.currentChapter === "string" && saveData.currentChapter.trim() !== "") {
      base.currentChapter = saveData.currentChapter;
    }

    if (typeof saveData.currentLocation === "string" && saveData.currentLocation.trim() !== "") {
      base.currentLocation = saveData.currentLocation;
    }

    if (saveData.player && typeof saveData.player.name === "string") {
      base.player.name = saveData.player.name.trim();
    }

    if (Array.isArray(saveData.inventory)) {
      base.inventory = cloneValue(saveData.inventory);
    }

    if (Array.isArray(saveData.evidence)) {
      base.evidence = cloneValue(saveData.evidence);
    }

    if (saveData.investigation && typeof saveData.investigation === "object") {
      base.investigation = {
        notes: Array.isArray(saveData.investigation.notes) ? cloneValue(saveData.investigation.notes) : [],
        missedOptional: Array.isArray(saveData.investigation.missedOptional) ? cloneValue(saveData.investigation.missedOptional) : []
      };
    }

    if (saveData.horror && typeof saveData.horror === "object") {
      const savedRe = saveData.horror.randomEncounters && typeof saveData.horror.randomEncounters === "object"
        ? saveData.horror.randomEncounters
        : {};
      base.horror = {
        completedEvents: Array.isArray(saveData.horror.completedEvents) ? cloneValue(saveData.horror.completedEvents) : [],
        ignoredEvents: Array.isArray(saveData.horror.ignoredEvents) ? cloneValue(saveData.horror.ignoredEvents) : [],
        activeEventId: saveData.horror.activeEventId || null,
        eventHistory: Array.isArray(saveData.horror.eventHistory) ? cloneValue(saveData.horror.eventHistory) : [],
        lastTriggeredAt: saveData.horror.lastTriggeredAt && typeof saveData.horror.lastTriggeredAt === "object"
          ? cloneValue(saveData.horror.lastTriggeredAt)
          : {},
        randomEncounters: {
          completedIds: Array.isArray(savedRe.completedIds) ? cloneValue(savedRe.completedIds) : [],
          lastTriggeredAt: savedRe.lastTriggeredAt && typeof savedRe.lastTriggeredAt === "object"
            ? cloneValue(savedRe.lastTriggeredAt)
            : {},
          recentIds: Array.isArray(savedRe.recentIds) ? cloneValue(savedRe.recentIds) : []
        }
      };
    }

    if (saveData.storyFlags && typeof saveData.storyFlags === "object") {
      base.storyFlags = { ...base.storyFlags, ...saveData.storyFlags };
    }

    if (saveData.storyProgress && typeof saveData.storyProgress === "object") {
      base.storyProgress = {
        ...base.storyProgress,
        ...cloneValue(saveData.storyProgress),
        chapterStates: {
          ...base.storyProgress.chapterStates,
          ...(saveData.storyProgress.chapterStates || {})
        }
      };
    }

    if (saveData.playerFreedom && typeof saveData.playerFreedom === "object") {
      const savedFreedom = cloneValue(saveData.playerFreedom);
      base.playerFreedom = {
        ...base.playerFreedom,
        ...savedFreedom,
        closedBranches: Array.isArray(savedFreedom.closedBranches) ? savedFreedom.closedBranches : [],
        decisionHistory: Array.isArray(savedFreedom.decisionHistory) ? savedFreedom.decisionHistory : [],
        pendingConsequences: Array.isArray(savedFreedom.pendingConsequences) ? savedFreedom.pendingConsequences : [],
        triggeredConsequences: Array.isArray(savedFreedom.triggeredConsequences) ? savedFreedom.triggeredConsequences : [],
        locationAccessOverrides: savedFreedom.locationAccessOverrides && typeof savedFreedom.locationAccessOverrides === "object"
          ? savedFreedom.locationAccessOverrides
          : {},
        personalityTraits: {
          ...base.playerFreedom.personalityTraits,
          ...(savedFreedom.personalityTraits || {})
        },
        endingTrack: {
          ...base.playerFreedom.endingTrack,
          ...(savedFreedom.endingTrack || {}),
          weights: {
            ...base.playerFreedom.endingTrack.weights,
            ...(savedFreedom.endingTrack?.weights || {})
          }
        }
      };
    }

    if (saveData.friendRelationship && typeof saveData.friendRelationship === "object") {
      base.friendRelationship = {
        ...base.friendRelationship,
        ...cloneValue(saveData.friendRelationship)
      };
    }

    if (saveData.playerStatus && typeof saveData.playerStatus === "object") {
      base.playerStatus = {
        ...base.playerStatus,
        ...cloneValue(saveData.playerStatus)
      };
    }

    if (saveData.exploration && typeof saveData.exploration === "object") {
      const savedExp = cloneValue(saveData.exploration);
      base.exploration = {
        ...base.exploration,
        ...savedExp,
        discoveredLocations: Array.isArray(savedExp.discoveredLocations) ? savedExp.discoveredLocations : base.exploration.discoveredLocations,
        visitedLocations: Array.isArray(savedExp.visitedLocations) ? savedExp.visitedLocations : base.exploration.visitedLocations,
        unlockedLocations: Array.isArray(savedExp.unlockedLocations) ? savedExp.unlockedLocations : base.exploration.unlockedLocations,
        refusedLocations: Array.isArray(savedExp.refusedLocations) ? savedExp.refusedLocations : [],
        locationHistory: Array.isArray(savedExp.locationHistory) ? savedExp.locationHistory : [],
        inspectedObjects: Array.isArray(savedExp.inspectedObjects) ? savedExp.inspectedObjects : [],
        documentsRead: Array.isArray(savedExp.documentsRead) ? savedExp.documentsRead : [],
        itemsDiscovered: Array.isArray(savedExp.itemsDiscovered) ? savedExp.itemsDiscovered : [],
        evidenceDiscovered: Array.isArray(savedExp.evidenceDiscovered) ? savedExp.evidenceDiscovered : [],
        objectStates: savedExp.objectStates && typeof savedExp.objectStates === "object" ? savedExp.objectStates : {},
        explorationDecisions: Array.isArray(savedExp.explorationDecisions) ? savedExp.explorationDecisions : []
      };
    }

    if (saveData.endingOutcome && typeof saveData.endingOutcome === "object") {
      base.endingOutcome = cloneValue(saveData.endingOutcome);
    }

    if (Number.isFinite(Number(saveData.playtimeSeconds)) && Number(saveData.playtimeSeconds) >= 0) {
      base.playtimeSeconds = Math.floor(Number(saveData.playtimeSeconds));
    }

    base.settings = preservedSettings;
    const previous = this.getState();
    this._state = base;
    this._touch("hydrateFromSave", previous, this.getState());
    return this.getState();
  }

  reset() {
    const previous = this.getState();
    const preservedSettings = cloneValue(this._state.settings);
    this._state = createInitialState(this._config);
    this._state.settings = preservedSettings;
    this._touch("reset", previous, this.getState());
    return this.getState();
  }

  setEndingOutcome(outcome) {
    const previous = cloneValue(this._state.endingOutcome);
    this._state.endingOutcome = outcome ? cloneValue(outcome) : null;
    this._touch("endingOutcome", previous, this.getSection("endingOutcome"));
    return this.getSection("endingOutcome");
  }

  setPlaytimeSeconds(seconds) {
    const clean = Math.max(0, Math.floor(Number(seconds) || 0));
    this._state.playtimeSeconds = clean;
    return this._state.playtimeSeconds;
  }

  _touch(path, previousValue, newValue) {
    this._state.meta.lastUpdated = new Date().toISOString();

    if (this._eventBus) {
      this._eventBus.emit(EVENTS.STATE_CHANGED, {
        path,
        previousValue,
        newValue,
        timestamp: this._state.meta.lastUpdated
      });
    }
  }
}
