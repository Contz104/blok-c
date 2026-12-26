/**
 * BLOK C — Pengurus Tetapan Permainan (Phase 02 / Milestone 04)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memuatkan, mengesahkan, menerapkan dan menyimpan tetapan pemain dalam LocalStorage.
 * Mengendalikan data rosak dengan selamat tanpa menjejaskan permulaan aplikasi.
 */

import { GAME_CONFIG, getDefaultSettings } from "./config.js";
import { EVENTS } from "./event-bus.js";
import { ERROR_SEVERITY } from "./error-handler.js";

function clampUnit(value, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(1, Math.max(0, num)) * 100) / 100;
}

export class SettingsManager {
  /**
   * @param {{ config?: object, eventBus?: import("./event-bus.js").EventBus, errorHandler?: import("./error-handler.js").ErrorHandler, stateManager?: import("./state-manager.js").StateManager }} options
   */
  constructor({ config = GAME_CONFIG, eventBus = null, errorHandler = null, stateManager = null } = {}) {
    this._config = config;
    this._eventBus = eventBus;
    this._errorHandler = errorHandler;
    this._stateManager = stateManager;
    this._storageKey = config.save.settingsKey;
    this._settings = getDefaultSettings(config);
    this._storageAvailable = true;
    this._loadedFromStorage = false;
  }

  init() {
    const { settings, fromStorage } = this._loadFromStorage();
    this._settings = settings;
    this._loadedFromStorage = fromStorage;

    this._syncAndApply();

    if (this._eventBus) {
      this._eventBus.emit(EVENTS.SETTINGS_LOADED, {
        settings: this.getSettings(),
        fromStorage
      });
    }

    return this.getSettings();
  }

  getSettings() {
    return {
      language: this._settings.language,
      display: { ...this._settings.display },
      audio: { ...this._settings.audio }
    };
  }

  isStorageAvailable() {
    return this._storageAvailable;
  }

  wasLoadedFromStorage() {
    return this._loadedFromStorage;
  }

  /**
   * Kemas kini sebahagian tetapan audio atau paparan dan simpan ke LocalStorage.
   * @param {{ audio?: object, display?: object }} patch
   */
  update(patch = {}) {
    if (!patch || typeof patch !== "object") {
      return this.getSettings();
    }

    const merged = {
      language: this._config.language.primary,
      audio: {
        ...this._settings.audio,
        ...(patch.audio && typeof patch.audio === "object" ? patch.audio : {})
      },
      display: {
        ...this._settings.display,
        ...(patch.display && typeof patch.display === "object" ? patch.display : {})
      }
    };

    this._settings = this._sanitize(merged);
    this._persist();
    this._syncAndApply();

    const snapshot = this.getSettings();
    if (this._eventBus) {
      this._eventBus.emit(EVENTS.SETTINGS_CHANGED, snapshot);
    }

    return snapshot;
  }

  /**
   * Tetapkan semula semua tetapan kepada nilai asal dan simpan ke LocalStorage.
   */
  resetToDefaults() {
    this._settings = getDefaultSettings(this._config);
    this._persist();
    this._syncAndApply();

    const snapshot = this.getSettings();
    if (this._eventBus) {
      this._eventBus.emit(EVENTS.SETTINGS_RESET, snapshot);
      this._eventBus.emit(EVENTS.SETTINGS_CHANGED, snapshot);
    }

    return snapshot;
  }

  /**
   * Terapkan tetapan visual yang aktif ke DOM root.
   */
  applyToDocument() {
    if (typeof document === "undefined" || !document.documentElement) {
      return;
    }

    const root = document.documentElement;
    const { display, audio } = this._settings;

    root.dataset.screenEffects = display.screenEffects ? "on" : "off";
    root.dataset.screenShake = display.screenShake ? "on" : "off";
    root.dataset.horrorIntensity = display.horrorIntensity;
    root.dataset.textSpeed = display.textSpeed;
    root.dataset.audioMuted = audio.muted ? "true" : "false";
  }

  _syncAndApply() {
    this.applyToDocument();
    if (this._stateManager) {
      this._stateManager.updateSettings(this.getSettings());
    }
  }

  _loadFromStorage() {
    const defaults = getDefaultSettings(this._config);

    if (typeof window === "undefined" || !window.localStorage) {
      this._storageAvailable = false;
      return { settings: defaults, fromStorage: false };
    }

    try {
      const raw = window.localStorage.getItem(this._storageKey);
      if (raw === null) {
        return { settings: defaults, fromStorage: false };
      }

      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        throw new Error("Format tetapan tersimpan bukan objek JSON yang sah.");
      }

      return {
        settings: this._sanitize(parsed),
        fromStorage: true
      };
    } catch (error) {
      if (this._errorHandler) {
        this._errorHandler.handle(error, {
          source: "SettingsManager._loadFromStorage",
          severity: ERROR_SEVERITY.WARNING,
          code: "SETTINGS_CORRUPT_FALLBACK",
          userMessage: "Data tetapan lama tidak dapat dibaca. Tetapan asal digunakan buat sementara waktu."
        });
      }
      return { settings: defaults, fromStorage: false };
    }
  }

  _persist() {
    if (typeof window === "undefined" || !window.localStorage) {
      this._storageAvailable = false;
      return false;
    }

    try {
      const payload = {
        version: this._config.save.saveVersion,
        updatedAt: new Date().toISOString(),
        ...this.getSettings()
      };
      window.localStorage.setItem(this._storageKey, JSON.stringify(payload));
      this._storageAvailable = true;
      return true;
    } catch (error) {
      this._storageAvailable = false;
      if (this._errorHandler) {
        this._errorHandler.handle(error, {
          source: "SettingsManager._persist",
          severity: ERROR_SEVERITY.WARNING,
          code: "SETTINGS_SAVE_FAILED",
          userMessage: "Tetapan tidak dapat disimpan ke LocalStorage pelayar ini."
        });
      }
      return false;
    }
  }

  _sanitize(candidate) {
    const defaults = getDefaultSettings(this._config);
    const validTextSpeeds = this._config.displayOptions?.textSpeeds || ["slow", "normal", "fast"];
    const validIntensities = this._config.displayOptions?.horrorIntensities || ["reduced", "normal"];

    const audioInput = candidate?.audio && typeof candidate.audio === "object" ? candidate.audio : {};
    const displayInput = candidate?.display && typeof candidate.display === "object" ? candidate.display : {};

    return {
      // v1.0.0 menggunakan Bahasa Melayu sahaja
      language: this._config.language.primary,
      audio: {
        masterVolume: clampUnit(audioInput.masterVolume, defaults.audio.masterVolume),
        musicVolume: clampUnit(audioInput.musicVolume, defaults.audio.musicVolume),
        sfxVolume: clampUnit(audioInput.sfxVolume, defaults.audio.sfxVolume),
        ambientVolume: clampUnit(audioInput.ambientVolume, defaults.audio.ambientVolume),
        muted: typeof audioInput.muted === "boolean" ? audioInput.muted : defaults.audio.muted,
        requireUserInteraction: defaults.audio.requireUserInteraction
      },
      display: {
        screenEffects: typeof displayInput.screenEffects === "boolean"
          ? displayInput.screenEffects
          : defaults.display.screenEffects,
        screenShake: typeof displayInput.screenShake === "boolean"
          ? displayInput.screenShake
          : defaults.display.screenShake,
        horrorIntensity: validIntensities.includes(displayInput.horrorIntensity)
          ? displayInput.horrorIntensity
          : defaults.display.horrorIntensity,
        textSpeed: validTextSpeeds.includes(displayInput.textSpeed)
          ? displayInput.textSpeed
          : defaults.display.textSpeed,
        respectReducedMotion: defaults.display.respectReducedMotion
      }
    };
  }
}
