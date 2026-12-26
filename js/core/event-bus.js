/**
 * BLOK C — Sistem Komunikasi Event Teras (Phase 01 / Milestone 02 & 04)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Membolehkan modul berkomunikasi secara terpisah (decoupled pub/sub)
 * tanpa bergantung secara langsung kepada implementasi modul lain.
 */

export const EVENTS = Object.freeze({
  APP_BOOT_START: "app:boot:start",
  CONFIG_LOADED: "config:loaded",
  MODULE_REGISTERED: "module:registered",
  MODULE_INITIALIZED: "module:initialized",
  ENGINE_READY: "engine:ready",
  ENGINE_ERROR: "engine:error",
  STATE_INITIALIZED: "state:initialized",
  STATE_CHANGED: "state:changed",
  LOCATION_CHANGED: "location:changed",
  CHAPTER_CHANGED: "chapter:changed",
  FLAG_CHANGED: "story:flag:changed",
  RELATIONSHIP_CHANGED: "relationship:changed",
  DIALOGUE_STARTED: "dialogue:started",
  DIALOGUE_LINE: "dialogue:line",
  DIALOGUE_CHOICES: "dialogue:choices",
  CHOICE_SELECTED: "dialogue:choice:selected",
  DIALOGUE_ENDED: "dialogue:ended",
  CHAPTER_UNLOCKED: "chapter:unlocked",
  CHAPTER_COMPLETED: "chapter:completed",
  PARANORMAL_CUE: "paranormal:cue",
  MAJOR_CHOICE_RECORDED: "freedom:choice:recorded",
  PLAYER_ACTION_RECORDED: "freedom:action:recorded",
  ROUTE_CHANGED: "freedom:route:changed",
  BRANCH_CLOSED: "freedom:branch:closed",
  OPTIONAL_OBJECTIVE_UPDATED: "freedom:objective:updated",
  TRAIT_UPDATED: "freedom:trait:updated",
  CONSEQUENCE_SCHEDULED: "consequence:scheduled",
  CONSEQUENCE_TRIGGERED: "consequence:triggered",
  LOCATION_ENTERED: "exploration:location:entered",
  LOCATION_UNLOCKED: "exploration:location:unlocked",
  LOCATION_REFUSED: "exploration:location:refused",
  OBJECT_INTERACTED: "exploration:object:interacted",
  ITEM_ACQUIRED: "inventory:item:acquired",
  ITEM_REMOVED: "inventory:item:removed",
  ITEM_USED: "inventory:item:used",
  INVENTORY_UPDATED: "inventory:updated",
  EVIDENCE_DISCOVERED: "evidence:discovered",
  JOURNAL_UPDATED: "journal:updated",
  EXPLORATION_UPDATED: "exploration:updated",
  PLAYER_STATUS_CHANGED: "player:status:changed",
  FEAR_CHANGED: "horror:fear:changed",
  FEAR_LEVEL_CHANGED: "horror:fear:level:changed",
  PARANORMAL_EVENT_TRIGGERED: "horror:event:triggered",
  PARANORMAL_EVENT_RESOLVED: "horror:event:resolved",
  ATMOSPHERE_CHANGED: "horror:atmosphere:changed",
  JUMPSCARE_TRIGGERED: "horror:jumpscare:triggered",
  SETTINGS_LOADED: "settings:loaded",
  SETTINGS_CHANGED: "settings:changed",
  SETTINGS_RESET: "settings:reset",
  SCREEN_CHANGED: "ui:screen:changed",
  NEW_GAME_STARTED: "game:new:started",
  SAVE_CREATED: "game:save:created",
  AUTOSAVE_TRIGGERED: "game:save:autosave",
  SAVE_LOADED: "game:save:loaded",
  SAVE_DELETED: "game:save:deleted",
  SAVE_ERROR: "game:save:error",
  ENDING_EVALUATED: "ending:evaluated",
  ENDING_UNLOCKED: "ending:unlocked",
  ENDING_VIEWED: "ending:viewed"
});

export class EventBus {
  /**
   * @param {{ onListenerError?: (error: Error, meta: object) => void }} [options]
   */
  constructor(options = {}) {
    this._listeners = new Map();
    this._onListenerError = typeof options.onListenerError === "function"
      ? options.onListenerError
      : null;
  }

  /**
   * Tetapkan pengendali ralat apabila listener mengalami kegagalan.
   * @param {(error: Error, meta: object) => void} callback
   */
  setErrorCallback(callback) {
    this._onListenerError = typeof callback === "function" ? callback : null;
  }

  /**
   * Daftarkan pendengar bagi sesuatu nama event.
   * @param {string} eventName
   * @param {Function} handler
   * @param {{ once?: boolean }} [options]
   * @returns {() => void} Fungsi untuk nyahdaftar pendengar.
   */
  on(eventName, handler, options = {}) {
    if (typeof eventName !== "string" || eventName.trim() === "") {
      throw new TypeError("Nama event mestilah rentetan teks yang sah.");
    }

    if (typeof handler !== "function") {
      throw new TypeError(`Pengendali bagi event '${eventName}' mestilah fungsi.`);
    }

    if (!this._listeners.has(eventName)) {
      this._listeners.set(eventName, new Set());
    }

    const entry = {
      handler,
      once: Boolean(options.once)
    };

    this._listeners.get(eventName).add(entry);

    return () => {
      const group = this._listeners.get(eventName);
      if (!group) return;
      group.delete(entry);
      if (group.size === 0) {
        this._listeners.delete(eventName);
      }
    };
  }

  /**
   * Daftarkan pendengar yang hanya dijalankan sekali.
   * @param {string} eventName
   * @param {Function} handler
   * @returns {() => void}
   */
  once(eventName, handler) {
    return this.on(eventName, handler, { once: true });
  }

  /**
   * Nyahdaftar pendengar berdasarkan nama event dan rujukan fungsi.
   * @param {string} eventName
   * @param {Function} handler
   */
  off(eventName, handler) {
    const group = this._listeners.get(eventName);
    if (!group) return;

    for (const entry of group) {
      if (entry.handler === handler) {
        group.delete(entry);
      }
    }

    if (group.size === 0) {
      this._listeners.delete(eventName);
    }
  }

  /**
   * Hantar event kepada semua pendengar berdaftar.
   * Ralat pada satu pendengar diasingkan supaya tidak mengganggu modul lain.
   * @param {string} eventName
   * @param {*} [payload]
   * @returns {number} Bilangan pendengar yang dipanggil.
   */
  emit(eventName, payload = undefined) {
    if (typeof eventName !== "string" || eventName.trim() === "") {
      throw new TypeError("Nama event mestilah rentetan teks yang sah.");
    }

    const group = this._listeners.get(eventName);
    if (!group || group.size === 0) {
      return 0;
    }

    const snapshot = Array.from(group);
    let invoked = 0;

    for (const entry of snapshot) {
      if (entry.once) {
        group.delete(entry);
      }

      try {
        entry.handler(payload, eventName);
        invoked += 1;
      } catch (error) {
        if (this._onListenerError) {
          this._onListenerError(error, { eventName, payload });
        } else {
          console.error(`[EventBus] Ralat pada pendengar '${eventName}':`, error);
        }
      }
    }

    if (group.size === 0) {
      this._listeners.delete(eventName);
    }

    return invoked;
  }

  hasListeners(eventName) {
    const group = this._listeners.get(eventName);
    return Boolean(group && group.size > 0);
  }

  listenerCount(eventName) {
    const group = this._listeners.get(eventName);
    return group ? group.size : 0;
  }

  getRegisteredEvents() {
    return Array.from(this._listeners.keys());
  }

  clear(eventName) {
    if (typeof eventName === "string") {
      this._listeners.delete(eventName);
      return;
    }
    this._listeners.clear();
  }
}
