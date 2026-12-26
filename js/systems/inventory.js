/**
 * BLOK C — Sistem Inventori & Penggunaan Item (Phase 05 / Milestone 01 & 02)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus penambahan, pembuangan (jika dibenarkan), pemilihan, pemeriksaan,
 * penggunaan item mengikut konteks, pencegahan duplikasi item unik, dan
 * integrasi penuh dengan StateManager, ExplorationEngine, InteractionEngine & EvidenceSystem.
 */

import { EVENTS } from "../core/event-bus.js";

export class InventorySystem {
  /**
   * @param {{ config: object, eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager, locationFoundation: import("../engine/location-foundation.js").LocationFoundation, storyFoundation: import("../engine/story-foundation.js").StoryFoundation }} options
   */
  constructor({ config, eventBus, stateManager, locationFoundation, storyFoundation }) {
    this._config = config;
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._locationFoundation = locationFoundation;
    this._storyFoundation = storyFoundation;

    this._definitions = new Map();
    this._selectedItemId = null;
    this._loaded = false;

    // Pautan perkhidmatan lain disuntik selepas pendaftaran untuk elak kitaran
    this._exploration = null;
    this._interaction = null;
    this._evidence = null;
    this._storyFlags = null;
  }

  bindServices({ exploration, interaction, evidence, storyFlags }) {
    this._exploration = exploration || null;
    this._interaction = interaction || null;
    this._evidence = evidence || null;
    this._storyFlags = storyFlags || null;
  }

  async init() {
    const path = this._config.environment.dataPaths.items;
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Gagal memuatkan data item (${path}): HTTP ${res.status}`);
    }

    const payload = await res.json();
    if (!payload || !Array.isArray(payload.items)) {
      throw new Error("Format fail items.json tidak sah.");
    }

    this._definitions.clear();
    for (const def of payload.items) {
      if (!def?.id || !def?.name) {
        throw new Error("Setiap rekod item dalam items.json mesti mempunyai 'id' dan 'name'.");
      }
      this._definitions.set(def.id, Object.freeze({ ...def }));
    }

    this._loaded = true;
    return this.getAllDefinitions();
  }

  isLoaded() {
    return this._loaded;
  }

  getItemDefinition(itemId) {
    return this._definitions.get(itemId) ?? null;
  }

  getAllDefinitions() {
    return Array.from(this._definitions.values());
  }

  getAllItems() {
    return this._stateManager.getSection("inventory");
  }

  hasItem(itemId) {
    return this._stateManager.hasInventoryItem(itemId);
  }

  getItem(itemId) {
    return this.getAllItems().find((entry) => (typeof entry === "string" ? entry === itemId : entry?.id === itemId)) ?? null;
  }

  selectItem(itemId) {
    if (itemId === null) {
      this._selectedItemId = null;
      return null;
    }
    const found = this.getItem(itemId);
    if (!found) return null;
    this._selectedItemId = found.id;
    return found;
  }

  getSelectedItem() {
    if (!this._selectedItemId) return null;
    const found = this.getItem(this._selectedItemId);
    if (!found) {
      this._selectedItemId = null;
      return null;
    }
    return found;
  }

  /**
   * Tambah item ke dalam inventori pemain dengan penggabungan metadata rasmi
   * dan pencegahan duplikasi bagi item unik.
   * @param {string|object} itemInput
   * @param {{ locationId?: string, chapterId?: string, quantity?: number }} [meta]
   */
  addItem(itemInput, meta = {}) {
    const id = typeof itemInput === "string" ? itemInput.trim() : itemInput?.id?.trim();
    if (!id) {
      return { added: false, reason: "invalid_item_id" };
    }

    const def = this.getItemDefinition(id);
    const custom = typeof itemInput === "object" && itemInput !== null ? itemInput : {};
    const isUnique = def ? def.unique !== false : custom.unique !== false;
    const qtyToAdd = Number.isInteger(meta.quantity) && meta.quantity > 0 ? meta.quantity : 1;

    const existing = this.getItem(id);
    if (existing) {
      if (isUnique) {
        return { added: false, reason: "duplicate_unique_item", item: existing };
      }

      this._stateManager.updateInventory((list) => {
        const target = list.find((e) => e.id === id);
        if (target) {
          target.quantity = (target.quantity || 1) + qtyToAdd;
        }
        return list;
      });

      const updated = this.getItem(id);
      this._eventBus.emit(EVENTS.INVENTORY_UPDATED, { items: this.getAllItems() });
      return { added: true, stacked: true, item: updated };
    }

    const state = this._stateManager.getState();
    const locId = meta.locationId || state.currentLocation;
    const chapId = meta.chapterId || state.currentChapter;
    const locObj = this._locationFoundation.getLocation(locId);
    const chapObj = this._storyFoundation.getChapter(chapId);

    const record = {
      id,
      name: def?.name || custom.name || id,
      description: def?.description || custom.description || "",
      category: def?.category || custom.category || "general",
      categoryLabel: def?.categoryLabel || custom.categoryLabel || "Umum",
      iconRef: def?.iconRef || custom.iconRef || null,
      quantity: isUnique ? 1 : qtyToAdd,
      unique: isUnique,
      usable: def ? Boolean(def.usable) : Boolean(custom.usable ?? true),
      consumable: def ? Boolean(def.consumable) : Boolean(custom.consumable ?? false),
      removable: def ? Boolean(def.removable) : Boolean(custom.removable ?? true),
      usageHint: def?.usageHint || custom.usageHint || "",
      acquiredLocationId: locId,
      acquiredLocationName: locObj?.name || locId,
      acquiredChapterId: chapId,
      acquiredChapterCode: chapObj?.code || chapId,
      currentState: "unused",
      usedCount: 0,
      relatedFlags: Array.isArray(def?.relatedFlags) ? [...def.relatedFlags] : [],
      acquiredAt: new Date().toISOString()
    };

    this._stateManager.updateInventory((list) => {
      list.push(record);
      return list;
    });

    this._stateManager.updateExploration((draft) => {
      if (!draft.itemsDiscovered.includes(id)) {
        draft.itemsDiscovered.push(id);
      }
    });

    this._eventBus.emit(EVENTS.ITEM_ACQUIRED, {
      item: record,
      locationId: locId,
      chapterId: chapId
    });
    this._eventBus.emit(EVENTS.INVENTORY_UPDATED, { items: this.getAllItems() });

    return { added: true, item: record };
  }

  /**
   * Buang item daripada inventori jika dibenarkan oleh reka bentuk item.
   * @param {string} itemId
   * @param {{ quantity?: number, force?: boolean }} [options]
   */
  removeItem(itemId, options = {}) {
    const { quantity = 1, force = false } = options;
    const existing = this.getItem(itemId);

    if (!existing) {
      return { ok: false, reason: "not_found", message: "Item tersebut tiada dalam beg kau." };
    }

    if (!force && existing.removable === false) {
      return {
        ok: false,
        reason: "not_removable",
        message: `${existing.name} ialah item penting dan tidak boleh dibuang.`
      };
    }

    this._stateManager.updateInventory((list) => {
      const idx = list.findIndex((e) => e.id === itemId);
      if (idx === -1) return list;

      const currentQty = list[idx].quantity || 1;
      if (currentQty > quantity) {
        list[idx].quantity = currentQty - quantity;
      } else {
        list.splice(idx, 1);
      }
      return list;
    });

    if (this._selectedItemId === itemId && !this.hasItem(itemId)) {
      this._selectedItemId = null;
    }

    this._eventBus.emit(EVENTS.ITEM_REMOVED, { itemId, itemName: existing.name });
    this._eventBus.emit(EVENTS.INVENTORY_UPDATED, { items: this.getAllItems() });

    return { ok: true, itemId, message: `${existing.name} telah dikeluarkan daripada beg.` };
  }

  inspectItem(itemId) {
    const item = this.getItem(itemId);
    if (!item) {
      return { ok: false, reason: "not_found", message: "Item tidak ditemui dalam inventori." };
    }

    return {
      ok: true,
      item
    };
  }

  /**
   * Gunakan item berdasarkan konteks lokasi, objek dan keadaan cerita semasa.
   * Tidak menghabiskan item kecuali consumable=true dan tidak merosakkan state jika konteks tidak sah.
   * @param {string} itemId
   * @param {{ targetLocationId?: string, targetObjectId?: string }} [context]
   */
  useItem(itemId, context = {}) {
    const item = this.getItem(itemId);
    if (!item) {
      return { ok: false, reason: "not_in_inventory", message: "Kau tidak mempunyai item tersebut." };
    }

    if (!item.usable) {
      return { ok: false, reason: "not_usable", message: `${item.name} hanya untuk rujukan dan tidak perlu digunakan secara terus.` };
    }

    const currentLocId = this._stateManager.getSection("currentLocation");
    const locObj = this._locationFoundation.getLocation(currentLocId);
    let outcome = null;

    switch (itemId) {
      case "old_key":
        outcome = this._useOldKey(currentLocId, context);
        break;
      case "flashlight":
        outcome = this._useFlashlight(currentLocId, locObj, context);
        break;
      case "notebook":
        outcome = this._useNotebook();
        break;
      case "old_photograph":
        outcome = this._useOldPhotograph();
        break;
      case "cassette_recording":
        outcome = this._useCassetteRecording();
        break;
      case "student_id":
        outcome = this._useStudentId();
        break;
      default:
        outcome = {
          ok: false,
          reason: "invalid_context",
          message: `${item.name} tidak memberi sebarang kesan buat masa ini di ${locObj?.name || currentLocId}.`
        };
    }

    if (!outcome.ok) {
      return outcome;
    }

    // Rekod penggunaan tanpa memadam item bukan consumable
    this._stateManager.updateInventory((list) => {
      const target = list.find((e) => e.id === itemId);
      if (target) {
        target.usedCount = (target.usedCount || 0) + 1;
        target.currentState = "used";
      }
      return list;
    });

    if (item.consumable) {
      this.removeItem(itemId, { quantity: 1, force: true });
    }

    this._eventBus.emit(EVENTS.ITEM_USED, {
      itemId,
      itemName: item.name,
      locationId: currentLocId,
      outcome
    });
    this._eventBus.emit(EVENTS.INVENTORY_UPDATED, { items: this.getAllItems() });

    return outcome;
  }

  _useOldKey(currentLocId, context) {
    // Sekat percubaan membuka pintu yang tidak berkaitan secara jelas
    if (context.targetLocationId && context.targetLocationId !== "old_storeroom") {
      return {
        ok: false,
        reason: "invalid_target",
        message: "Kunci Lama ini tidak padan dengan pintu tersebut."
      };
    }

    if (currentLocId === "corridor" && this._exploration) {
      const access = this._exploration.evaluateLocationAccess("old_storeroom");
      if (access.canUnlockNow) {
        const res = this._exploration.unlockLocation("old_storeroom", { itemId: "old_key" });
        return {
          ok: res.ok,
          reason: res.reason || "unlocked_location",
          message: res.message,
          unlockedLocationId: res.ok ? "old_storeroom" : null
        };
      }
      if (access.canEnter) {
        return {
          ok: false,
          reason: "already_unlocked",
          message: "Pintu Bilik Stor Lama sudah pun dibuka sebelum ini."
        };
      }
    }

    if (currentLocId === "warden_office" && this._interaction) {
      const unlockCabinet = this._interaction.interact("warden_locked_cabinet", "unlock", { itemId: "old_key" });
      if (unlockCabinet.ok) {
        return {
          ok: true,
          message: unlockCabinet.text,
          interactionResult: unlockCabinet
        };
      }
    }

    return {
      ok: false,
      reason: "invalid_context",
      message: "Tiada pintu atau kabinet berkunci di sini yang padan dengan Kunci Lama."
    };
  }

  _useFlashlight(currentLocId, locObj, context) {
    if (currentLocId === "bathroom" && this._interaction) {
      const res = this._interaction.interact("bathroom_dark_corner", "use", { itemId: "flashlight" });
      if (res.ok) {
        return {
          ok: true,
          message: res.text,
          feedback: res.feedback,
          interactionResult: res
        };
      }
    }

    const darkLocations = ["corridor", "bathroom", "old_storeroom", "locked_room", "rooftop"];
    if (darkLocations.includes(currentLocId) || context.targetObjectId) {
      return {
        ok: true,
        message: `Kau menyalakan Lampu Suluh di ${locObj?.name || currentLocId}. Cahaya malapnya menyapu sudut gelap dinding dan lantai yang berhabuk.`
      };
    }

    return {
      ok: true,
      message: "Cahaya di sini masih mencukupi, tetapi kau menguji lampu suluh untuk memastikan baterinya masih elok."
    };
  }

  _useNotebook() {
    this._evidence?.addNote({
      id: "note_farid_notebook_review",
      title: "Semakan Buku Nota Farid",
      text: "Catatan Farid menyebut gangguan kerap berlaku selepas jam 11.15 malam dan bilik stor bawah dikunci sejak kes pelajar hilang dahulu."
    });

    return {
      ok: true,
      message: "Kau membuka semula Buku Nota Farid. Catatannya menyebut gangguan memuncak selepas 11.15 malam dan bilik stor tingkat bawah mempunyai kaitan dengan kes lama.",
      documentTitle: "Catatan Farid — Ringkasan",
      documentContent: "11:15 malam — Bunyi tapak kaki di luar pintu dorm.\n11:40 malam — Kelibat berdiri dekat hujung koridor berhampiran tandas.\nPetunjuk: Bilik Stor Lama tingkat bawah sudah lama dikunci sejak kes pelajar hilang."
    };
  }

  _useOldPhotograph() {
    const hasRecords = this._evidence?.hasEvidence("ev_student_records") || this._storyFlags?.get("discoveredOldRecords");
    const hasId = this.hasItem("student_id");

    if (hasRecords || hasId) {
      this._evidence?.addNote({
        id: "note_photo_identity_link",
        title: "Padanan Gambar & Rekod 2009",
        text: "Pelajar yang dibulatkan dalam Gambar Lama sesi 2009 sepadan dengan rekod Hafizuddin (Tingkatan 5 Sains)."
      });

      return {
        ok: true,
        message: "Kau membandingkan Gambar Lama dengan maklumat tahun 2009 yang telah ditemui. Wajah pelajar yang dibulatkan di barisan belakang itu jelas sepadan dengan Hafizuddin."
      };
    }

    return {
      ok: true,
      message: "Kau meneliti Gambar Lama sesi 2009 itu. Seorang pelajar di barisan belakang dibulatkan dengan dakwat hitam, tetapi kau masih belum pasti identiti penuhnya."
    };
  }

  _useCassetteRecording() {
    const evResult = this._evidence?.collectEvidence("ev_cassette_voice", {
      method: "Menyemak Rakaman Kaset Lama daripada inventori"
    });

    if (this._storyFlags) {
      this._storyFlags.set("discoveredEntityPast", true);
    }

    const extraFeedback = evResult?.added ? [`Bukti baharu ditemui: ${evResult.evidence.name}`] : [];

    return {
      ok: true,
      message: "Kau meneliti transkrip rakaman yang tersimpan pada pita kaset lama (main balik audio sebenar akan diaktifkan pada Phase 09).",
      documentTitle: "TRANSKRIP RAKAMAN KASET LAMA (2009)",
      documentContent: "[Bunyi pintu besi diketuk bertalu-talu]\n\"Tolong buka pintu ni... aku tahu kau masih dekat luar! Jangan tinggalkan aku dalam gelap...\"\n[Bunyi nafas tercungap-cungap sebelum rakaman terputus secara tiba-tiba]",
      feedback: extraFeedback
    };
  }

  _useStudentId() {
    const hasRecords = this._evidence?.hasEvidence("ev_student_records") || this._storyFlags?.get("discoveredOldRecords");

    if (hasRecords) {
      this._evidence?.addNote({
        id: "note_id_record_match",
        title: "Pengesahan Kad Pelajar Hafizuddin",
        text: "Kad Pelajar Lama (Hafiz... — 5 Sains, 2009) sepadan dengan rekod rasmi Hafizuddin bin Salleh di Pejabat Warden."
      });

      return {
        ok: true,
        message: "Kad Pelajar Lama ini jelas milik Hafizuddin bin Salleh daripada rekod sesi 2009 yang kau baca di Pejabat Warden."
      };
    }

    return {
      ok: true,
      message: "Nama pada Kad Pelajar Lama itu sudah pudar sebahagiannya: 'Hafiz... — Tingkatan 5 Sains (2009)'. Mungkin rekod asrama mempunyai nama penuhnya."
    };
  }
}
