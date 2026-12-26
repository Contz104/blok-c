/**
 * BLOK C — Antaramuka Tetapan Permainan (Phase 02 / Milestone 04)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Menyambungkan kawalan audio, kelajuan teks, kesan visual, tahap seram,
 * bahasa rasmi dan tetapan semula kepada SettingsManager dengan penyimpanan LocalStorage.
 */

import { EVENTS } from "../core/event-bus.js";

function toPercent(unitValue) {
  return Math.round(Math.min(1, Math.max(0, Number(unitValue) || 0)) * 100);
}

function toUnit(percentValue) {
  return Math.round(Math.min(100, Math.max(0, Number(percentValue) || 0))) / 100;
}

export class SettingsUI {
  /**
   * @param {{ engine: import("../engine/game-engine.js").GameEngine }} options
   */
  constructor({ engine }) {
    this._engine = engine;
    this._config = engine.getConfig();
    this._eventBus = engine.getEventBus();
    this._settingsManager = engine.getModule("settings");
    this._feedbackTimer = null;
  }

  init() {
    this._renderStaticInfo();
    this.syncFromSettings();
    this._bindControls();

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "settings") {
        this.syncFromSettings();
      }
    });
  }

  _renderStaticInfo() {
    const langValue = document.getElementById("setting-language-value");
    if (langValue) {
      langValue.textContent = `${this._config.language.label} (Malaysia)`;
    }
  }

  syncFromSettings() {
    const settings = this._settingsManager.getSettings();

    this._syncSlider("setting-master-volume", "val-master-volume", settings.audio.masterVolume);
    this._syncSlider("setting-music-volume", "val-music-volume", settings.audio.musicVolume);
    this._syncSlider("setting-sfx-volume", "val-sfx-volume", settings.audio.sfxVolume);

    this._syncCheckbox("setting-audio-muted", "val-audio-muted", settings.audio.muted, "Dibisukan", "Aktif");
    this._updateMutedSliderState(settings.audio.muted);

    this._syncRadioGroup("text-speed", settings.display.textSpeed);
    this._syncCheckbox(
      "setting-screen-effects",
      "val-screen-effects",
      settings.display.screenEffects,
      "Aktif",
      "Dimatikan"
    );
    this._syncCheckbox(
      "setting-screen-shake",
      "val-screen-shake",
      settings.display.screenShake,
      "Aktif",
      "Dimatikan"
    );
    this._syncRadioGroup("horror-intensity", settings.display.horrorIntensity);
  }

  _bindControls() {
    this._bindVolumeSlider("setting-master-volume", "val-master-volume", "masterVolume");
    this._bindVolumeSlider("setting-music-volume", "val-music-volume", "musicVolume");
    this._bindVolumeSlider("setting-sfx-volume", "val-sfx-volume", "sfxVolume");

    const muteToggle = document.getElementById("setting-audio-muted");
    muteToggle?.addEventListener("change", () => {
      const muted = Boolean(muteToggle.checked);
      this._settingsManager.update({ audio: { muted } });
      this._syncCheckbox("setting-audio-muted", "val-audio-muted", muted, "Dibisukan", "Aktif");
      this._updateMutedSliderState(muted);
      this._showFeedback(muted ? "Semua audio dibisukan. Tetapan disimpan." : "Audio diaktifkan. Tetapan disimpan.");
    });

    const speedRadios = document.querySelectorAll('input[name="text-speed"]');
    for (const radio of speedRadios) {
      radio.addEventListener("change", () => {
        if (!radio.checked) return;
        this._settingsManager.update({ display: { textSpeed: radio.value } });
        this._showFeedback("Kelajuan teks dikemas kini dan disimpan.");
      });
    }

    const screenEffectsToggle = document.getElementById("setting-screen-effects");
    screenEffectsToggle?.addEventListener("change", () => {
      const enabled = Boolean(screenEffectsToggle.checked);
      this._settingsManager.update({ display: { screenEffects: enabled } });
      this._syncCheckbox("setting-screen-effects", "val-screen-effects", enabled, "Aktif", "Dimatikan");
      this._showFeedback(enabled ? "Kesan skrin diaktifkan dan disimpan." : "Kesan skrin dimatikan dan disimpan.");
    });

    const screenShakeToggle = document.getElementById("setting-screen-shake");
    screenShakeToggle?.addEventListener("change", () => {
      const enabled = Boolean(screenShakeToggle.checked);
      this._settingsManager.update({ display: { screenShake: enabled } });
      this._syncCheckbox("setting-screen-shake", "val-screen-shake", enabled, "Aktif", "Dimatikan");
      this._showFeedback(enabled ? "Gegaran skrin diaktifkan dan disimpan." : "Gegaran skrin dimatikan dan disimpan.");
    });

    const intensityRadios = document.querySelectorAll('input[name="horror-intensity"]');
    for (const radio of intensityRadios) {
      radio.addEventListener("change", () => {
        if (!radio.checked) return;
        this._settingsManager.update({ display: { horrorIntensity: radio.value } });
        const label = radio.value === "reduced" ? "Dikurangkan" : "Biasa";
        this._showFeedback(`Tahap seram ditetapkan kepada ${label} dan disimpan.`);
      });
    }

    const resetBtn = document.getElementById("btn-settings-reset");
    resetBtn?.addEventListener("click", () => {
      this._settingsManager.resetToDefaults();
      this.syncFromSettings();
      this._showFeedback("Semua tetapan telah dikembalikan kepada tetapan asal.");
    });
  }

  _bindVolumeSlider(inputId, outputId, key) {
    const input = document.getElementById(inputId);
    const output = document.getElementById(outputId);
    if (!input) return;

    input.addEventListener("input", () => {
      if (output) output.textContent = `${input.value}%`;
    });

    input.addEventListener("change", () => {
      const unitValue = toUnit(input.value);
      this._settingsManager.update({ audio: { [key]: unitValue } });
      if (output) output.textContent = `${toPercent(unitValue)}%`;
      this._showFeedback("Tetapan kelantangan audio telah disimpan.");
    });
  }

  _syncSlider(inputId, outputId, unitValue) {
    const pct = toPercent(unitValue);
    const input = document.getElementById(inputId);
    const output = document.getElementById(outputId);
    if (input) input.value = String(pct);
    if (output) output.textContent = `${pct}%`;
  }

  _syncCheckbox(inputId, labelId, checked, onText, offText) {
    const input = document.getElementById(inputId);
    const label = document.getElementById(labelId);
    if (input) input.checked = Boolean(checked);
    if (label) label.textContent = checked ? onText : offText;
  }

  _syncRadioGroup(name, activeValue) {
    const radios = document.querySelectorAll(`input[name="${name}"]`);
    for (const radio of radios) {
      radio.checked = radio.value === activeValue;
    }
  }

  _updateMutedSliderState(muted) {
    const group = document.getElementById("audio-sliders-group");
    if (group) {
      group.classList.toggle("settings-group--muted", Boolean(muted));
    }
  }

  _showFeedback(message) {
    const banner = document.getElementById("settings-feedback");
    if (!banner) return;

    const suffix = this._settingsManager.isStorageAvailable()
      ? ""
      : " (LocalStorage tidak tersedia pada pelayar ini.)";

    banner.textContent = `${message}${suffix}`;
    banner.classList.add("feedback-toast--visible");

    if (this._feedbackTimer) {
      window.clearTimeout(this._feedbackTimer);
    }

    this._feedbackTimer = window.setTimeout(() => {
      banner.classList.remove("feedback-toast--visible");
    }, 3200);
  }
}
