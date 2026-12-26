/**
 * BLOK C — Sistem Suasana Seram Visual & Audio (Phase 06 / Milestone 04)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengawal kesan visual terkawal (flicker, vignette pulse, subtle distortion, fade dim,
 * screen shake) serta audio suasana & SFX yang mematuhi sekatan autoplay pelayar,
 * kawalan volume/mute, tahap seram (Reduced/Normal), dan pengendalian fail hilang dengan selamat.
 */

import { EVENTS } from "../core/event-bus.js";

const EFFECT_CLASSES = Object.freeze({
  flicker: "fx-flicker",
  vignette_pulse: "fx-vignette-pulse",
  distortion: "fx-distortion",
  shake: "fx-shake",
  fade_dim: "fx-fade-dim"
});

const EFFECT_DURATIONS_MS = Object.freeze({
  flicker: 700,
  vignette_pulse: 850,
  distortion: 650,
  shake: 420,
  fade_dim: 900
});

export class HorrorAtmosphereSystem {
  /**
   * @param {{ config: object, eventBus: import("../core/event-bus.js").EventBus, settingsManager: import("../core/settings-manager.js").SettingsManager, fearSystem: import("./fear-system.js").FearSystem, locationFoundation: import("../engine/location-foundation.js").LocationFoundation }} options
   */
  constructor({ config, eventBus, settingsManager, fearSystem, locationFoundation }) {
    this._config = config;
    this._eventBus = eventBus;
    this._settingsManager = settingsManager;
    this._fearSystem = fearSystem;
    this._locationFoundation = locationFoundation;

    this._audioContext = null;
    this._audioUnlocked = false;
    this._activeSfxCount = 0;
    this._activeAmbientProfile = null;
    this._fxTimers = new Map();
    this._lastVisualEffect = null;
    this._lastAudioCue = null;
    this._gestureBound = false;
  }

  init() {
    this._bindAutoplayUnlock();
    this._bindEvents();
    this.syncAtmosphere();
    return this.getAtmosphereState();
  }

  _bindAutoplayUnlock() {
    if (this._gestureBound || typeof window === "undefined") return;

    const unlock = () => {
      this.unlockAudioFromUserGesture();
    };

    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true });
    this._gestureBound = true;
  }

  _bindEvents() {
    this._eventBus.on(EVENTS.SETTINGS_CHANGED, () => this.syncAtmosphere());
    this._eventBus.on(EVENTS.FEAR_LEVEL_CHANGED, () => this.syncAtmosphere());
    this._eventBus.on(EVENTS.LOCATION_ENTERED, ({ locationId }) => {
      this.setAmbientProfile(locationId);
      this.syncAtmosphere(locationId);
    });
  }

  unlockAudioFromUserGesture() {
    this._audioUnlocked = true;

    if (typeof window === "undefined") return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return true;

    try {
      if (!this._audioContext) {
        this._audioContext = new AudioCtx();
      }
      if (this._audioContext.state === "suspended") {
        void this._audioContext.resume();
      }
    } catch {
      // Sesetengah persekitaran headless tidak menyokong audio output perkakasan
    }

    return true;
  }

  isAudioUnlocked() {
    return this._audioUnlocked;
  }

  /**
   * Segerakkan atribut suasana DOM mengikut lokasi, tahap Fear dan tetapan pemain.
   * @param {string} [locationId]
   */
  syncAtmosphere(locationId = null) {
    const loc = locationId
      ? this._locationFoundation.getLocation(locationId)
      : this._locationFoundation.getCurrentLocation();
    const fear = this._fearSystem.getSnapshot();
    const settings = this._settingsManager.getSettings();

    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.dataset.locationMood = loc?.moodPreset || "default";
      document.documentElement.dataset.fearLevel = fear.levelId;
    }

    const state = this.getAtmosphereState(loc);
    this._eventBus.emit(EVENTS.ATMOSPHERE_CHANGED, {
      ...state,
      settings: settings.display
    });
    return state;
  }

  getAtmosphereState(loc = this._locationFoundation.getCurrentLocation()) {
    const settings = this._settingsManager.getSettings();
    const fear = this._fearSystem.getSnapshot();

    return {
      locationMood: loc?.moodPreset || "default",
      fearLevel: fear.levelId,
      horrorIntensity: settings.display.horrorIntensity,
      screenEffects: settings.display.screenEffects,
      screenShake: settings.display.screenShake,
      audioUnlocked: this._audioUnlocked,
      audioMuted: settings.audio.muted,
      effectiveSfxVolume: this.getEffectiveVolume("sfx"),
      effectiveAmbientVolume: this.getEffectiveVolume("ambient"),
      activeAmbientProfile: this._activeAmbientProfile,
      lastVisualEffect: this._lastVisualEffect,
      lastAudioCue: this._lastAudioCue
    };
  }

  /**
   * Mainkan kesan visual seram terkawal dengan mematuhi Screen Effects, Screen Shake,
   * Horror Intensity (Reduced/Normal) dan prefers-reduced-motion.
   * @param {string} effectType
   */
  triggerVisualEffect(effectType) {
    const settings = this._settingsManager.getSettings();
    const reducedMotion = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reducedMotion || !settings.display.screenEffects) {
      return { played: false, reason: "screen_effects_disabled", effectType };
    }

    let resolvedType = effectType;

    // Hormati tetapan Screen Shake & Tahap Seram Dikurangkan (Reduced)
    if (resolvedType === "shake") {
      if (!settings.display.screenShake || settings.display.horrorIntensity === "reduced") {
        return { played: false, reason: "screen_shake_disabled", effectType };
      }
    }

    if (settings.display.horrorIntensity === "reduced" && (resolvedType === "flicker" || resolvedType === "distortion")) {
      resolvedType = "fade_dim";
    }

    const className = EFFECT_CLASSES[resolvedType];
    if (!className) {
      return { played: false, reason: "unknown_effect", effectType };
    }

    this._lastVisualEffect = resolvedType;

    if (typeof document !== "undefined") {
      const target = document.getElementById("app") || document.body;
      if (target) {
        target.classList.remove(className);
        void target.offsetWidth;
        target.classList.add(className);

        if (this._fxTimers.has(className)) {
          window.clearTimeout(this._fxTimers.get(className));
        }

        const duration = EFFECT_DURATIONS_MS[resolvedType] || 650;
        const timerId = window.setTimeout(() => {
          target.classList.remove(className);
          this._fxTimers.delete(className);
        }, duration);
        this._fxTimers.set(className, timerId);
      }
    }

    return { played: true, effectType: resolvedType };
  }

  getEffectiveVolume(channel = "sfx") {
    const audio = this._settingsManager.getSettings().audio;
    if (audio.muted) return 0;

    const master = Number(audio.masterVolume ?? 0.8);
    const channelVol = channel === "music"
      ? Number(audio.musicVolume ?? 0.6)
      : channel === "ambient"
        ? Number(audio.ambientVolume ?? 0.7)
        : Number(audio.sfxVolume ?? 0.8);

    return Math.round(Math.min(1, Math.max(0, master * channelVol)) * 100) / 100;
  }

  setAmbientProfile(locationId) {
    const profiles = {
      dormitory: "ceiling_fan_night",
      corridor: "fluorescent_corridor",
      bathroom: "water_drip_echo",
      warden_office: "quiet_office",
      old_storeroom: "dusty_silence",
      rooftop: "night_wind",
      locked_room: "eerie_stillness"
    };
    this._activeAmbientProfile = profiles[locationId] || "night_ambience";
    return this._activeAmbientProfile;
  }

  /**
   * Memainkan kesan bunyi seram prosedural ringan (Web Audio API — 100% bebas hak cipta)
   * hanya selepas interaksi pengguna dan mematuhi volume, mute dan had pertindihan.
   * @param {string} cueName
   */
  playAudioCue(cueName) {
    if (!cueName) {
      return { played: false, reason: "no_cue" };
    }

    if (!this._audioUnlocked) {
      return { played: false, reason: "awaiting_user_interaction", cueName };
    }

    const volume = this.getEffectiveVolume("sfx");
    if (volume <= 0) {
      return { played: false, reason: "muted_or_zero_volume", cueName };
    }

    const maxConcurrent = this._config.horror?.maxConcurrentSfx ?? 3;
    if (this._activeSfxCount >= maxConcurrent) {
      return { played: false, reason: "concurrency_limit", cueName };
    }

    this._lastAudioCue = cueName;
    this._activeSfxCount += 1;

    const intensity = this._settingsManager.getSettings().display.horrorIntensity;
    const gainScale = intensity === "reduced" ? volume * 0.14 : volume * 0.22;

    this._synthesizeProceduralCue(cueName, gainScale);

    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        this._activeSfxCount = Math.max(0, this._activeSfxCount - 1);
      }, 450);
    } else {
      this._activeSfxCount = Math.max(0, this._activeSfxCount - 1);
    }

    return { played: true, cueName, volume };
  }

  /**
   * Pengendali selamat untuk aset audio luaran (Phase 09) — gagal secara teratur jika fail belum wujud.
   * @param {string} assetPath
   * @param {"ambient"|"sfx"|"music"} [channel]
   */
  async playAudioAssetSafely(assetPath, channel = "sfx") {
    if (!this._audioUnlocked) {
      return { played: false, reason: "awaiting_user_interaction" };
    }
    const volume = this.getEffectiveVolume(channel);
    if (volume <= 0) {
      return { played: false, reason: "muted_or_zero_volume" };
    }
    if (typeof Audio === "undefined") {
      return { played: false, reason: "audio_api_unavailable" };
    }

    try {
      const check = await fetch(assetPath, { method: "HEAD" });
      if (!check.ok) {
        return { played: false, reason: "missing_asset", assetPath };
      }
      const el = new Audio(assetPath);
      el.volume = volume;
      await el.play();
      return { played: true, assetPath };
    } catch {
      return { played: false, reason: "missing_or_blocked_asset", assetPath };
    }
  }

  _synthesizeProceduralCue(cueName, peakGain) {
    if (!this._audioContext || this._audioContext.state !== "running") {
      return;
    }

    try {
      const ctx = this._audioContext;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const presets = {
        fluorescent_hum: { type: "sawtooth", freq: 110, endFreq: 98, dur: 0.28 },
        knocking: { type: "triangle", freq: 92, endFreq: 48, dur: 0.22 },
        footsteps: { type: "sine", freq: 78, endFreq: 52, dur: 0.2 },
        object_shift: { type: "triangle", freq: 145, endFreq: 86, dur: 0.26 },
        whisper: { type: "sine", freq: 340, endFreq: 210, dur: 0.4 },
        stinger: { type: "sine", freq: 185, endFreq: 110, dur: 0.45 }
      };

      const p = presets[cueName] || presets.stinger;
      osc.type = p.type;
      osc.frequency.setValueAtTime(p.freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, p.endFreq), now + p.dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.005, peakGain), now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + p.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.dur + 0.02);
    } catch {
      // Elak ralat audio mengganggu gameplay
    }
  }
}
