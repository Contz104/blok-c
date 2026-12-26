/**
 * BLOK C — Sistem Status Pemain (Phase 06 / Milestone 01)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus 4 atribut bermakna: Condition, Fear, Focus dan Exploration Progress.
 * Tiada mekanik survival tidak berkaitan (lapar/dahaga/stamina); semua perubahan
 * dikawal oleh peristiwa cerita, sistem ketakutan dan penerokaan.
 */

import { EVENTS } from "../core/event-bus.js";

export class PlayerStatusSystem {
  /**
   * @param {{ config: object, eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager }} options
   */
  constructor({ config, eventBus, stateManager }) {
    this._config = config;
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._fearSystem = null;
  }

  bindFearSystem(fearSystem) {
    this._fearSystem = fearSystem || null;
  }

  init() {
    return this.getStatus();
  }

  getStatus() {
    const raw = this._stateManager.getSection("playerStatus");
    return {
      ...raw,
      conditionTier: this.getConditionTier(raw.condition),
      focusTier: this.getFocusTier(raw.focus),
      observationClarity: this.getObservationClarity(raw.focus),
      fearLevel: this._fearSystem ? this._fearSystem.getFearLevel(raw.fear) : null
    };
  }

  /**
   * Ubah keadaan fizikal pemain akibat peristiwa cerita sebenar (bukan rawak).
   * @param {number} delta
   * @param {string} [reason]
   */
  adjustCondition(delta, reason = "") {
    const numeric = Number(delta);
    if (!Number.isFinite(numeric) || numeric === 0) {
      return this.getStatus();
    }

    const before = this._stateManager.getSection("playerStatus").condition;
    const updated = this._stateManager.updatePlayerStatus({ condition: before + numeric });

    this._emitStatusChange("condition", before, updated.condition, reason);
    return this.getStatus();
  }

  /**
   * Ubah daya tumpuan pemain semasa penyiasatan (0–100).
   * @param {number} delta
   * @param {string} [reason]
   */
  adjustFocus(delta, reason = "") {
    const numeric = Number(delta);
    if (!Number.isFinite(numeric) || numeric === 0) {
      return this.getStatus();
    }

    const before = this._stateManager.getSection("playerStatus").focus;
    const updated = this._stateManager.updatePlayerStatus({ focus: before + numeric });

    this._emitStatusChange("focus", before, updated.focus, reason);
    return this.getStatus();
  }

  /**
   * Tindakan bertenang yang sah (contoh: menarik nafas di ruang selamat)
   * untuk mengurangkan Fear secara terkawal dan memulihkan Focus.
   * @param {{ fearReduction?: number, focusRestore?: number, reason?: string }} [options]
   */
  calmDown({ fearReduction = 14, focusRestore = 12, reason = "Menarik nafas dan menenangkan fikiran." } = {}) {
    if (this._fearSystem && fearReduction > 0) {
      this._fearSystem.decreaseFear(fearReduction, { source: "calm_down", reason });
    }
    if (focusRestore > 0) {
      this.adjustFocus(focusRestore, reason);
    }
    return this.getStatus();
  }

  getConditionTier(value = this._stateManager.getSection("playerStatus").condition) {
    if (value >= 75) return "Sihat";
    if (value >= 50) return "Letih";
    if (value >= 25) return "Terganggu";
    return "Lemah";
  }

  getFocusTier(value = this._stateManager.getSection("playerStatus").focus) {
    if (value >= 75) return "Tajam";
    if (value >= 50) return "Stabil";
    if (value >= 25) return "Terganggu";
    return "Kabur";
  }

  /**
   * Mempengaruhi ketajaman pemerhatian tambahan tanpa menyembunyikan maklumat wajib.
   */
  getObservationClarity(focus = this._stateManager.getSection("playerStatus").focus) {
    return focus >= 50 ? "clear" : "hazy";
  }

  _emitStatusChange(field, previousValue, newValue, reason) {
    this._eventBus?.emit(EVENTS.PLAYER_STATUS_CHANGED, {
      field,
      previousValue,
      newValue,
      reason,
      status: this.getStatus()
    });
  }
}
