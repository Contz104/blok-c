/**
 * BLOK C — Sistem Ketakutan / Fear System (Phase 06 / Milestone 02)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus tahap ketakutan pemain (Calm / Uneasy / Frightened / Terrified) dengan
 * had boleh dikonfigurasi, integrasi Horror Intensity, serta kesan naratif & suasana
 * terkawal tanpa merampas kawalan pemain atau menyebabkan Game Over rawak.
 */

import { EVENTS } from "../core/event-bus.js";

const NARRATIVE_MODIFIERS = Object.freeze({
  calm: "",
  uneasy: "Suasana asrama terasa semakin janggal dan sunyi.",
  frightened: "Jantung kau berdegup lebih kencang; setiap bunyi kecil membuatkan kau lebih berwaspada.",
  terrified: "Nafas kau terasa sesak dan fikiran mula terganggu—namun kau masih mampu menentukan langkah sendiri."
});

export class FearSystem {
  /**
   * @param {{ config: object, eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager, settingsManager: import("../core/settings-manager.js").SettingsManager, playerStatus: import("./player-status.js").PlayerStatusSystem }} options
   */
  constructor({ config, eventBus, stateManager, settingsManager, playerStatus }) {
    this._config = config;
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._settingsManager = settingsManager;
    this._playerStatus = playerStatus;
  }

  init() {
    this._syncDocumentFearLevel();
    if (!this._boundChapterRelief) {
      this._eventBus?.on(EVENTS.CHAPTER_CHANGED, ({ previousChapter, currentChapter } = {}) => {
        if (previousChapter && currentChapter && previousChapter !== currentChapter && this.getFear() > 45) {
          this.decreaseFear(15, {
            source: "chapter_transition",
            reason: "Peralihan ke babak baharu memberi ruang seketika untuk menenangkan fikiran."
          });
        }
      });
      this._boundChapterRelief = true;
    }
    return this.getSnapshot();
  }

  getThresholds() {
    return this._config.horror?.fearThresholds || [
      { id: "calm", label: "Tenang", min: 0, max: 24 },
      { id: "uneasy", label: "Gelisah", min: 25, max: 49 },
      { id: "frightened", label: "Gementar", min: 50, max: 74 },
      { id: "terrified", label: "Cemas", min: 75, max: 100 }
    ];
  }

  getFear() {
    return this._stateManager.getSection("playerStatus").fear;
  }

  getFearLevel(value = this.getFear()) {
    const thresholds = this.getThresholds();
    const numeric = Math.min(100, Math.max(0, Number(value) || 0));
    const match = thresholds.find((t) => numeric >= t.min && numeric <= t.max) || thresholds[0];
    return {
      ...match,
      value: numeric,
      narrativeNote: NARRATIVE_MODIFIERS[match.id] || ""
    };
  }

  getSnapshot() {
    const level = this.getFearLevel();
    return {
      fear: level.value,
      levelId: level.id,
      levelLabel: level.label,
      narrativeNote: level.narrativeNote
    };
  }

  /**
   * Naikkan tahap ketakutan akibat pencetus sah (peristiwa paranormal, bukti mengganggu, lokasi terpencil).
   * Tidak pernah menyebabkan Game Over atau menyekat kemajuan cerita.
   * @param {number} amount
   * @param {{ source?: string, reason?: string }} [meta]
   */
  increaseFear(amount, meta = {}) {
    const rawAmount = Number(amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return this.getSnapshot();
    }

    const intensity = this._settingsManager?.getSettings()?.display?.horrorIntensity || "normal";
    const multiplier = intensity === "reduced"
      ? (this._config.horror?.reducedIntensityFearMultiplier ?? 0.75)
      : 1;
    const adjusted = Math.max(1, Math.round(rawAmount * multiplier));

    const before = this.getFear();
    const prevLevel = this.getFearLevel(before);

    const updated = this._stateManager.updatePlayerStatus({ fear: before + adjusted });
    const nextLevel = this.getFearLevel(updated.fear);

    // Kesan terkawal ke atas tumpuan apabila ketakutan tinggi (tanpa menghalang permainan)
    if (nextLevel.id === "terrified" && prevLevel.id !== "terrified") {
      this._playerStatus?.adjustFocus(-8, "Ketakutan memuncak mengganggu tumpuan seketika.");
    } else if (nextLevel.id === "frightened" && prevLevel.id === "uneasy") {
      this._playerStatus?.adjustFocus(-4, "Rasa gementar sedikit mengurangkan fokus.");
    }

    this._syncDocumentFearLevel(nextLevel.id);
    this._emitFearEvents(before, updated.fear, prevLevel, nextLevel, meta);
    return this.getSnapshot();
  }

  /**
   * Kurangkan tahap ketakutan hanya melalui syarat gameplay yang sah (seperti bertenang di dormitori).
   * @param {number} amount
   * @param {{ source: string, reason?: string }} meta
   */
  decreaseFear(amount, meta = {}) {
    const rawAmount = Number(amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0 || !meta.source) {
      return this.getSnapshot();
    }

    const before = this.getFear();
    const prevLevel = this.getFearLevel(before);

    const updated = this._stateManager.updatePlayerStatus({ fear: before - rawAmount });
    const nextLevel = this.getFearLevel(updated.fear);

    this._syncDocumentFearLevel(nextLevel.id);
    this._emitFearEvents(before, updated.fear, prevLevel, nextLevel, meta);
    return this.getSnapshot();
  }

  getNarrativeModifier() {
    return this.getFearLevel().narrativeNote;
  }

  _syncDocumentFearLevel(levelId = this.getFearLevel().id) {
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.dataset.fearLevel = levelId;
    }
  }

  _emitFearEvents(previousFear, currentFear, prevLevel, nextLevel, meta) {
    this._eventBus?.emit(EVENTS.FEAR_CHANGED, {
      previousFear,
      currentFear,
      level: nextLevel,
      source: meta.source || "unknown",
      reason: meta.reason || ""
    });

    if (prevLevel.id !== nextLevel.id) {
      this._eventBus?.emit(EVENTS.FEAR_LEVEL_CHANGED, {
        previousLevel: prevLevel,
        currentLevel: nextLevel
      });
    }
  }
}
