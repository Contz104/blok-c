/**
 * BLOK C — Konfigurasi Global Permainan (Phase 01 / Milestone 03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Sumber kebenaran tunggal untuk identiti projek, bahasa, paparan, audio,
 * had gameplay, versi simpanan, dan persekitaran pembangunan.
 */

function deepFreeze(target) {
  if (target === null || typeof target !== "object") {
    return target;
  }

  Object.freeze(target);

  for (const key of Object.keys(target)) {
    const value = target[key];
    if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }

  return target;
}

export const GAME_CONFIG = deepFreeze({
  identity: {
    name: "BLOK C",
    developer: "Starless Studio",
    creator: "Contz",
    version: "1.0.4",
    tagline: "Some doors should remain closed.",
    projectStatus: "Release v1.0.4",
    repositoryUrl: "https://github.com/Contz104/blok-c",
    liveUrl: "https://contz104.github.io/blok-c/"
  },

  language: {
    primary: "ms-MY",
    label: "Bahasa Melayu",
    supported: ["ms-MY"],
    standard: "Bahasa Melayu Malaysia (DBP/PRPM)"
  },

  platform: {
    target: "Desktop and Mobile Web",
    layoutStyle: "portrait-text-adventure",
    maxReadingWidthPx: 540
  },

  display: {
    screenEffects: true,
    screenShake: true,
    horrorIntensity: "normal",
    textSpeed: "normal",
    respectReducedMotion: true
  },

  displayOptions: {
    textSpeeds: ["slow", "normal", "fast"],
    textSpeedMs: {
      slow: 36,
      normal: 20,
      fast: 8
    },
    horrorIntensities: ["reduced", "normal"]
  },

  audio: {
    masterVolume: 0.8,
    musicVolume: 0.6,
    sfxVolume: 0.8,
    ambientVolume: 0.7,
    muted: false,
    requireUserInteraction: true
  },

  gameplay: {
    defaultProtagonistName: "",
    protagonistAge: 18,
    initialChapterId: "chapter_01",
    initialLocationId: "dormitory",
    limits: {
      condition: { min: 0, max: 100, initial: 100 },
      fear: { min: 0, max: 100, initial: 0 },
      focus: { min: 0, max: 100, initial: 100 },
      explorationProgress: { min: 0, max: 100, initial: 0 },
      friendTrust: { min: 0, max: 100, initial: 50 },
      friendSafety: { min: 0, max: 100, initial: 100 }
    }
  },

  horror: {
    fearThresholds: [
      { id: "calm", label: "Tenang", min: 0, max: 24 },
      { id: "uneasy", label: "Gelisah", min: 25, max: 49 },
      { id: "frightened", label: "Gementar", min: 50, max: 74 },
      { id: "terrified", label: "Cemas", min: 75, max: 100 }
    ],
    reducedIntensityFearMultiplier: 0.75,
    maxConcurrentSfx: 3
  },

  save: {
    method: "LocalStorage",
    saveVersion: 1,
    storageKeyPrefix: "blok_c_",
    autosaveKey: "blok_c_autosave",
    settingsKey: "blok_c_settings",
    endingCollectionKey: "blok_c_endings",
    manualSlotPrefix: "blok_c_slot_",
    maxManualSlots: 3
  },

  environment: {
    mode: "production",
    currentPhase: 10,
    targetVersion: "1.0.0",
    debugLogging: false,
    exposeDebugInterface: false,
    dataPaths: {
      locations: "./js/data/locations.json",
      chapters: "./js/data/chapters.json",
      characters: "./js/data/characters.json",
      dialogues: "./js/data/dialogues.json",
      items: "./js/data/items.json",
      clues: "./js/data/clues.json",
      events: "./js/data/events.json",
      randomEncounters: "./js/data/random-encounters.json",
      endings: "./js/data/endings.json"
    }
  }
});

/**
 * Mengesahkan struktur asas konfigurasi sebelum enjin dimulakan.
 * @param {object} config
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateConfig(config = GAME_CONFIG) {
  const errors = [];

  if (!config || typeof config !== "object") {
    return { valid: false, errors: ["Objek konfigurasi tidak sah."] };
  }

  const requiredSections = [
    "identity",
    "language",
    "platform",
    "display",
    "audio",
    "gameplay",
    "save",
    "environment"
  ];

  for (const section of requiredSections) {
    if (!config[section] || typeof config[section] !== "object") {
      errors.push(`Bahagian konfigurasi '${section}' tiada atau tidak sah.`);
    }
  }

  if (config.identity?.name !== "BLOK C") {
    errors.push("Nama rasmi permainan dalam konfigurasi mestilah 'BLOK C'.");
  }

  if (!config.identity?.version || typeof config.identity.version !== "string") {
    errors.push("Versi permainan dalam konfigurasi tidak sah.");
  }

  if (config.save?.method !== "LocalStorage") {
    errors.push("Kaedah simpanan v1.0.0 mestilah menggunakan 'LocalStorage'.");
  }

  if (!Number.isInteger(config.save?.saveVersion) || config.save.saveVersion < 1) {
    errors.push("Nombor saveVersion mestilah integer positif.");
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Mengembalikan salinan tetapan lalai yang boleh diubah suai oleh pemain.
 */
export function getDefaultSettings(config = GAME_CONFIG) {
  return {
    language: config.language.primary,
    display: { ...config.display },
    audio: { ...config.audio }
  };
}
