/**
 * BLOK C — Sistem Suasana Seram Visual, Audio 5 Kategori & Jumpscare Terkawal (Phase 06 & Phase 09)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengawal:
 * - Kesan visual seram terkawal (flicker, vignette pulse, distortion, shake, fade dim, jumpscare).
 * - Audio 5 kategori (Muzik Latar terhad, Suasana Persekitaran mengikut lokasi, SFX Interaksi,
 *   SFX Paranormal & Jumpscare) berasaskan Web Audio API prosedural bebas hak cipta,
 *   serta sokongan automatik aset audio luaran pilihan (cth: assets/audio/sfx/jumpscare.mp3).
 * - Pematuhan penuh dasar autoplay pelayar, kawalan Master/Music/SFX/Mute,
 *   Tahap Seram (Reduced/Normal), dan prefers-reduced-motion.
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

const AMBIENT_PRESETS = Object.freeze({
  ceiling_fan_night: { freq: 58, lfoRate: 1.6, lfoDepth: 0.008, baseGain: 0.032 },
  fluorescent_corridor: { freq: 112, lfoRate: 0.45, lfoDepth: 0.005, baseGain: 0.024 },
  water_drip_echo: { freq: 82, lfoRate: 0.8, lfoDepth: 0.007, baseGain: 0.026 },
  quiet_office: { freq: 68, lfoRate: 0.25, lfoDepth: 0.004, baseGain: 0.02 },
  dusty_silence: { freq: 52, lfoRate: 0.3, lfoDepth: 0.005, baseGain: 0.025 },
  night_wind: { freq: 94, lfoRate: 0.22, lfoDepth: 0.012, baseGain: 0.036 },
  eerie_stillness: { freq: 46, lfoRate: 0.18, lfoDepth: 0.006, baseGain: 0.034 },
  night_ambience: { freq: 62, lfoRate: 0.35, lfoDepth: 0.006, baseGain: 0.024 }
});

const MUSIC_PRESETS = Object.freeze({
  menu: { freqs: [73.42, 110.0, 130.81], baseGain: 0.026 },      // D2-A2-C3 (gelap & tenang)
  climax: { freqs: [65.41, 98.0, 123.47], baseGain: 0.03 },      // C2-G2-B2 (tegang)
  ending: { freqs: [82.41, 123.47, 146.83], baseGain: 0.024 }    // E2-B2-D3 (sayu)
});

const MUSIC_TRACK_PATHS = Object.freeze({
  menu: "./assets/audio/music/main_menu.wav",
  climax: "./assets/audio/music/climax_rooftop.wav",
  ending: "./assets/audio/music/ending_melancholy.wav"
});

const AMBIENT_ASSET_PATHS = Object.freeze({
  ceiling_fan_night: "./assets/audio/ambient/fluorescent_hum.mp3",
  fluorescent_corridor: "./assets/audio/ambient/fluorescent_hum.mp3",
  water_drip_echo: "./assets/audio/ambient/bathroom_drip.mp3",
  quiet_office: "./assets/audio/ambient/night_rain.mp3",
  dusty_silence: "./assets/audio/ambient/corridor_dread.mp3",
  night_wind: "./assets/audio/ambient/rooftop_wind.mp3",
  eerie_stillness: "./assets/audio/ambient/corridor_dread.mp3",
  night_ambience: "./assets/audio/ambient/night_rain.mp3"
});

const SFX_ASSET_PATHS = Object.freeze({
  jumpscare: "./assets/audio/sfx/jumpscare.mp3",
  ghost_laugh_malay: "./assets/audio/sfx/ghost_laugh_malay.mp3",
  distant_voice: "./assets/audio/sfx/ghost_laugh_malay.mp3",
  knocking: "./assets/audio/sfx/knocking.mp3",
  whisper: "./assets/audio/sfx/whisper.mp3",
  footsteps: "./assets/audio/sfx/footsteps.mp3",
  stinger: "./assets/audio/sfx/stinger.mp3",
  door_creak: "./assets/audio/sfx/door_creak.mp3",
  door_open: "./assets/audio/sfx/door_creak.mp3",
  paper_rustle: "./assets/audio/sfx/paper_rustle.mp3",
  key_jingle: "./assets/audio/sfx/key_jingle.mp3",
  item_pickup: "./assets/audio/sfx/key_jingle.mp3",
  unlock_latch: "./assets/audio/sfx/unlock_latch.mp3",
  flashlight_click: "./assets/audio/sfx/flashlight_click.mp3",
  cassette_play: "./assets/audio/sfx/cassette_play.mp3"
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
    this._activeMusicContext = "none";
    this._isClimaxChapter = false;
    this._fxTimers = new Map();
    this._lastVisualEffect = null;
    this._lastAudioCue = null;
    this._lastJumpscareAt = 0;
    this._gestureBound = false;

    // Nod Web Audio berterusan & elemen Audio HTML5 untuk trek muzik, suasana & SFX sebenar
    this._ambientNodes = null;
    this._ambientAudioEl = null;
    this._ambientTrackPath = null;
    this._musicNodes = null;
    this._musicAudioEl = null;
    this._musicAudioContextKey = null;
    this._activeSfxElements = new Set();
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
    this._eventBus.on(EVENTS.SETTINGS_CHANGED, () => {
      this.syncAtmosphere();
      this._updateContinuousAudioVolumes();
    });

    this._eventBus.on(EVENTS.FEAR_LEVEL_CHANGED, () => this.syncAtmosphere());

    this._eventBus.on(EVENTS.LOCATION_ENTERED, ({ locationId } = {}) => {
      this.setAmbientProfile(locationId);
      this.syncAtmosphere(locationId);
      this.playAudioCue("door_open");
    });

    this._eventBus.on(EVENTS.LOCATION_UNLOCKED, () => {
      this.playAudioCue("unlock_latch");
    });

    this._eventBus.on(EVENTS.ITEM_ACQUIRED, () => {
      this.playAudioCue("item_pickup");
    });

    this._eventBus.on(EVENTS.ITEM_USED, ({ itemId } = {}) => {
      if (itemId === "flashlight") {
        this.playAudioCue("flashlight_click");
      } else if (itemId === "cassette_recording") {
        this.playAudioCue("cassette_play");
      } else if (itemId === "old_key") {
        this.playAudioCue("key_jingle");
      } else if (itemId === "notebook" || itemId === "old_photograph" || itemId === "student_id") {
        this.playAudioCue("paper_rustle");
      }
    });

    this._eventBus.on(EVENTS.EVIDENCE_DISCOVERED, () => {
      this.playAudioCue("paper_rustle");
    });

    this._eventBus.on(EVENTS.CHOICE_SELECTED, () => {
      this.playAudioCue("ui_click");
    });

    this._eventBus.on(EVENTS.NEW_GAME_STARTED, () => {
      this._lastJumpscareAt = 0;
      this._isClimaxChapter = false;
      this.setMusicContext("none");
    });

    this._eventBus.on(EVENTS.SAVE_LOADED, ({ chapterId } = {}) => {
      this._lastJumpscareAt = 0;
      this._isClimaxChapter = chapterId === "chapter_07";
      this.setMusicContext(this._isClimaxChapter ? "climax" : "none");
    });

    this._eventBus.on(EVENTS.CHAPTER_CHANGED, ({ currentChapter } = {}) => {
      this._isClimaxChapter = currentChapter === "chapter_07";
      if (this._isClimaxChapter) {
        this.setMusicContext("climax");
      } else {
        this.setMusicContext("none");
      }
    });

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to } = {}) => {
      if (to === "welcome-screen") {
        this.setMusicContext("none");
        this._stopAmbientLoop();
      } else if (to === "main-menu") {
        this.setMusicContext("menu");
        this._stopAmbientLoop();
      } else if (to === "ending-screen") {
        this.setMusicContext("ending");
        this._stopAmbientLoop();
      } else if (to === "gameplay") {
        const loc = this._locationFoundation.getCurrentLocation();
        if (loc) this.setAmbientProfile(loc.id);
        this.setMusicContext(this._isClimaxChapter ? "climax" : "none");
      }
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
      this._syncAmbientLoop();
      this._syncMusicLoop();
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
      locationVisualRef: loc?.visualRef || null,
      fearLevel: fear.levelId,
      horrorIntensity: settings.display.horrorIntensity,
      screenEffects: settings.display.screenEffects,
      screenShake: settings.display.screenShake,
      audioUnlocked: this._audioUnlocked,
      audioMuted: settings.audio.muted,
      effectiveSfxVolume: this.getEffectiveVolume("sfx"),
      effectiveMusicVolume: this.getEffectiveVolume("music"),
      effectiveAmbientVolume: this.getEffectiveVolume("ambient"),
      activeAmbientProfile: this._activeAmbientProfile,
      activeMusicContext: this._activeMusicContext,
      activeMusicTrack: MUSIC_TRACK_PATHS[this._activeMusicContext] || null,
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

  /**
   * Mencetuskan kemunculan mengejut (jumpscare) yang terkawal, dengan perlindungan
   * cooldown, Horror Intensity (Reduced -> bayang tenang), dan bunyi jumpscare.
   * @param {{ imageRef?: string, caption?: string, durationMs?: number, audioCue?: string }} [options]
   */
  triggerJumpscare(options = {}) {
    const now = Date.now();
    if (now - this._lastJumpscareAt < 3500) {
      return { triggered: false, reason: "cooldown" };
    }
    this._lastJumpscareAt = now;

    const settings = this._settingsManager.getSettings();
    const reducedMotion = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const isReduced = reducedMotion
      || !settings.display.screenEffects
      || settings.display.horrorIntensity === "reduced";

    const payload = {
      imageRef: options.imageRef || "./assets/images/characters/entity_jumpscare.jpg",
      caption: options.caption || "JANGAN PANDANG BELAKANG.",
      durationMs: isReduced ? 550 : Math.min(950, Math.max(450, Number(options.durationMs) || 720)),
      reducedMode: isReduced
    };

    if (!isReduced) {
      this.triggerVisualEffect("shake");
      this.triggerVisualEffect("distortion");
    } else {
      this.triggerVisualEffect("fade_dim");
    }

    this.playAudioCue(options.audioCue || "jumpscare");
    this._eventBus.emit(EVENTS.JUMPSCARE_TRIGGERED, payload);
    return { triggered: true, ...payload };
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
    const nextProfile = profiles[locationId] || "night_ambience";
    if (this._activeAmbientProfile === nextProfile) {
      return this._activeAmbientProfile;
    }
    this._activeAmbientProfile = nextProfile;
    this._syncAmbientLoop();
    return this._activeAmbientProfile;
  }

  setMusicContext(contextName = "none") {
    const allowed = ["none", "menu", "climax", "ending"];
    const normalized = allowed.includes(contextName) ? contextName : "none";
    if (this._activeMusicContext === normalized) {
      return this._activeMusicContext;
    }
    this._activeMusicContext = normalized;
    this._syncMusicLoop();
    return this._activeMusicContext;
  }

  _syncAmbientLoop() {
    if (!this._audioUnlocked || !this._activeAmbientProfile) {
      this._stopAmbientLoop();
      return;
    }

    const vol = this.getEffectiveVolume("ambient");
    if (vol <= 0) {
      this._stopAmbientLoop();
      return;
    }

    const trackPath = AMBIENT_ASSET_PATHS[this._activeAmbientProfile] || null;
    // Elak memulakan semula fail suasana yang sama jika sudah aktif
    if (this._ambientAudioEl && this._ambientTrackPath === trackPath) {
      this._ambientAudioEl.volume = Math.min(1, Math.max(0, vol * 0.42));
      if (this._ambientAudioEl.paused) {
        this._ambientAudioEl.play().catch(() => {});
      }
      return;
    }

    this._stopAmbientLoop();

    if (trackPath && typeof Audio !== "undefined") {
      try {
        const audioEl = new Audio(trackPath);
        audioEl.loop = true;
        audioEl.preload = "metadata";
        audioEl.volume = Math.min(1, Math.max(0, vol * 0.42));
        this._ambientAudioEl = audioEl;
        this._ambientTrackPath = trackPath;

        const playPromise = audioEl.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            if (this._ambientAudioEl === audioEl) {
              this._ambientAudioEl = null;
              this._ambientTrackPath = null;
              this._startProceduralAmbientFallback(vol);
            }
          });
        }
        return;
      } catch {
        this._ambientAudioEl = null;
        this._ambientTrackPath = null;
      }
    }

    this._startProceduralAmbientFallback(vol);
  }

  _startProceduralAmbientFallback(vol) {
    if (!this._audioContext || this._audioContext.state !== "running") return;
    const preset = AMBIENT_PRESETS[this._activeAmbientProfile] || AMBIENT_PRESETS.night_ambience;
    try {
      const ctx = this._audioContext;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const masterGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(preset.freq, ctx.currentTime);
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(preset.lfoRate, ctx.currentTime);
      lfoGain.gain.setValueAtTime(preset.lfoDepth * vol, ctx.currentTime);
      masterGain.gain.setValueAtTime(preset.baseGain * vol, ctx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(masterGain.gain);
      osc.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc.start();
      lfo.start();
      this._ambientNodes = { osc, lfo, masterGain, preset };
    } catch {
      this._ambientNodes = null;
    }
  }

  _stopAmbientLoop() {
    if (this._ambientAudioEl) {
      try {
        this._ambientAudioEl.pause();
        this._ambientAudioEl.currentTime = 0;
        this._ambientAudioEl.removeAttribute("src");
        this._ambientAudioEl.load();
      } catch {
        // Abaikan jika elemen audio sudah dilepaskan
      }
      this._ambientAudioEl = null;
      this._ambientTrackPath = null;
    }

    if (!this._ambientNodes) return;
    try {
      this._ambientNodes.osc.stop();
      this._ambientNodes.lfo.stop();
      this._ambientNodes.osc.disconnect();
      this._ambientNodes.masterGain.disconnect();
    } catch {
      // Abaikan jika nod sudah berhenti
    }
    this._ambientNodes = null;
  }

  _syncMusicLoop() {
    if (!this._audioUnlocked || this._activeMusicContext === "none") {
      this._stopMusicLoop();
      return;
    }

    const vol = this.getEffectiveVolume("music");
    if (vol <= 0) {
      this._stopMusicLoop();
      return;
    }

    const trackPath = MUSIC_TRACK_PATHS[this._activeMusicContext] || null;

    // Elak memulakan semula trek muzik yang sama sedang dimainkan
    if (this._musicAudioEl && this._musicAudioContextKey === this._activeMusicContext) {
      this._musicAudioEl.volume = Math.min(1, Math.max(0, vol * 0.65));
      if (this._musicAudioEl.paused) {
        this._musicAudioEl.play().catch(() => {});
      }
      return;
    }

    this._stopMusicLoop();

    // Utamakan trek muzik asli BLOK C (.wav) dalam assets/audio/music/
    if (trackPath && typeof Audio !== "undefined") {
      try {
        const audioEl = new Audio(trackPath);
        audioEl.loop = true;
        audioEl.preload = "metadata";
        audioEl.volume = Math.min(1, Math.max(0, vol * 0.65));
        this._musicAudioEl = audioEl;
        this._musicAudioContextKey = this._activeMusicContext;

        const playPromise = audioEl.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            // Fallback senyap kepada pad Web Audio jika mainan fail gagal/disekat
            if (this._musicAudioEl === audioEl) {
              this._musicAudioEl = null;
              this._musicAudioContextKey = null;
              this._startProceduralMusicFallback(vol);
            }
          });
        }
        return;
      } catch {
        this._musicAudioEl = null;
        this._musicAudioContextKey = null;
      }
    }

    this._startProceduralMusicFallback(vol);
  }

  _startProceduralMusicFallback(vol) {
    if (!this._audioContext || this._audioContext.state !== "running") return;
    const preset = MUSIC_PRESETS[this._activeMusicContext];
    if (!preset) return;

    try {
      const ctx = this._audioContext;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(preset.baseGain * vol, ctx.currentTime);
      gain.connect(ctx.destination);

      const oscs = preset.freqs.map((freq) => {
        const o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, ctx.currentTime);
        o.connect(gain);
        o.start();
        return o;
      });
      this._musicNodes = { oscs, gain, preset };
    } catch {
      this._musicNodes = null;
    }
  }

  _stopMusicLoop() {
    if (this._musicAudioEl) {
      try {
        this._musicAudioEl.pause();
        this._musicAudioEl.currentTime = 0;
        this._musicAudioEl.removeAttribute("src");
        this._musicAudioEl.load();
      } catch {
        // Abaikan jika elemen audio sudah dilepaskan
      }
      this._musicAudioEl = null;
      this._musicAudioContextKey = null;
    }

    if (!this._musicNodes) return;
    try {
      for (const o of this._musicNodes.oscs) {
        o.stop();
        o.disconnect();
      }
      this._musicNodes.gain.disconnect();
    } catch {
      // Abaikan jika nod sudah berhenti
    }
    this._musicNodes = null;
  }

  _updateContinuousAudioVolumes() {
    const musVol = this.getEffectiveVolume("music");
    if (musVol <= 0) {
      this._stopMusicLoop();
    } else if (this._musicAudioEl) {
      this._musicAudioEl.volume = Math.min(1, Math.max(0, musVol * 0.65));
      if (this._musicAudioEl.paused && this._audioUnlocked) {
        this._musicAudioEl.play().catch(() => {});
      }
    } else if (this._musicNodes && this._audioContext && this._audioContext.state === "running") {
      this._musicNodes.gain.setTargetAtTime(
        this._musicNodes.preset.baseGain * musVol,
        this._audioContext.currentTime,
        0.12
      );
    } else if (this._activeMusicContext !== "none" && this._audioUnlocked) {
      this._syncMusicLoop();
    }

    const ambVol = this.getEffectiveVolume("ambient");
    if (ambVol <= 0) {
      this._stopAmbientLoop();
    } else if (this._ambientAudioEl) {
      this._ambientAudioEl.volume = Math.min(1, Math.max(0, ambVol * 0.42));
      if (this._ambientAudioEl.paused && this._audioUnlocked) {
        this._ambientAudioEl.play().catch(() => {});
      }
    } else if (this._ambientNodes && this._audioContext && this._audioContext.state === "running") {
      this._ambientNodes.masterGain.gain.setTargetAtTime(
        this._ambientNodes.preset.baseGain * ambVol,
        this._audioContext.currentTime,
        0.12
      );
    } else if (this._activeAmbientProfile && this._audioUnlocked) {
      this._syncAmbientLoop();
    }

    const sfxVol = this.getEffectiveVolume("sfx");
    if (sfxVol <= 0) {
      for (const el of this._activeSfxElements) {
        try {
          el.pause();
          el.removeAttribute("src");
          el.load();
        } catch { /* ignore */ }
      }
      this._activeSfxElements.clear();
      this._activeSfxCount = 0;
    }
  }

  /**
   * Memainkan kesan bunyi sebenar (.mp3) jika wujud atau sintesis prosedural Web Audio API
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
    const sfxPath = SFX_ASSET_PATHS[cueName] || null;

    if (sfxPath && typeof Audio !== "undefined") {
      try {
        const el = new Audio(sfxPath);
        const levelScale = intensity === "reduced" ? 0.55 : 0.88;
        el.volume = Math.min(1, Math.max(0, volume * levelScale));
        this._activeSfxElements.add(el);

        let released = false;
        let timeoutId = null;
        const release = () => {
          if (released) return;
          released = true;
          if (timeoutId !== null && typeof window !== "undefined") {
            window.clearTimeout(timeoutId);
            timeoutId = null;
          }
          this._activeSfxElements.delete(el);
          this._activeSfxCount = Math.max(0, this._activeSfxCount - 1);
        };
        el.addEventListener("ended", release, { once: true });
        el.addEventListener("error", () => {
          if (released) return;
          release();
          this._synthesizeProceduralCue(cueName, intensity === "reduced" ? volume * 0.14 : volume * 0.24);
        }, { once: true });

        // Hadkan klip terlalu panjang (contoh: suara hantu/ketukan) supaya tidak bertindih melampau
        const maxDurationMs = cueName === "ghost_laugh_malay" || cueName === "distant_voice"
          ? 12000
          : cueName === "knocking" || cueName === "footsteps"
            ? 4200
            : 6000;

        if (typeof window !== "undefined") {
          timeoutId = window.setTimeout(() => {
            if (!released) {
              try { el.pause(); } catch { /* ignore */ }
              release();
            }
          }, maxDurationMs);
        }

        const p = el.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (released) return;
            release();
            this._synthesizeProceduralCue(cueName, intensity === "reduced" ? volume * 0.14 : volume * 0.24);
          });
        }

        return { played: true, cueName, volume, source: sfxPath };
      } catch {
        this._activeSfxCount = Math.max(0, this._activeSfxCount - 1);
      }
    }

    const gainScale = intensity === "reduced" ? volume * 0.14 : volume * 0.24;
    this._synthesizeProceduralCue(cueName, gainScale);

    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        this._activeSfxCount = Math.max(0, this._activeSfxCount - 1);
      }, 450);
    } else {
      this._activeSfxCount = Math.max(0, this._activeSfxCount - 1);
    }

    return { played: true, cueName, volume, source: "procedural" };
  }

  /**
   * Pengendali selamat untuk aset audio luaran pilihan (contoh: assets/audio/sfx/jumpscare.mp3).
   * Gagal secara teratur dan tanpa ralat jika fail belum wujud.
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

      if (cueName === "jumpscare") {
        // Lapisan bunyi jumpscare dramatik (sub-bass + disonansi tajam terkawal)
        const freqs = [55, 293.66, 311.13, 587.33];
        freqs.forEach((f, idx) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = idx === 0 ? "sawtooth" : "square";
          o.frequency.setValueAtTime(f, now);
          o.frequency.exponentialRampToValueAtTime(Math.max(30, f * 0.62), now + 0.55);
          const layerGain = Math.min(0.32, peakGain * (idx === 0 ? 1.2 : 0.48));
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(Math.max(0.01, layerGain), now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0008, now + 0.58);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(now);
          o.stop(now + 0.6);
        });
        return;
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const presets = {
        ui_click: { type: "sine", freq: 420, endFreq: 280, dur: 0.06, scale: 0.4 },
        door_open: { type: "triangle", freq: 115, endFreq: 72, dur: 0.24, scale: 0.7 },
        door_close: { type: "triangle", freq: 95, endFreq: 42, dur: 0.18, scale: 0.8 },
        door_creak: { type: "sawtooth", freq: 240, endFreq: 155, dur: 0.34, scale: 0.55 },
        item_pickup: { type: "sine", freq: 520, endFreq: 680, dur: 0.14, scale: 0.5 },
        paper_rustle: { type: "triangle", freq: 310, endFreq: 190, dur: 0.16, scale: 0.45 },
        key_jingle: { type: "sine", freq: 880, endFreq: 640, dur: 0.15, scale: 0.45 },
        unlock_latch: { type: "square", freq: 190, endFreq: 120, dur: 0.18, scale: 0.6 },
        fluorescent_hum: { type: "sawtooth", freq: 110, endFreq: 98, dur: 0.28, scale: 0.7 },
        knocking: { type: "triangle", freq: 92, endFreq: 48, dur: 0.22, scale: 0.9 },
        footsteps: { type: "sine", freq: 78, endFreq: 52, dur: 0.2, scale: 0.8 },
        object_shift: { type: "triangle", freq: 145, endFreq: 86, dur: 0.26, scale: 0.75 },
        whisper: { type: "sine", freq: 340, endFreq: 210, dur: 0.4, scale: 0.6 },
        distant_voice: { type: "sine", freq: 260, endFreq: 175, dur: 0.48, scale: 0.65 },
        wind_gust: { type: "triangle", freq: 140, endFreq: 88, dur: 0.52, scale: 0.6 },
        stinger: { type: "sine", freq: 185, endFreq: 110, dur: 0.45, scale: 0.95 }
      };

      const p = presets[cueName] || presets.stinger;
      osc.type = p.type;
      osc.frequency.setValueAtTime(p.freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, p.endFreq), now + p.dur);

      const finalPeak = Math.max(0.004, peakGain * (p.scale ?? 1));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(finalPeak, now + 0.03);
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
