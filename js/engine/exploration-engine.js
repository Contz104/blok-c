/**
 * BLOK C — Enjin Penerokaan, Navigasi Lokasi & Kawasan Terkunci (Phase 04 / Milestone 01, 02, 04, 05)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus penerokaan bebas antara lokasi asrama, penilaian akses kawasan terkunci,
 * hak pemain menolak masuk kawasan tertentu (Player Freedom), sejarah pergerakan
 * tanpa gelung tidak terhingga, dan penjejakan kemajuan penerokaan (Utama / Pilihan / Rahsia).
 */

import { EVENTS } from "../core/event-bus.js";
import { evaluateConditions } from "./condition-evaluator.js";

export const LOCATION_ACCESS = Object.freeze({
  AVAILABLE: "AVAILABLE",
  UNLOCKABLE_WITH_ITEM: "UNLOCKABLE_WITH_ITEM",
  LOCKED: "LOCKED",
  TEMPORARILY_INACCESSIBLE: "TEMPORARILY_INACCESSIBLE"
});

const MAX_HISTORY_LENGTH = 20;

export class ExplorationEngine {
  /**
   * @param {{ eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager, locationFoundation: import("./location-foundation.js").LocationFoundation, storyFoundation: import("./story-foundation.js").StoryFoundation, playerFreedom: import("../systems/player-freedom.js").PlayerFreedomSystem, consequenceSystem: import("../systems/consequence-system.js").ConsequenceSystem }} options
   */
  constructor({
    eventBus,
    stateManager,
    locationFoundation,
    storyFoundation,
    playerFreedom,
    consequenceSystem
  }) {
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._locationFoundation = locationFoundation;
    this._storyFoundation = storyFoundation;
    this._playerFreedom = playerFreedom;
    this._consequenceSystem = consequenceSystem;
    this._boundEvents = false;
  }

  init() {
    this._ensureExplorationSynced();

    if (!this._boundEvents) {
      this._eventBus.on(EVENTS.CHAPTER_CHANGED, () => this.syncExplorationProgress());
      this._eventBus.on(EVENTS.FLAG_CHANGED, () => this.syncExplorationProgress());
      this._eventBus.on(EVENTS.LOCATION_CHANGED, ({ currentLocation }) => {
        if (currentLocation) {
          this._markLocationDiscoveredAndVisited(currentLocation);
        }
      });
      this._boundEvents = true;
    }

    return this.getExplorationProgress();
  }

  _ensureExplorationSynced() {
    const currentId = this._stateManager.getSection("currentLocation");
    const validLoc = this._locationFoundation.getLocation(currentId);

    if (!validLoc) {
      const fallback = this._locationFoundation.getAllLocations()[0];
      if (fallback) {
        this._stateManager.setCurrentLocation(fallback.id);
        this._markLocationDiscoveredAndVisited(fallback.id);
      }
      return;
    }

    this._markLocationDiscoveredAndVisited(validLoc.id);
  }

  getCurrentLocation() {
    const currentId = this._stateManager.getSection("currentLocation");
    return this._locationFoundation.getLocation(currentId);
  }

  getLocation(locationId) {
    return this._locationFoundation.getLocation(locationId);
  }

  getAllLocations() {
    return this._locationFoundation.getAllLocations();
  }

  /**
   * Menilai status akses sebenar bagi sesuatu lokasi berdasarkan override akibat,
   * status telah dibuka, item/kunci, syarat cerita dan laluan alternatif.
   * @param {string} locationId
   */
  evaluateLocationAccess(locationId) {
    const loc = this._locationFoundation.getLocation(locationId);
    if (!loc) {
      return {
        locationId,
        status: LOCATION_ACCESS.LOCKED,
        canEnter: false,
        canUnlockNow: false,
        requiredItemId: null,
        reason: "Lokasi tidak ditemui."
      };
    }

    // 1. Semak override dari ConsequenceSystem (laluan alternatif / sekatan cerita)
    const override = this._consequenceSystem?.getLocationAccessOverride(locationId);
    if (override === false) {
      return {
        locationId,
        status: LOCATION_ACCESS.TEMPORARILY_INACCESSIBLE,
        canEnter: false,
        canUnlockNow: false,
        requiredItemId: null,
        reason: "Laluan ke kawasan ini tidak dapat dimasuki buat sementara waktu akibat perkembangan cerita."
      };
    }

    if (override === true) {
      return {
        locationId,
        status: LOCATION_ACCESS.AVAILABLE,
        canEnter: true,
        canUnlockNow: false,
        requiredItemId: null,
        reason: "Laluan alternatif telah dibuka."
      };
    }

    const state = this._stateManager.getState();
    const unlockedList = state.exploration?.unlockedLocations || [];

    // 2. Sudah dibuka sebelum ini atau memang terbuka dari awal
    if (loc.initiallyUnlocked || unlockedList.includes(locationId)) {
      return {
        locationId,
        status: LOCATION_ACCESS.AVAILABLE,
        canEnter: true,
        canUnlockNow: false,
        requiredItemId: null,
        reason: ""
      };
    }

    const req = loc.unlockRequirement;
    if (!req) {
      return {
        locationId,
        status: LOCATION_ACCESS.AVAILABLE,
        canEnter: true,
        canUnlockNow: false,
        requiredItemId: null,
        reason: ""
      };
    }

    // 3. Kawasan berkunci dengan item (contoh: Kunci Lama untuk Bilik Stor)
    if (req.type === "item" && req.itemId) {
      const hasKey = this._stateManager.hasInventoryItem(req.itemId);
      if (hasKey) {
        return {
          locationId,
          status: LOCATION_ACCESS.UNLOCKABLE_WITH_ITEM,
          canEnter: false,
          canUnlockNow: true,
          requiredItemId: req.itemId,
          reason: "Pintu berkunci, tetapi kau mempunyai kunci yang sesuai untuk membukanya."
        };
      }

      return {
        locationId,
        status: LOCATION_ACCESS.LOCKED,
        canEnter: false,
        canUnlockNow: false,
        requiredItemId: req.itemId,
        reason: req.lockedMessage || "Kawasan ini berkunci."
      };
    }

    // 4. Kawasan bersyarat cerita / chapter / laluan alternatif
    const context = {
      state,
      chapters: this._storyFoundation.getAllChapters()
    };

    const mainMet = req.conditions ? evaluateConditions(req.conditions, context) : false;
    const altMet = req.alternativeConditions ? evaluateConditions(req.alternativeConditions, context) : false;

    if (mainMet || altMet) {
      return {
        locationId,
        status: LOCATION_ACCESS.AVAILABLE,
        canEnter: true,
        canUnlockNow: false,
        requiredItemId: null,
        reason: ""
      };
    }

    return {
      locationId,
      status: LOCATION_ACCESS.LOCKED,
      canEnter: false,
      canUnlockNow: false,
      requiredItemId: null,
      reason: req.lockedMessage || "Kawasan ini belum dapat dimasuki buat masa sekarang."
    };
  }

  /**
   * Memulangkan senarai destinasi bersambung dari lokasi semasa bersama status aksesnya.
   */
  getNavigationOptions(locationId = this._stateManager.getSection("currentLocation")) {
    const loc = this._locationFoundation.getLocation(locationId);
    if (!loc) return [];

    const state = this._stateManager.getState();
    const visited = state.exploration?.visitedLocations || [];
    const refused = state.exploration?.refusedLocations || [];

    const options = [];
    for (const targetId of loc.connections) {
      const target = this._locationFoundation.getLocation(targetId);
      if (!target) continue;

      const access = this.evaluateLocationAccess(targetId);

      // Lokasi rahsia hanya dipaparkan dalam senarai laluan setelah ditemui/dibuka syaratnya
      if (target.category === "secret" && access.status === LOCATION_ACCESS.LOCKED && !visited.includes(targetId)) {
        continue;
      }

      options.push({
        id: target.id,
        name: target.name,
        floor: target.floor || "",
        category: target.category,
        classification: target.classification || "optional",
        shortDescription: target.shortDescription,
        visited: visited.includes(target.id),
        refused: refused.includes(target.id),
        access
      });
    }

    return options;
  }

  /**
   * Membuka kunci sesuatu lokasi apabila pemain mempunyai item atau memenuhi syarat.
   * @param {string} locationId
   * @param {{ itemId?: string }} [options]
   */
  unlockLocation(locationId, options = {}) {
    const loc = this._locationFoundation.getLocation(locationId);
    if (!loc) {
      return { ok: false, reason: "location_not_found", message: "Lokasi tidak ditemui." };
    }

    const access = this.evaluateLocationAccess(locationId);
    if (access.status === LOCATION_ACCESS.AVAILABLE) {
      this._recordUnlockedLocation(locationId);
      return { ok: true, alreadyUnlocked: true, message: `${loc.name} sudah pun terbuka.` };
    }

    const req = loc.unlockRequirement;
    if (req?.type === "item") {
      if (options.itemId && options.itemId !== req.itemId) {
        return {
          ok: false,
          reason: "invalid_item",
          message: "Item itu tidak padan dengan kunci pintu ini."
        };
      }

      const itemToCheck = options.itemId || req.itemId;
      if (!this._stateManager.hasInventoryItem(itemToCheck)) {
        return {
          ok: false,
          reason: "missing_item",
          message: req.lockedMessage || "Kau belum mempunyai kunci yang diperlukan."
        };
      }

      this._recordUnlockedLocation(locationId);
      this._eventBus.emit(EVENTS.LOCATION_UNLOCKED, {
        locationId,
        locationName: loc.name,
        usingItemId: itemToCheck
      });
      this.syncExplorationProgress();

      return {
        ok: true,
        locationId,
        message: req.unlockMessage || `${loc.name} berjaya dibuka.`
      };
    }

    return {
      ok: false,
      reason: "locked",
      message: access.reason || `${loc.name} belum dapat dibuka.`
    };
  }

  /**
   * Bergerak ke lokasi bersambung yang sah dan boleh dimasuki.
   * @param {string} targetLocationId
   * @param {{ force?: boolean, recordHistory?: boolean }} [options]
   */
  moveTo(targetLocationId, options = {}) {
    const { force = false, recordHistory = true } = options;
    const currentLoc = this.getCurrentLocation();
    const targetLoc = this._locationFoundation.getLocation(targetLocationId);

    if (!targetLoc) {
      return { ok: false, reason: "location_not_found", message: "Destinasi tidak ditemui." };
    }

    if (currentLoc && currentLoc.id === targetLocationId) {
      return { ok: true, alreadyHere: true, location: targetLoc };
    }

    if (!force && currentLoc && !currentLoc.connections.includes(targetLocationId)) {
      return {
        ok: false,
        reason: "not_connected",
        message: `Tiada laluan terus dari ${currentLoc.name} ke ${targetLoc.name}.`
      };
    }

    if (!force) {
      const access = this.evaluateLocationAccess(targetLocationId);
      if (!access.canEnter) {
        return {
          ok: false,
          reason: access.status,
          canUnlockNow: access.canUnlockNow,
          requiredItemId: access.requiredItemId,
          message: access.reason
        };
      }
    }

    if (recordHistory && currentLoc) {
      this._stateManager.updateExploration((draft) => {
        const last = draft.locationHistory[draft.locationHistory.length - 1];
        if (last !== currentLoc.id) {
          draft.locationHistory.push(currentLoc.id);
          if (draft.locationHistory.length > MAX_HISTORY_LENGTH) {
            draft.locationHistory.shift();
          }
        }
      });
    }

    this._recordUnlockedLocation(targetLocationId);
    this._stateManager.setCurrentLocation(targetLocationId);
    this._markLocationDiscoveredAndVisited(targetLocationId);
    this.syncExplorationProgress();

    this._eventBus.emit(EVENTS.LOCATION_ENTERED, {
      fromLocationId: currentLoc?.id || null,
      locationId: targetLoc.id,
      location: targetLoc
    });

    return {
      ok: true,
      location: targetLoc,
      fromLocationId: currentLoc?.id || null
    };
  }

  /**
   * Kembali ke lokasi sebelumnya dalam sejarah pergerakan tanpa gelung tidak terhingga.
   */
  goBackToPreviousLocation() {
    const history = [...(this._stateManager.getSection("exploration").locationHistory || [])];
    const currentLoc = this.getCurrentLocation();

    while (history.length > 0) {
      const prevId = history.pop();
      if (!prevId || prevId === currentLoc?.id) continue;

      const access = this.evaluateLocationAccess(prevId);
      const isConnected = !currentLoc || currentLoc.connections.includes(prevId);

      if (isConnected && access.canEnter) {
        this._stateManager.updateExploration((draft) => {
          draft.locationHistory = history;
        });
        return this.moveTo(prevId, { recordHistory: false });
      }
    }

    return {
      ok: false,
      reason: "no_previous_location",
      message: "Tiada lokasi sebelumnya untuk dikembali."
    };
  }

  canGoBack() {
    const history = this._stateManager.getSection("exploration").locationHistory || [];
    const currentLoc = this.getCurrentLocation();
    if (history.length === 0 || !currentLoc) return false;
    const prevId = history[history.length - 1];
    return prevId !== currentLoc.id
      && currentLoc.connections.includes(prevId)
      && this.evaluateLocationAccess(prevId).canEnter;
  }

  /**
   * Player Freedom: Pemain boleh menolak atau mengabaikan kemasukan ke sesuatu kawasan.
   * @param {string} locationId
   * @param {string} [reason]
   */
  refuseLocation(locationId, reason = "Pemain memilih untuk tidak memasuki kawasan ini.") {
    const loc = this._locationFoundation.getLocation(locationId);
    if (!loc) {
      return { ok: false, reason: "location_not_found" };
    }

    this._stateManager.updateExploration((draft) => {
      if (!draft.refusedLocations.includes(locationId)) {
        draft.refusedLocations.push(locationId);
      }
      draft.explorationDecisions.push({
        id: `refuse_${locationId}`,
        type: "refuse_location",
        locationId,
        reason,
        timestamp: new Date().toISOString()
      });
    });

    this._playerFreedom?.recordAction({
      id: `refused_location_${locationId}`,
      type: "exploration_refusal",
      targetId: locationId,
      summary: `Memilih untuk tidak memasuki ${loc.name}.`
    });

    this._eventBus.emit(EVENTS.LOCATION_REFUSED, {
      locationId,
      locationName: loc.name,
      reason
    });
    this.syncExplorationProgress();

    return {
      ok: true,
      locationId,
      message: `Kau memilih untuk tidak memasuki ${loc.name} buat masa ini.`
    };
  }

  _recordUnlockedLocation(locationId) {
    this._stateManager.updateExploration((draft) => {
      if (!draft.unlockedLocations.includes(locationId)) {
        draft.unlockedLocations.push(locationId);
      }
      if (!draft.discoveredLocations.includes(locationId)) {
        draft.discoveredLocations.push(locationId);
      }
    });
  }

  _markLocationDiscoveredAndVisited(locationId) {
    const loc = this._locationFoundation.getLocation(locationId);
    if (!loc) return;

    this._stateManager.updateExploration((draft) => {
      if (!draft.discoveredLocations.includes(locationId)) {
        draft.discoveredLocations.push(locationId);
      }
      if (!draft.visitedLocations.includes(locationId)) {
        draft.visitedLocations.push(locationId);
      }
      // Lokasi bersambung bukan rahsia dianggap ditemui pada peta laluan
      for (const connId of loc.connections) {
        const conn = this._locationFoundation.getLocation(connId);
        if (conn && conn.category !== "secret" && !draft.discoveredLocations.includes(connId)) {
          draft.discoveredLocations.push(connId);
        }
      }
    });
  }

  /**
   * Mengira dan menyegerakkan kemajuan penerokaan (Utama / Pilihan / Rahsia).
   * Tidak memaksa pemain mencapai 100% untuk menamatkan cerita utama.
   */
  getExplorationProgress() {
    const allLocations = this._locationFoundation.getAllLocations();
    const exp = this._stateManager.getSection("exploration");
    const visited = exp.visitedLocations || [];
    const inspected = exp.inspectedObjects || [];

    const mainLocs = allLocations.filter((l) => l.classification === "main_story");
    const optLocs = allLocations.filter((l) => l.classification === "optional");
    const secretLocs = allLocations.filter((l) => l.classification === "secret");

    const allObjects = allLocations.flatMap((l) => (Array.isArray(l.objects) ? l.objects : []));
    const mainObjs = allObjects.filter((o) => o.classification === "main");
    const optObjs = allObjects.filter((o) => o.classification === "optional");
    const secretObjs = allObjects.filter((o) => o.classification === "secret");

    const mainLocVisited = mainLocs.filter((l) => visited.includes(l.id)).length;
    const optLocVisited = optLocs.filter((l) => visited.includes(l.id)).length;
    const secretLocVisited = secretLocs.filter((l) => visited.includes(l.id)).length;

    const mainObjDone = mainObjs.filter((o) => inspected.includes(o.id)).length;
    const optObjDone = optObjs.filter((o) => inspected.includes(o.id)).length;
    const secretObjDone = secretObjs.filter((o) => inspected.includes(o.id)).length;

    const totalTrackable = allLocations.length + allObjects.length;
    const completedTrackable = visited.length + inspected.length;
    const overallPercent = totalTrackable > 0
      ? Math.min(100, Math.round((completedTrackable / totalTrackable) * 100))
      : 0;

    return {
      mainStory: {
        locationsVisited: mainLocVisited,
        locationsTotal: mainLocs.length,
        objectsInspected: mainObjDone,
        objectsTotal: mainObjs.length
      },
      optional: {
        locationsVisited: optLocVisited,
        locationsTotal: optLocs.length,
        objectsInspected: optObjDone,
        objectsTotal: optObjs.length,
        refusedLocationsCount: (exp.refusedLocations || []).length
      },
      secret: {
        locationsFound: secretLocVisited,
        locationsTotal: secretLocs.length,
        objectsFound: secretObjDone,
        objectsTotal: secretObjs.length
      },
      totals: {
        locationsDiscovered: (exp.discoveredLocations || []).length,
        locationsVisited: visited.length,
        locationsTotal: allLocations.length,
        areasUnlocked: (exp.unlockedLocations || []).length,
        objectsInspected: inspected.length,
        objectsTotal: allObjects.length,
        documentsRead: (exp.documentsRead || []).length,
        itemsDiscovered: (exp.itemsDiscovered || []).length,
        evidenceDiscovered: (exp.evidenceDiscovered || []).length,
        overallPercent
      }
    };
  }

  syncExplorationProgress() {
    const progress = this.getExplorationProgress();
    this._stateManager.updatePlayerStatus({
      explorationProgress: progress.totals.overallPercent
    });
    this._eventBus.emit(EVENTS.EXPLORATION_UPDATED, progress);
    return progress;
  }
}
