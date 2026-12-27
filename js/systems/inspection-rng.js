/**
 * BLOK C — Sistem Kejadian Rawak (RNG) Semasa Periksa & Siasat Bilik
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Menjana kejadian rawak seram, suasana, petunjuk halus, dan salah sangka lucu
 * asrama Malaysia apabila pemain memeriksa atau menyiasat objek di dalam bilik.
 * Tidak pernah menghalang penemuan item/bukti sebenar cerita dan tidak pernah
 * menyebabkan Game Over rawak.
 */

const RNG_POOL = Object.freeze([
  // 1. SALAH SANGKA / KELAKAR ASRAMA (Fun Malaysian hostel false alarms!)
  {
    id: "rng_fun_cockroach",
    tier: "funny",
    badgeLabel: "Salah Sangka",
    weight: 10,
    actions: ["inspect", "investigate", "open"],
    text: "Tiba-tiba ada benda hitam melompat keluar dari celah kayu—jantung kau hampir terhenti... rupanya cuma lipas terbang sebesar ibu jari. Kau tarik nafas lega.",
    fearDelta: -4,
    focusDelta: 3,
    visualEffect: "fade_dim",
    audioCue: "paper_rustle"
  },
  {
    id: "rng_fun_gecko",
    tier: "funny",
    badgeLabel: "Salah Sangka",
    weight: 10,
    actions: ["inspect", "investigate"],
    text: "Bunyi 'klak!' kuat betul-betul di belakang leher kau! Bila kau toleh dengan panik, rupa-rupanya cuma cicak jatuh dari siling terus menyorok di celah lantai.",
    fearDelta: -3,
    focusDelta: 4,
    visualEffect: null,
    audioCue: "knocking"
  },
  {
    id: "rng_fun_noodles",
    tier: "funny",
    badgeLabel: "Kelakar Asrama",
    weight: 8,
    actions: ["inspect", "open", "investigate"],
    text: "Kau terasa sesuatu yang keras dan lembap di celah barang lama... rupanya bungkusan mi segera tahun lepas yang dah kembung bersama stokin entah milik siapa.",
    fearDelta: -5,
    focusDelta: 3,
    visualEffect: null,
    audioCue: "paper_rustle"
  },
  {
    id: "rng_fun_medicated_oil",
    tier: "funny",
    badgeLabel: "Salah Sangka",
    weight: 8,
    actions: ["inspect", "investigate", "open"],
    text: "Bau kuat yang pelik menusuk hidung—kau dah bersedia nak undur, tapi bila hidu betul-betul... cuma bau minyak angin cap kapak yang tumpah di tepi sudut.",
    fearDelta: -4,
    focusDelta: 2,
    visualEffect: null,
    audioCue: null
  },
  {
    id: "rng_fun_plastic_wind",
    tier: "funny",
    badgeLabel: "Salah Sangka",
    weight: 8,
    actions: ["inspect", "investigate"],
    text: "Bunyi desir halus seolah-olah ada benda merangkak dekat kaki kau! Bila disuluh, rupanya cuma beg plastik kedai runcit yang ditiup angin dari tingkap nako.",
    fearDelta: -3,
    focusDelta: 3,
    visualEffect: null,
    audioCue: "paper_rustle"
  },

  // 2. TENANG / NASIB BAIK
  {
    id: "rng_calm_steady",
    tier: "calm",
    badgeLabel: "Tenang",
    weight: 9,
    actions: ["inspect", "investigate", "open"],
    text: "Tiada gangguan pelik berlaku kali ini. Kau sempat memerhati sekeliling dengan lebih tenang dan fikiran terasa lebih tersusun.",
    fearDelta: -5,
    focusDelta: 6,
    visualEffect: null,
    audioCue: null
  },
  {
    id: "rng_calm_breeze",
    tier: "calm",
    badgeLabel: "Tenang",
    weight: 8,
    actions: ["inspect", "investigate"],
    text: "Angin malam bertiup perlahan melalui celah tingkap nako. Keadaan bilik kekal sunyi tanpa sebarang kelibat.",
    fearDelta: -4,
    focusDelta: 5,
    visualEffect: null,
    audioCue: null
  },

  // 3. GANGGUAN HALUS (Spooky Ambience)
  {
    id: "rng_spooky_flicker",
    tier: "spooky",
    badgeLabel: "Gangguan Halus",
    weight: 10,
    actions: ["inspect", "investigate", "open"],
    text: "Lampu pendarfluor di atas kepala berkelip tiga kali berturut-turut bersama dengungan tajam sebelum kembali malap.",
    fearDelta: 6,
    focusDelta: -2,
    visualEffect: "flicker",
    audioCue: "knocking"
  },
  {
    id: "rng_spooky_knock",
    tier: "spooky",
    badgeLabel: "Gangguan Halus",
    weight: 10,
    actions: ["inspect", "investigate", "open"],
    text: "Sebaik tangan kau menyentuh permukaan itu, bunyi ketukan perlahan 'tok... tok... tok...' kedengaran dari arah pintu yang tertutup rapat.",
    fearDelta: 8,
    focusDelta: -2,
    visualEffect: "fade_dim",
    audioCue: "knocking"
  },
  {
    id: "rng_spooky_footsteps",
    tier: "spooky",
    badgeLabel: "Gangguan Halus",
    weight: 9,
    actions: ["inspect", "investigate"],
    text: "Tapak kaki berat kedengaran melintas perlahan di luar pintu, tetapi apabila kau menjengah—ruang di luar kosong sepenuhnya.",
    fearDelta: 8,
    focusDelta: -3,
    visualEffect: "vignette_pulse",
    audioCue: "footsteps"
  },
  {
    id: "rng_spooky_door_creak",
    tier: "spooky",
    badgeLabel: "Gangguan Halus",
    weight: 8,
    actions: ["inspect", "investigate", "open"],
    text: "Engsel pintu di hujung ruang berkeriut sendiri perlahan-lahan seolah-olah ada seseorang baru melangkah masuk dan berdiri memerhati kau.",
    fearDelta: 7,
    focusDelta: -2,
    visualEffect: "fade_dim",
    audioCue: "door_creak"
  },

  // 4. PARANORMAL (Bisikan & Tawa Seram Melayu)
  {
    id: "rng_para_whisper_name",
    tier: "paranormal",
    badgeLabel: "Paranormal",
    weight: 8,
    actions: ["inspect", "investigate", "open"],
    text: "Udara di sekeliling kau tiba-tiba sejuk menggigit. Sayup-sayup kedengaran bisikan memanggil nama kau—\"{playerName}...\"—betul-betul di tepi telinga.",
    fearDelta: 11,
    focusDelta: -4,
    visualEffect: "distortion",
    audioCue: "whisper"
  },
  {
    id: "rng_para_malay_laugh",
    tier: "paranormal",
    badgeLabel: "Paranormal",
    weight: 7,
    actions: ["investigate", "open"],
    text: "Suara halus ketawa meleret dari sudut gelap bangunan... \"Kenapa tak tidur lagi...\"—bulu roma di tengkuk kau terus meremang!",
    fearDelta: 13,
    focusDelta: -5,
    visualEffect: "vignette_pulse",
    audioCue: "ghost_laugh_malay"
  },
  {
    id: "rng_para_cold_touch",
    tier: "paranormal",
    badgeLabel: "Paranormal",
    weight: 7,
    actions: ["inspect", "investigate"],
    text: "Kau terasa seperti ada hujung jari yang sangat dingin menyentuh bahu kiri kau, tetapi bila berpaling, hanya bayang kipas siling yang berputar.",
    fearDelta: 10,
    focusDelta: -3,
    visualEffect: "shake",
    audioCue: "stinger"
  },

  // 5. KEJUTAN SERAM RARE! (Rare Controlled Jumpscare)
  {
    id: "rng_rare_jumpscare_face",
    tier: "jumpscare",
    badgeLabel: "Kejutan Seram!",
    weight: 5,
    actions: ["investigate", "open"],
    text: "SEKELIP MATA—wajah pucat dengan mata gelap menjenguk tepat dari celah bayang di hadapan kau sebelum lesap ke dalam gelap!",
    fearDelta: 15,
    focusDelta: -5,
    visualEffect: "distortion",
    audioCue: "jumpscare",
    isJumpscare: true,
    jumpscareCaption: "KAU CARI AKU?"
  },
  {
    id: "rng_rare_jumpscare_uniform",
    tier: "jumpscare",
    badgeLabel: "Kejutan Seram!",
    weight: 3,
    actions: ["inspect", "investigate"],
    text: "Bayang pelajar berseragam sekolah lama melintas rapat di hadapan mata kau bersama bunyi deringan tajam sebelum lenyap begitu saja!",
    fearDelta: 14,
    focusDelta: -4,
    visualEffect: "shake",
    audioCue: "jumpscare",
    isJumpscare: true,
    jumpscareCaption: "JANGAN TUTUP PINTU ITU."
  },

  // 6. PETUNJUK SUASANA BONUS
  {
    id: "rng_clue_wet_footprints",
    tier: "clue",
    badgeLabel: "Pemerhatian Rawak",
    weight: 6,
    actions: ["inspect", "investigate"],
    text: "Di celah debu lantai, kau terperasan kesan tapak kaki basah menuju ke arah pintu—seolah-olah baru saja seseorang lalu di sini beberapa saat tadi.",
    fearDelta: 5,
    focusDelta: 5,
    visualEffect: "fade_dim",
    audioCue: "footsteps"
  },
  {
    id: "rng_clue_hs_scrap",
    tier: "clue",
    badgeLabel: "Pemerhatian Rawak",
    weight: 5,
    actions: ["inspect", "investigate", "open"],
    text: "Kau ternampak cebisan kecil kertas latihan lama berinisial 'H.S.' yang hampir hancur dimakan anai-anai—angin segera menerbangkannya sebelum sempat kau capai.",
    fearDelta: 4,
    focusDelta: 6,
    visualEffect: "flicker",
    audioCue: "paper_rustle"
  }
]);

const ELIGIBLE_ACTIONS = new Set(["inspect", "investigate", "open"]);

export class InspectionRngSystem {
  /**
   * @param {{ stateManager: import("../core/state-manager.js").StateManager, fearSystem?: import("./fear-system.js").FearSystem, playerStatus?: import("./player-status.js").PlayerStatusSystem, atmosphere?: import("./horror-atmosphere.js").HorrorAtmosphereSystem }} options
   */
  constructor({ stateManager, fearSystem = null, playerStatus = null, atmosphere = null }) {
    this._stateManager = stateManager;
    this._fearSystem = fearSystem;
    this._playerStatus = playerStatus;
    this._atmosphere = atmosphere;
    this._recentIds = [];
  }

  init() {
    return true;
  }

  bindServices({ fearSystem = null, playerStatus = null, atmosphere = null } = {}) {
    if (fearSystem) this._fearSystem = fearSystem;
    if (playerStatus) this._playerStatus = playerStatus;
    if (atmosphere) this._atmosphere = atmosphere;
  }

  /**
   * Melancarkan kejadian rawak (RNG) selepas tindakan Periksa / Siasat / Buka.
   * @param {{ actionType: string, locationId?: string, objectId?: string }} options
   */
  rollForInteraction({ actionType, locationId = "", objectId = "" } = {}) {
    if (!ELIGIBLE_ACTIONS.has(actionType)) {
      return null;
    }

    const candidates = RNG_POOL.filter((entry) => {
      if (!entry.actions.includes(actionType)) return false;
      if (this._recentIds.includes(entry.id)) return false;
      return true;
    });

    const pool = candidates.length > 0
      ? candidates
      : RNG_POOL.filter((entry) => entry.actions.includes(actionType));

    if (pool.length === 0) return null;

    // Sedikit tingkatkan peluang seram apabila tindakan ialah 'investigate' (Siasat)
    const weighted = pool.map((item) => {
      let w = item.weight || 5;
      if (actionType === "investigate" && (item.tier === "paranormal" || item.tier === "jumpscare")) {
        w = Math.round(w * 1.35);
      }
      if (actionType === "inspect" && (item.tier === "funny" || item.tier === "calm")) {
        w = Math.round(w * 1.2);
      }
      return { item, w };
    });

    const totalWeight = weighted.reduce((sum, entry) => sum + entry.w, 0);
    let roll = Math.random() * totalWeight;
    let chosen = weighted[0].item;

    for (const entry of weighted) {
      roll -= entry.w;
      if (roll <= 0) {
        chosen = entry.item;
        break;
      }
    }

    this._recentIds.push(chosen.id);
    if (this._recentIds.length > 4) {
      this._recentIds.shift();
    }

    const playerName = this._stateManager?.getSection("player")?.name || "Kau";
    const resolvedText = chosen.text.replace(/\{playerName\}/g, playerName);

    // Terapkan kesan ketakutan, fokus, audio & visual secara terkawal
    if (this._fearSystem) {
      if (chosen.fearDelta > 0) {
        this._fearSystem.increaseFear(chosen.fearDelta, {
          source: `rng:${chosen.id}`,
          reason: chosen.badgeLabel
        });
      } else if (chosen.fearDelta < 0) {
        this._fearSystem.decreaseFear(Math.abs(chosen.fearDelta), {
          source: `rng:${chosen.id}`,
          reason: chosen.badgeLabel
        });
      }
    }

    if (this._playerStatus && Number.isFinite(chosen.focusDelta) && chosen.focusDelta !== 0) {
      this._playerStatus.adjustFocus(chosen.focusDelta, `Kejadian rawak: ${chosen.badgeLabel}`);
    }

    if (this._atmosphere) {
      if (chosen.isJumpscare) {
        this._atmosphere.triggerJumpscare({
          caption: chosen.jumpscareCaption || "JANGAN PANDANG BELAKANG.",
          durationMs: 650,
          audioCue: chosen.audioCue || "jumpscare"
        });
      } else {
        if (chosen.visualEffect) {
          this._atmosphere.triggerVisualEffect(chosen.visualEffect);
        }
        if (chosen.audioCue) {
          this._atmosphere.playAudioCue(chosen.audioCue);
        }
      }
    }

    return {
      id: chosen.id,
      tier: chosen.tier,
      badgeLabel: chosen.badgeLabel,
      text: resolvedText,
      fearDelta: chosen.fearDelta || 0,
      focusDelta: chosen.focusDelta || 0,
      isJumpscare: Boolean(chosen.isJumpscare),
      locationId,
      objectId
    };
  }
}
