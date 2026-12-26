/**
 * BLOK C — Sistem Pengumpulan Bukti & Kemajuan Penyiasatan (Phase 05 / Milestone 03 & 05)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus pangkalan data bukti merentasi 5 kategori (Dokumen, Gambar, Rakaman Audio,
 * Barang Peribadi, Bukti Paranormal), nota penyiasatan berasaskan penemuan sebenar,
 * pencegahan duplikasi, dan penjejakan Penyiasatan Utama / Pilihan / Rahsia.
 */

import { EVENTS } from "../core/event-bus.js";

export const EVIDENCE_CATEGORIES = Object.freeze({
  DOCUMENTS: "documents",
  PHOTOGRAPHS: "photographs",
  AUDIO_RECORDS: "audio_records",
  PERSONAL_BELONGINGS: "personal_belongings",
  PARANORMAL_EVIDENCE: "paranormal_evidence"
});

export class EvidenceSystem {
  /**
   * @param {{ config: object, eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager, locationFoundation: import("../engine/location-foundation.js").LocationFoundation, storyFoundation: import("../engine/story-foundation.js").StoryFoundation }} options
   */
  constructor({ config, eventBus, stateManager, locationFoundation, storyFoundation }) {
    this._config = config;
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._locationFoundation = locationFoundation;
    this._storyFoundation = storyFoundation;

    this._categories = [];
    this._definitions = new Map();
    this._loaded = false;
  }

  async init() {
    const path = this._config.environment.dataPaths.clues;
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Gagal memuatkan data bukti (${path}): HTTP ${res.status}`);
    }

    const payload = await res.json();
    if (!payload || !Array.isArray(payload.evidence)) {
      throw new Error("Format fail clues.json tidak sah.");
    }

    this._categories = Array.isArray(payload.categories)
      ? payload.categories.map((c) => Object.freeze({ ...c }))
      : [];

    this._definitions.clear();
    for (const ev of payload.evidence) {
      if (!ev?.id || !ev?.name || !ev?.category) {
        throw new Error("Setiap rekod bukti dalam clues.json mesti mempunyai 'id', 'name' dan 'category'.");
      }
      this._definitions.set(ev.id, Object.freeze({ ...ev }));
    }

    this._loaded = true;
    return this.getAllDefinitions();
  }

  isLoaded() {
    return this._loaded;
  }

  getCategories() {
    return [...this._categories];
  }

  getEvidenceDefinition(evidenceId) {
    return this._definitions.get(evidenceId) ?? null;
  }

  getAllDefinitions() {
    return Array.from(this._definitions.values());
  }

  getCollectedEvidence() {
    return this._stateManager.getSection("evidence");
  }

  hasEvidence(evidenceId) {
    return this._stateManager.hasEvidence(evidenceId);
  }

  getEvidence(evidenceId) {
    return this.getCollectedEvidence().find(
      (entry) => (typeof entry === "string" ? entry === evidenceId : entry?.id === evidenceId)
    ) ?? null;
  }

  getByCategory(categoryId) {
    if (!categoryId || categoryId === "all") {
      return this.getCollectedEvidence();
    }
    return this.getCollectedEvidence().filter((ev) => ev.category === categoryId);
  }

  getCategoryCounts() {
    const collected = this.getCollectedEvidence();
    const counts = { all: collected.length };
    for (const cat of this._categories) {
      counts[cat.id] = collected.filter((ev) => ev.category === cat.id).length;
    }
    return counts;
  }

  /**
   * Rekod bukti yang benar-benar ditemui pemain tanpa duplikasi dan tanpa
   * mendedahkan maklumat daripada bukti yang belum ditemui.
   * @param {string|object} evidenceInput
   * @param {{ locationId?: string, chapterId?: string, method?: string }} [meta]
   */
  collectEvidence(evidenceInput, meta = {}) {
    const id = typeof evidenceInput === "string" ? evidenceInput.trim() : evidenceInput?.id?.trim();
    if (!id) {
      return { added: false, reason: "invalid_evidence_id" };
    }

    if (this.hasEvidence(id)) {
      return { added: false, reason: "duplicate_evidence", evidence: this.getEvidence(id) };
    }

    const def = this.getEvidenceDefinition(id);
    const custom = typeof evidenceInput === "object" && evidenceInput !== null ? evidenceInput : {};
    const state = this._stateManager.getState();

    const locId = meta.locationId || custom.locationId || state.currentLocation;
    const chapId = meta.chapterId || custom.chapterId || state.currentChapter;
    const locObj = this._locationFoundation.getLocation(locId);
    const chapObj = this._storyFoundation.getChapter(chapId);

    const record = {
      id,
      name: def?.name || custom.name || id,
      description: def?.description || custom.description || "",
      category: def?.category || custom.category || EVIDENCE_CATEGORIES.DOCUMENTS,
      classification: def?.classification || custom.classification || "optional",
      discoveryLocationId: locId,
      discoveryLocationName: locObj?.name || locId,
      discoveryChapterId: chapId,
      discoveryChapterCode: chapObj?.code || chapId,
      discoveryMethod: meta.method || def?.discoveryMethod || custom.discoveryMethod || "Penerokaan asrama",
      relatedCharacter: def?.relatedCharacter || custom.relatedCharacter || "Tidak diketahui",
      relatedFlags: Array.isArray(def?.relatedFlags) ? [...def.relatedFlags] : [],
      relatedItems: Array.isArray(def?.relatedItems) ? [...def.relatedItems] : [],
      investigationStatus: "discovered",
      discoveredAt: new Date().toISOString()
    };

    this._stateManager.updateEvidence((list) => {
      list.push(record);
      return list;
    });

    this._stateManager.updateExploration((draft) => {
      if (!draft.evidenceDiscovered.includes(id)) {
        draft.evidenceDiscovered.push(id);
      }
    });

    // Rekod nota jurnal automatik HANYA bagi bukti yang baru ditemui
    if (def?.journalNote) {
      this.addNote({
        ...def.journalNote,
        sourceEvidenceId: id,
        locationId: locId,
        chapterId: chapId
      });
    }

    this._eventBus.emit(EVENTS.EVIDENCE_DISCOVERED, {
      evidence: record,
      locationId: locId,
      chapterId: chapId
    });
    this._eventBus.emit(EVENTS.JOURNAL_UPDATED, {
      progress: this.getInvestigationProgress()
    });

    return { added: true, evidence: record };
  }

  /**
   * Tambah nota penyiasatan berdasarkan maklumat sebenar yang diketahui pemain (tanpa duplikasi).
   * @param {{ id: string, title: string, text: string, sourceEvidenceId?: string, locationId?: string, chapterId?: string }} note
   */
  addNote(note) {
    if (!note || typeof note.id !== "string" || note.id.trim() === "") {
      return { added: false, reason: "invalid_note_id" };
    }

    const id = note.id.trim();
    const existing = this.getNotes();
    if (existing.some((n) => n.id === id)) {
      return { added: false, reason: "duplicate_note" };
    }

    const state = this._stateManager.getState();
    const locId = note.locationId || state.currentLocation;
    const chapId = note.chapterId || state.currentChapter;
    const locObj = this._locationFoundation.getLocation(locId);
    const chapObj = this._storyFoundation.getChapter(chapId);

    const record = {
      id,
      title: note.title || id,
      text: note.text || "",
      sourceEvidenceId: note.sourceEvidenceId || null,
      locationName: locObj?.name || locId,
      chapterCode: chapObj?.code || chapId,
      recordedAt: new Date().toISOString()
    };

    this._stateManager.updateInvestigation((inv) => {
      inv.notes.push(record);
      return inv;
    });

    this._eventBus.emit(EVENTS.JOURNAL_UPDATED, {
      progress: this.getInvestigationProgress()
    });

    return { added: true, note: record };
  }

  getNotes() {
    return this._stateManager.getSection("investigation").notes || [];
  }

  /**
   * Rekod bukti pilihan yang terlepas tanpa mendedahkan kandungannya kepada pemain.
   * @param {string} evidenceId
   */
  markOptionalMissed(evidenceId) {
    if (typeof evidenceId !== "string" || evidenceId.trim() === "") return false;
    if (this.hasEvidence(evidenceId)) return false;

    const current = this.getMissedOptional();
    if (current.includes(evidenceId)) return false;

    this._stateManager.updateInvestigation((inv) => {
      inv.missedOptional.push(evidenceId);
      return inv;
    });
    return true;
  }

  getMissedOptional() {
    return this._stateManager.getSection("investigation").missedOptional || [];
  }

  /**
   * Menjejak kemajuan penyiasatan (Penyiasatan Utama / Pilihan / Penemuan Rahsia)
   * tanpa memaksa pemain mengumpul 100% bukti.
   */
  getInvestigationProgress() {
    const allDefs = this.getAllDefinitions();
    const collected = this.getCollectedEvidence();
    const collectedIds = new Set(collected.map((e) => e.id));
    const notes = this.getNotes();
    const missed = this.getMissedOptional();

    const mainDefs = allDefs.filter((d) => d.classification === "main");
    const optDefs = allDefs.filter((d) => d.classification === "optional");
    const secretDefs = allDefs.filter((d) => d.classification === "secret");

    const mainDiscovered = mainDefs.filter((d) => collectedIds.has(d.id)).length;
    const optDiscovered = optDefs.filter((d) => collectedIds.has(d.id)).length;
    const secretDiscovered = secretDefs.filter((d) => collectedIds.has(d.id)).length;

    const totalPossible = allDefs.length;
    const overallPercent = totalPossible > 0
      ? Math.min(100, Math.round((collected.length / totalPossible) * 100))
      : 0;

    return {
      mainInvestigation: {
        discovered: mainDiscovered,
        total: mainDefs.length
      },
      optionalInvestigation: {
        discovered: optDiscovered,
        total: optDefs.length,
        missedCount: missed.length
      },
      secretDiscoveries: {
        discovered: secretDiscovered,
        total: secretDefs.length
      },
      byCategory: this.getCategoryCounts(),
      totalDiscovered: collected.length,
      totalPossible,
      notesCount: notes.length,
      overallPercent
    };
  }
}
