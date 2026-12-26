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
  return {
    helpedFriend: false,
    trustedFriend: false,
    discoveredOldRecords: false,
    discoveredStudentIdentity: false,
    discoveredEntityPast: false,
    completedMainInvestigation: false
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
    storyFlags: createInitialStoryFlags(),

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
      visitedLocations: [],
      inspectedObjects: [],
      unlockedLocations: [gameplay.initialLocationId]
    },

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

    const current = cloneValue(this._state.friendRelationship);
    this._touch("friendRelationship", previous, current);
    return current;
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

    if (saveData.storyFlags && typeof saveData.storyFlags === "object") {
      base.storyFlags = { ...base.storyFlags, ...saveData.storyFlags };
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
