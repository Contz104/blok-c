/**
 * BLOK C — Asas Sistem Lokasi (Phase 01 / Milestone 04D)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memuatkan, mengesahkan dan mengurus struktur data asas lokasi.
 * Antaramuka penerokaan penuh akan dibangunkan pada Phase 04.
 */

export class LocationFoundation {
  /**
   * @param {{ config: object, stateManager: import("../core/state-manager.js").StateManager }} options
   */
  constructor({ config, stateManager }) {
    this._config = config;
    this._stateManager = stateManager;
    this._locations = new Map();
    this._schemaVersion = null;
    this._loaded = false;
  }

  async init() {
    const dataPath = this._config.environment.dataPaths.locations;
    const response = await fetch(dataPath, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(`Gagal memuatkan data lokasi (${dataPath}): HTTP ${response.status}`);
    }

    const payload = await response.json();
    this._loadFromPayload(payload);

    const initialLocationId = this._config.gameplay.initialLocationId;
    if (!this._locations.has(initialLocationId)) {
      throw new Error(`Lokasi permulaan '${initialLocationId}' tiada dalam locations.json.`);
    }

    this._stateManager.setCurrentLocation(initialLocationId);
    this._loaded = true;
    return this.getAllLocations();
  }

  _loadFromPayload(payload) {
    if (!payload || !Array.isArray(payload.locations) || payload.locations.length === 0) {
      throw new Error("Format fail locations.json tidak sah atau kosong.");
    }

    this._locations.clear();
    this._schemaVersion = payload.schemaVersion ?? 1;

    for (const loc of payload.locations) {
      if (!loc || typeof loc.id !== "string" || typeof loc.name !== "string") {
        throw new Error("Rekod lokasi dalam locations.json mesti mempunyai 'id' dan 'name'.");
      }

      if (!Array.isArray(loc.connections)) {
        throw new Error(`Lokasi '${loc.id}' mesti mempunyai senarai 'connections'.`);
      }

      if (this._locations.has(loc.id)) {
        throw new Error(`ID lokasi bertindih dikesan: '${loc.id}'.`);
      }

      this._locations.set(loc.id, Object.freeze({
        ...loc,
        connections: Object.freeze([...loc.connections]),
        tags: Object.freeze(Array.isArray(loc.tags) ? [...loc.tags] : [])
      }));
    }

    // Semak integriti sambungan lokasi
    for (const loc of this._locations.values()) {
      for (const targetId of loc.connections) {
        if (!this._locations.has(targetId)) {
          throw new Error(`Lokasi '${loc.id}' merujuk sambungan tidak wujud: '${targetId}'.`);
        }
      }
    }
  }

  isLoaded() {
    return this._loaded;
  }

  getSchemaVersion() {
    return this._schemaVersion;
  }

  getLocation(locationId) {
    return this._locations.get(locationId) ?? null;
  }

  getAllLocations() {
    return Array.from(this._locations.values());
  }

  getMainLocations() {
    return this.getAllLocations().filter((loc) => loc.category === "main");
  }

  getCurrentLocation() {
    const currentId = this._stateManager.getSection("currentLocation");
    return this.getLocation(currentId);
  }

  getConnectedLocations(locationId) {
    const loc = this.getLocation(locationId);
    if (!loc) return [];
    return loc.connections
      .map((id) => this.getLocation(id))
      .filter(Boolean);
  }

  setCurrentLocation(locationId) {
    if (!this._locations.has(locationId)) {
      throw new Error(`Lokasi '${locationId}' tidak ditemui.`);
    }
    this._stateManager.setCurrentLocation(locationId);
    return this.getLocation(locationId);
  }
}
