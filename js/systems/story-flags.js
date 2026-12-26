/**
 * BLOK C — Sistem Story Flags (Phase 03 / Milestone 03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Merekodkan semua keputusan utama dan perkembangan cerita menggunakan ID flag unik
 * tanpa pertindihan, mudah dikembangkan untuk semua tujuh chapter dan Event System.
 */

export const STORY_FLAG_DEFINITIONS = Object.freeze({
  helpedFriend: Object.freeze({
    id: "helpedFriend",
    defaultValue: false,
    category: "story",
    description: "Protagonis bersetuju membantu sahabat baik menyiasat gangguan di BLOK C."
  }),
  refusedFriend: Object.freeze({
    id: "refusedFriend",
    defaultValue: false,
    category: "story",
    description: "Protagonis menolak permintaan sahabat baik dan memilih tidak masuk campur pada awalnya."
  }),
  abandonedFriend: Object.freeze({
    id: "abandonedFriend",
    defaultValue: false,
    category: "relationship",
    description: "Protagonis meninggalkan sahabat baik dalam situasi yang membimbangkan."
  }),
  liedToFriend: Object.freeze({
    id: "liedToFriend",
    defaultValue: false,
    category: "relationship",
    description: "Protagonis menipu atau menyembunyikan maklumat penting daripada sahabat baik."
  }),
  withheldEvidence: Object.freeze({
    id: "withheldEvidence",
    defaultValue: false,
    category: "investigation",
    description: "Protagonis menyimpan bukti atau petunjuk tertentu untuk diri sendiri tanpa berkongsi."
  }),
  avoidedInvestigation: Object.freeze({
    id: "avoidedInvestigation",
    defaultValue: false,
    category: "story",
    description: "Protagonis memilih mengelakkan penglibatan secara langsung dalam penyiasatan."
  }),
  trustedFriend: Object.freeze({
    id: "trustedFriend",
    defaultValue: false,
    category: "relationship",
    description: "Protagonis mempercayai cerita sahabat tanpa meragui pengalamannya."
  }),
  doubtedFriend: Object.freeze({
    id: "doubtedFriend",
    defaultValue: false,
    category: "relationship",
    description: "Protagonis pada awalnya menyangka gangguan hanyalah keletihan atau salah faham."
  }),
  checkedCorridorTogether: Object.freeze({
    id: "checkedCorridorTogether",
    defaultValue: false,
    category: "investigation",
    description: "Protagonis dan sahabat keluar memeriksa hujung koridor pada malam pertama."
  }),
  heardCorridorVoice: Object.freeze({
    id: "heardCorridorVoice",
    defaultValue: false,
    category: "paranormal",
    description: "Protagonis terdengar bisikan halus dari arah hujung koridor."
  }),
  firstEncounterTriggered: Object.freeze({
    id: "firstEncounterTriggered",
    defaultValue: false,
    category: "paranormal",
    description: "Protagonis mengalami sendiri kejadian paranormal pertama di BLOK C."
  }),
  discoveredOldRecords: Object.freeze({
    id: "discoveredOldRecords",
    defaultValue: false,
    category: "investigation",
    description: "Pemain menemui rekod pelajar lama di Pejabat Warden."
  }),
  discoveredStudentIdentity: Object.freeze({
    id: "discoveredStudentIdentity",
    defaultValue: false,
    category: "investigation",
    description: "Pemain mengenal pasti identiti bekas pelajar yang pernah tinggal di BLOK C."
  }),
  discoveredEntityPast: Object.freeze({
    id: "discoveredEntityPast",
    defaultValue: false,
    category: "lore",
    description: "Pemain memahami sejarah sebenar dan punca roh bekas pelajar masih terikat di asrama."
  }),
  completedMainInvestigation: Object.freeze({
    id: "completedMainInvestigation",
    defaultValue: false,
    category: "story",
    description: "Penyiasatan utama BLOK C telah lengkap dan sedia ke kemuncak cerita."
  }),
  questionedWarden: Object.freeze({
    id: "questionedWarden",
    defaultValue: false,
    category: "investigation",
    description: "Protagonis menyoal Cikgu Razak mengenai kejadian lama di BLOK C."
  }),
  trustedWarden: Object.freeze({
    id: "trustedWarden",
    defaultValue: false,
    category: "relationship",
    description: "Protagonis memilih mempercayai penjelasan atau arahan Cikgu Razak."
  }),
  doubtedWarden: Object.freeze({
    id: "doubtedWarden",
    defaultValue: false,
    category: "relationship",
    description: "Protagonis mencurigai Cikgu Razak menyembunyikan maklumat mengenai 2009."
  }),
  sharedTruthWithFriend: Object.freeze({
    id: "sharedTruthWithFriend",
    defaultValue: false,
    category: "relationship",
    description: "Protagonis berkongsi penemuan penting tentang kes 2009 bersama Farid."
  }),
  hidTruthFromFriend: Object.freeze({
    id: "hidTruthFromFriend",
    defaultValue: false,
    category: "relationship",
    description: "Protagonis memilih merahsiakan penemuan penting daripada Farid."
  }),
  stayedWithFriend: Object.freeze({
    id: "stayedWithFriend",
    defaultValue: false,
    category: "relationship",
    description: "Protagonis kekal di sisi Farid ketika gangguan semakin memuncak."
  }),
  metUnknownStudent: Object.freeze({
    id: "metUnknownStudent",
    defaultValue: false,
    category: "paranormal",
    description: "Protagonis bersemuka dengan susuk atau suara pelajar yang belum dikenali sebelum identiti penuh terbongkar."
  }),
  confrontedEntity: Object.freeze({
    id: "confrontedEntity",
    defaultValue: false,
    category: "story",
    description: "Protagonis berhadapan secara langsung dengan roh Hafizuddin pada kemuncak Chapter 07."
  }),
  choseHelpEntity: Object.freeze({
    id: "choseHelpEntity",
    defaultValue: false,
    category: "ending",
    description: "Keputusan akhir: membantu roh Hafizuddin mendapatkan ketenangan dan pengiktirafan kebenaran."
  }),
  choseProtectFriend: Object.freeze({
    id: "choseProtectFriend",
    defaultValue: false,
    category: "ending",
    description: "Keputusan akhir: mengutamakan keselamatan Farid di atas segalanya."
  }),
  choseEscapeAlone: Object.freeze({
    id: "choseEscapeAlone",
    defaultValue: false,
    category: "ending",
    description: "Keputusan akhir: menyelamatkan diri sendiri dan memilih keluar dari kemelut BLOK C."
  }),
  choseRevealTruth: Object.freeze({
    id: "choseRevealTruth",
    defaultValue: false,
    category: "ending",
    description: "Keputusan akhir: mendedahkan kebenaran mengenai kehilangan Hafizuddin pada 2009."
  }),
  choseHideTruth: Object.freeze({
    id: "choseHideTruth",
    defaultValue: false,
    category: "ending",
    description: "Keputusan akhir: menutup kebenaran 2009 dan merahsiakan apa yang berlaku di BLOK C."
  })
});

export function createDefaultStoryFlags() {
  const flags = {};
  for (const def of Object.values(STORY_FLAG_DEFINITIONS)) {
    flags[def.id] = def.defaultValue;
  }
  return flags;
}

export class StoryFlagsSystem {
  /**
   * @param {{ stateManager: import("../core/state-manager.js").StateManager }} options
   */
  constructor({ stateManager }) {
    this._stateManager = stateManager;
    this._definitions = new Map();

    for (const def of Object.values(STORY_FLAG_DEFINITIONS)) {
      this._definitions.set(def.id, def);
    }
  }

  init() {
    const existing = this._stateManager.getSection("storyFlags");
    for (const [id, def] of this._definitions.entries()) {
      if (!Object.prototype.hasOwnProperty.call(existing, id)) {
        this._stateManager.setStoryFlag(id, def.defaultValue);
      }
    }
    return this.getAll();
  }

  /**
   * Daftarkan definisi flag baharu tanpa membenarkan ID bertindih.
   * @param {{ id: string, defaultValue?: boolean, category?: string, description?: string }} definition
   */
  registerFlag(definition) {
    if (!definition || typeof definition.id !== "string" || definition.id.trim() === "") {
      throw new TypeError("Definisi flag mesti mempunyai ID rentetan yang sah.");
    }

    const id = definition.id.trim();
    if (this._definitions.has(id)) {
      throw new Error(`Story flag bertindih dikesan: '${id}'.`);
    }

    const defaultValue = Boolean(definition.defaultValue ?? false);
    const frozen = Object.freeze({
      id,
      defaultValue,
      category: definition.category || "custom",
      description: definition.description || ""
    });

    this._definitions.set(id, frozen);
    if (this._stateManager.getStoryFlag(id) === undefined) {
      this._stateManager.setStoryFlag(id, defaultValue);
    }

    return frozen;
  }

  hasDefinition(flagId) {
    return this._definitions.has(flagId);
  }

  getDefinitions() {
    return Array.from(this._definitions.values());
  }

  get(flagId) {
    const val = this._stateManager.getStoryFlag(flagId);
    return Boolean(val);
  }

  set(flagId, value) {
    if (typeof flagId !== "string" || flagId.trim() === "") {
      throw new TypeError("ID flag mestilah rentetan teks yang sah.");
    }

    const boolVal = Boolean(value);
    return this._stateManager.setStoryFlag(flagId, boolVal);
  }

  toggle(flagId) {
    return this.set(flagId, !this.get(flagId));
  }

  setMany(flagMap = {}) {
    if (!flagMap || typeof flagMap !== "object") {
      return this.getAll();
    }

    for (const [key, val] of Object.entries(flagMap)) {
      this.set(key, Boolean(val));
    }

    return this.getAll();
  }

  getAll() {
    return this._stateManager.getSection("storyFlags");
  }

  reset() {
    for (const [id, def] of this._definitions.entries()) {
      this._stateManager.setStoryFlag(id, def.defaultValue);
    }
    return this.getAll();
  }
}
