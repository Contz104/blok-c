/**
 * BLOK C — Registri Modul Teras (Phase 01 / Milestone 02)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus pendaftaran, pengesahan kebergantungan dan kitaran hayat
 * semua modul permainan supaya setiap sistem boleh berkembang secara berasingan.
 */

import { EVENTS } from "./event-bus.js";

export class ModuleRegistry {
  /**
   * @param {{ eventBus?: import("./event-bus.js").EventBus }} [options]
   */
  constructor(options = {}) {
    this._modules = new Map();
    this._eventBus = options.eventBus ?? null;
  }

  /**
   * Daftarkan modul baharu ke dalam registri.
   * @param {string} name
   * @param {object} instance
   * @param {{ dependencies?: string[] }} [options]
   */
  register(name, instance, options = {}) {
    if (typeof name !== "string" || name.trim() === "") {
      throw new TypeError("Nama modul mestilah rentetan teks yang sah.");
    }

    if (!instance || typeof instance !== "object") {
      throw new TypeError(`Instans modul '${name}' mestilah objek yang sah.`);
    }

    if (this._modules.has(name)) {
      throw new Error(`Modul '${name}' telah pun didaftarkan.`);
    }

    const dependencies = Array.isArray(options.dependencies)
      ? [...options.dependencies]
      : [];

    this._modules.set(name, {
      name,
      instance,
      dependencies,
      initialized: false
    });

    if (this._eventBus) {
      this._eventBus.emit(EVENTS.MODULE_REGISTERED, { name, dependencies });
    }

    return instance;
  }

  /**
   * Dapatkan instans modul berdasarkan nama.
   * @param {string} name
   */
  get(name) {
    const entry = this._modules.get(name);
    if (!entry) {
      throw new Error(`Modul '${name}' tidak ditemui dalam registri.`);
    }
    return entry.instance;
  }

  has(name) {
    return this._modules.has(name);
  }

  list() {
    return Array.from(this._modules.keys());
  }

  isInitialized(name) {
    const entry = this._modules.get(name);
    return Boolean(entry && entry.initialized);
  }

  /**
   * Memulakan semua modul mengikut urutan kebergantungan yang sah.
   * @param {object} context
   * @returns {Promise<string[]>} Senarai modul yang berjaya dimulakan.
   */
  async initializeAll(context = {}) {
    const orderedNames = this._resolveOrder();
    const initializedNames = [];

    for (const name of orderedNames) {
      const entry = this._modules.get(name);
      if (entry.initialized) {
        continue;
      }

      if (typeof entry.instance.init === "function") {
        await entry.instance.init(context);
      }

      entry.initialized = true;
      initializedNames.push(name);

      if (this._eventBus) {
        this._eventBus.emit(EVENTS.MODULE_INITIALIZED, { name });
      }
    }

    return initializedNames;
  }

  /**
   * Menyusun urutan pemulaan modul berdasarkan kebergantungan serta mengesan kitaran.
   * @returns {string[]}
   */
  _resolveOrder() {
    const visited = new Set();
    const visiting = new Set();
    const order = [];

    const visit = (name) => {
      if (visited.has(name)) return;
      if (visiting.has(name)) {
        throw new Error(`Kebergantungan kitaran dikesan melibatkan modul '${name}'.`);
      }

      const entry = this._modules.get(name);
      if (!entry) {
        throw new Error(`Kebergantungan modul '${name}' tidak didaftarkan.`);
      }

      visiting.add(name);
      for (const dep of entry.dependencies) {
        if (!this._modules.has(dep)) {
          throw new Error(`Modul '${name}' memerlukan modul '${dep}' yang belum didaftarkan.`);
        }
        visit(dep);
      }
      visiting.delete(name);
      visited.add(name);
      order.push(name);
    };

    for (const name of this._modules.keys()) {
      visit(name);
    }

    return order;
  }
}
