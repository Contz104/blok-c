/**
 * BLOK C — Pemeriksa Simpanan Permainan (Phase 02 / Milestone 01C & 01D)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memeriksa dan mengesahkan kewujudan fail simpanan sebenar dalam LocalStorage
 * tanpa mencipta slot palsu atau data rekaan. Sistem simpanan penuh akan
 * dilengkapkan pada Phase 08.
 */

import { GAME_CONFIG } from "./config.js";
import { ERROR_SEVERITY } from "./error-handler.js";

export class SaveInspector {
  /**
   * @param {{ config?: object, errorHandler?: import("./error-handler.js").ErrorHandler }} [options]
   */
  constructor({ config = GAME_CONFIG, errorHandler = null } = {}) {
    this._config = config;
    this._errorHandler = errorHandler;
    this._lastInspection = {
      storageAvailable: true,
      validSaves: [],
      corruptSlots: []
    };
  }

  init() {
    this.inspectAll();
    return this._lastInspection;
  }

  /**
   * Mengimbas kunci simpanan rasmi (autosave dan slot manual) dalam LocalStorage.
   * Tidak memadam data pemain walaupun rosak.
   */
  inspectAll() {
    if (typeof window === "undefined" || !window.localStorage) {
      this._lastInspection = {
        storageAvailable: false,
        validSaves: [],
        corruptSlots: []
      };
      return this._lastInspection;
    }

    const candidates = [
      { key: this._config.save.autosaveKey, label: "Simpanan Automatik", type: "autosave" }
    ];

    for (let slot = 1; slot <= this._config.save.maxManualSlots; slot += 1) {
      candidates.push({
        key: `${this._config.save.manualSlotPrefix}${slot}`,
        label: `Slot Simpanan ${slot}`,
        type: "manual"
      });
    }

    const validSaves = [];
    const corruptSlots = [];

    for (const candidate of candidates) {
      let raw = null;
      try {
        raw = window.localStorage.getItem(candidate.key);
      } catch (error) {
        this._reportWarning(error, candidate.key, "Akses LocalStorage disekat oleh pelayar.");
        this._lastInspection = { storageAvailable: false, validSaves: [], corruptSlots: [] };
        return this._lastInspection;
      }

      if (raw === null) {
        continue;
      }

      const parsedResult = this._parseAndValidate(raw);
      if (parsedResult.valid) {
        const data = parsedResult.data;
        validSaves.push({
          key: candidate.key,
          label: candidate.label,
          type: candidate.type,
          playerName: data.player.name.trim(),
          chapterId: data.currentChapter,
          locationId: data.currentLocation,
          savedAt: data.savedAt || data.meta?.lastUpdated || null,
          saveVersion: data.saveVersion,
          data
        });
      } else {
        corruptSlots.push({
          key: candidate.key,
          label: candidate.label,
          reason: parsedResult.reason
        });
      }
    }

    validSaves.sort((a, b) => {
      const timeA = a.savedAt ? Date.parse(a.savedAt) || 0 : 0;
      const timeB = b.savedAt ? Date.parse(b.savedAt) || 0 : 0;
      return timeB - timeA;
    });

    this._lastInspection = {
      storageAvailable: true,
      validSaves,
      corruptSlots
    };

    return this._lastInspection;
  }

  hasValidSave() {
    const report = this.inspectAll();
    return report.validSaves.length > 0;
  }

  getLatestValidSave() {
    const report = this.inspectAll();
    return report.validSaves[0] ?? null;
  }

  getSaveByKey(storageKey) {
    const report = this.inspectAll();
    return report.validSaves.find((item) => item.key === storageKey) ?? null;
  }

  _parseAndValidate(raw) {
    try {
      const data = JSON.parse(raw);

      if (!data || typeof data !== "object") {
        return { valid: false, reason: "Format data simpanan tidak sah." };
      }

      if (!Number.isInteger(data.saveVersion) || data.saveVersion < 1) {
        return { valid: false, reason: "Versi simpanan tiada atau tidak disokong." };
      }

      if (!data.player || typeof data.player.name !== "string" || data.player.name.trim() === "") {
        return { valid: false, reason: "Maklumat nama pemain tidak lengkap." };
      }

      if (typeof data.currentChapter !== "string" || data.currentChapter.trim() === "") {
        return { valid: false, reason: "Maklumat chapter tidak lengkap." };
      }

      if (typeof data.currentLocation !== "string" || data.currentLocation.trim() === "") {
        return { valid: false, reason: "Maklumat lokasi tidak lengkap." };
      }

      return { valid: true, data };
    } catch {
      return { valid: false, reason: "Fail simpanan rosak dan tidak dapat dibaca." };
    }
  }

  _reportWarning(error, key, userMessage) {
    if (this._errorHandler) {
      this._errorHandler.handle(error, {
        source: `SaveInspector:${key}`,
        severity: ERROR_SEVERITY.WARNING,
        code: "SAVE_INSPECT_WARNING",
        userMessage
      });
    }
  }
}
