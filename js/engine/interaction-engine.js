/**
 * BLOK C — Enjin Interaksi Objek Persekitaran (Phase 04 / Milestone 03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Menyokong tindakan Inspect, Read, Take, Use, Open, Unlock, Investigate dan Talk
 * dengan kemas kini state objek, pencegahan duplikasi item/bukti, pengesahan item sah/tidak sah,
 * dan integrasi penuh dengan ConsequenceSystem serta ExplorationEngine.
 */

import { EVENTS } from "../core/event-bus.js";
import { evaluateConditions } from "./condition-evaluator.js";

export const INTERACTION_TYPES = Object.freeze([
  "inspect",
  "read",
  "take",
  "use",
  "open",
  "unlock",
  "investigate",
  "talk"
]);

export class InteractionEngine {
  /**
   * @param {{ eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager, locationFoundation: import("./location-foundation.js").LocationFoundation, storyFoundation: import("./story-foundation.js").StoryFoundation, explorationEngine: import("./exploration-engine.js").ExplorationEngine, consequenceSystem: import("../systems/consequence-system.js").ConsequenceSystem }} options
   */
  constructor({
    eventBus,
    stateManager,
    locationFoundation,
    storyFoundation,
    explorationEngine,
    consequenceSystem,
    inventorySystem = null,
    evidenceSystem = null,
    inspectionRng = null
  }) {
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._locationFoundation = locationFoundation;
    this._storyFoundation = storyFoundation;
    this._explorationEngine = explorationEngine;
    this._consequenceSystem = consequenceSystem;
    this._inventorySystem = inventorySystem;
    this._evidenceSystem = evidenceSystem;
    this._inspectionRng = inspectionRng;
  }

  bindInspectionRng(inspectionRng) {
    this._inspectionRng = inspectionRng;
  }

  init() {
    return true;
  }

  /**
   * Memulangkan senarai objek interaktif bagi lokasi semasa bersama tindakan yang sah.
   * @param {string} [locationId]
   */
  getObjectsAtLocation(locationId = this._stateManager.getSection("currentLocation")) {
    const loc = this._locationFoundation.getLocation(locationId);
    if (!loc || !Array.isArray(loc.objects)) return [];

    const state = this._stateManager.getState();
    const exp = state.exploration || {};
    const context = {
      state,
      chapters: this._storyFoundation.getAllChapters()
    };

    return loc.objects
      .filter((obj) => !obj.conditions || evaluateConditions(obj.conditions, context))
      .map((obj) => {
        const currentState = exp.objectStates?.[obj.id] || obj.initialState || "normal";
        const availableActions = (Array.isArray(obj.actions) ? obj.actions : [])
          .filter((act) => {
            if (Array.isArray(act.requiredStates) && !act.requiredStates.includes(currentState)) {
              return false;
            }
            if (act.conditions && !evaluateConditions(act.conditions, context)) {
              return false;
            }
            return true;
          })
          .map((act) => ({
            type: act.type,
            label: act.label || act.type,
            requiredItem: act.requiredItem || null,
            hasRequiredItem: act.requiredItem
              ? this._stateManager.hasInventoryItem(act.requiredItem)
              : true
          }));

        return {
          id: obj.id,
          name: obj.name,
          description: obj.description,
          classification: obj.classification || "optional",
          currentState,
          inspected: (exp.inspectedObjects || []).includes(obj.id),
          availableActions
        };
      });
  }

  /**
   * Melaksanakan interaksi pemain ke atas objek di lokasi semasa.
   * @param {string} objectId
   * @param {string} actionType
   * @param {{ itemId?: string }} [options]
   */
  interact(objectId, actionType, options = {}) {
    const currentLocId = this._stateManager.getSection("currentLocation");
    const loc = this._locationFoundation.getLocation(currentLocId);

    if (!loc || !Array.isArray(loc.objects)) {
      return { ok: false, reason: "no_location", message: "Lokasi semasa tidak sah." };
    }

    const obj = loc.objects.find((entry) => entry.id === objectId);
    if (!obj) {
      return {
        ok: false,
        reason: "object_not_in_location",
        message: "Objek tersebut tiada di lokasi ini."
      };
    }

    const state = this._stateManager.getState();
    const visitedLocations = Array.isArray(state.exploration?.visitedLocations)
      ? state.exploration.visitedLocations
      : [];
    if (!visitedLocations.includes(currentLocId)) {
      return {
        ok: false,
        reason: "location_not_visited",
        message: "Kau belum memasuki kawasan ini untuk memeriksa objeknya."
      };
    }

    const currentState = state.exploration?.objectStates?.[obj.id] || obj.initialState || "normal";
    const context = {
      state,
      chapters: this._storyFoundation.getAllChapters()
    };

    const action = (Array.isArray(obj.actions) ? obj.actions : []).find((act) => {
      if (act.type !== actionType) return false;
      if (Array.isArray(act.requiredStates) && !act.requiredStates.includes(currentState)) return false;
      if (act.conditions && !evaluateConditions(act.conditions, context)) return false;
      return true;
    });

    if (!action) {
      return {
        ok: false,
        reason: "action_unavailable",
        message: "Tindakan itu tidak lagi tersedia pada objek ini."
      };
    }

    // Semakan penggunaan item (Use / Unlock)
    if (action.requiredItem) {
      if (options.itemId && options.itemId !== action.requiredItem) {
        return {
          ok: false,
          reason: "invalid_item",
          message: action.invalidItemMessage || "Item tersebut tidak sesuai digunakan di sini."
        };
      }

      const itemToCheck = options.itemId || action.requiredItem;
      if (!this._stateManager.hasInventoryItem(itemToCheck)) {
        return {
          ok: false,
          reason: "missing_item",
          requiredItem: action.requiredItem,
          message: action.invalidItemMessage || "Kau belum mempunyai item yang diperlukan untuk tindakan ini."
        };
      }
    }

    // Selesaikan varian bersyarat jika ada (contoh: bercakap dengan Farid)
    let resolvedAction = action;
    if (Array.isArray(action.variants) && action.variants.length > 0) {
      const matched = action.variants.find((v) => !v.conditions || evaluateConditions(v.conditions, context));
      if (matched) {
        resolvedAction = { ...action, ...matched };
      }
    }

    const feedback = [];
    const nextState = resolvedAction.nextState || currentState;

    // Kemas kini rekod penerokaan & state objek
    this._stateManager.updateExploration((draft) => {
      if (!draft.inspectedObjects.includes(obj.id)) {
        draft.inspectedObjects.push(obj.id);
      }
      if (actionType === "read" && !draft.documentsRead.includes(obj.id)) {
        draft.documentsRead.push(obj.id);
      }
      if (nextState !== currentState) {
        draft.objectStates[obj.id] = nextState;
      }
    });

    // Tambah item unik melalui InventorySystem (tanpa duplikasi)
    let itemAdded = null;
    if (resolvedAction.item) {
      if (this._inventorySystem) {
        const invRes = this._inventorySystem.addItem(resolvedAction.item, {
          locationId: currentLocId,
          chapterId: state.currentChapter
        });
        if (invRes.added) {
          itemAdded = invRes.item;
          feedback.push(`Item diperoleh: ${invRes.item.name}`);
        }
      } else {
        const added = this._stateManager.addInventoryItem(resolvedAction.item);
        if (added) {
          itemAdded = resolvedAction.item;
          this._stateManager.updateExploration((draft) => {
            if (!draft.itemsDiscovered.includes(resolvedAction.item.id)) {
              draft.itemsDiscovered.push(resolvedAction.item.id);
            }
          });
          feedback.push(`Item diperoleh: ${resolvedAction.item.name}`);
          this._eventBus.emit(EVENTS.ITEM_ACQUIRED, {
            item: resolvedAction.item,
            locationId: currentLocId,
            objectId: obj.id
          });
        }
      }
    }

    // Tambah bukti unik melalui EvidenceSystem (tanpa duplikasi)
    let evidenceAdded = null;
    if (resolvedAction.evidence) {
      if (this._evidenceSystem) {
        const evRes = this._evidenceSystem.collectEvidence(resolvedAction.evidence, {
          locationId: currentLocId,
          chapterId: state.currentChapter,
          method: `${resolvedAction.label || actionType}: ${obj.name}`
        });
        if (evRes.added) {
          evidenceAdded = evRes.evidence;
          feedback.push(`Bukti baharu ditemui: ${evRes.evidence.name}`);
        }
      } else {
        const added = this._stateManager.addEvidence({
          ...resolvedAction.evidence,
          locationId: currentLocId,
          chapterId: state.currentChapter
        });
        if (added) {
          evidenceAdded = resolvedAction.evidence;
          this._stateManager.updateExploration((draft) => {
            if (!draft.evidenceDiscovered.includes(resolvedAction.evidence.id)) {
              draft.evidenceDiscovered.push(resolvedAction.evidence.id);
            }
          });
          feedback.push(`Bukti baharu ditemui: ${resolvedAction.evidence.name}`);
          this._eventBus.emit(EVENTS.EVIDENCE_DISCOVERED, {
            evidence: resolvedAction.evidence,
            locationId: currentLocId,
            objectId: obj.id
          });
        }
      }
    }

    // Laksanakan kesan cerita sekali sahaja melalui ConsequenceSystem
    if (resolvedAction.effects && this._consequenceSystem) {
      const effectKey = `object:${obj.id}:${actionType}`;
      const conseqFeedback = this._consequenceSystem.applyImmediateEffects(effectKey, resolvedAction.effects);
      feedback.push(...conseqFeedback);
    }

    this._explorationEngine.syncExplorationProgress();

    // Lancarkan kejadian rawak (RNG) menyeronokkan/seram untuk tindakan Periksa / Siasat / Buka
    const rngOutcome = this._inspectionRng
      ? this._inspectionRng.rollForInteraction({
        actionType,
        locationId: currentLocId,
        objectId: obj.id
      })
      : null;

    const result = {
      ok: true,
      objectId: obj.id,
      objectName: obj.name,
      actionType,
      actionLabel: resolvedAction.label || actionType,
      previousState: currentState,
      currentState: nextState,
      text: resolvedAction.resultText || obj.description,
      documentTitle: resolvedAction.documentTitle || null,
      documentContent: resolvedAction.documentContent || null,
      itemAdded,
      evidenceAdded,
      feedback,
      rngOutcome
    };

    this._eventBus.emit(EVENTS.OBJECT_INTERACTED, result);
    return result;
  }
}
