/**
 * BLOK C — Sistem Simpanan, Autosave, Muatkan & Sambung (Phase 08 / Milestone 01–03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus seni bina simpanan berpusat berasaskan LocalStorage:
 * - Penyimpanan lengkap state permainan (pemain, cerita, hubungan, penerokaan,
 *   inventori, bukti, peristiwa seram, status ending, tetapan, dan masa bermain sebenar).
 * - Pengesahan fail simpanan, versi format & laluan migrasi selamat.
 * - Autosave terkawal pada checkpoint sah serta simpanan manual (3 slot) dengan
 *   pengesahan tindih dan pengesahan padam.
 * - Sokongan ruang nama ujian terasing supaya data pemain sebenar tidak terjejas.
 */

import { GAME_CONFIG } from "../core/config.js";
import { EVENTS } from "../core/event-bus.js";
import { ERROR_SEVERITY } from "../core/error-handler.js";
import { GAME_STATES } from "../core/state-manager.js";

export const SAVE_SLOT_STATUS = Object.freeze({
  EMPTY: "empty",
  VALID: "valid",
  CORRUPT: "corrupt",
  INCOMPATIBLE: "incompatible"
});

const AUTOSAVE_LOCATION_COOLDOWN_MS = 2500;

export class SaveSystem {
  /**
   * @param {{
   *   config?: object,
   *   eventBus: import("../core/event-bus.js").EventBus,
   *   errorHandler?: import("../core/error-handler.js").ErrorHandler,
   *   stateManager: import("../core/state-manager.js").StateManager,
   *   settingsManager: import("../core/settings-manager.js").SettingsManager,
   *   storyFoundation: import("../engine/story-foundation.js").StoryFoundation,
   *   locationFoundation: import("../engine/location-foundation.js").LocationFoundation
   * }} options
   */
  constructor({
    config = GAME_CONFIG,
    eventBus,
    errorHandler = null,
    stateManager,
    settingsManager,
    storyFoundation,
    locationFoundation
  }) {
    this._config = config;
    this._eventBus = eventBus;
    this._errorHandler = errorHandler;
    this._stateManager = stateManager;
    this._settingsManager = settingsManager;
    this._storyFoundation = storyFoundation;
    this._locationFoundation = locationFoundation;

    // Perkhidmatan yang disuntik selepas inisialisasi untuk memulihkan sistem lain
    this._storyEngine = null;
    this._fearSystem = null;
    this._horrorAtmosphere = null;
    this._endingSystem = null;

    // Ruang nama storan boleh diubah untuk profil ujian terasing
    this._storagePrefixOverride = null;

    // Penjejakan masa bermain sebenar (tidak direka-reka)
    this._sessionStartMs = null;
    this._accumulatedPlaytimeSec = 0;

    // Kawalan kestabilan autosave & perubahan belum disimpan
    this._suspendAutosave = false;
    this._lastLocationAutosaveMs = 0;
    this._hasUnsavedChanges = false;
    this._lastAutosaveAt = null;
    this._boundEvents = false;
  }

  bindServices({ storyEngine = null, fearSystem = null, horrorAtmosphere = null, endingSystem = null } = {}) {
    this._storyEngine = storyEngine;
    this._fearSystem = fearSystem;
    this._horrorAtmosphere = horrorAtmosphere;
    this._endingSystem = endingSystem;
  }

  init() {
    if (!this._boundEvents) {
      this._bindCheckpointEvents();
      this._boundEvents = true;
    }
    return this.getAllSlotsSummary();
  }

  /**
   * Tetapkan awalan kunci storan terasing (khusus untuk ujian supaya fail pemain kekal selamat).
   * Hantar null untuk kembali kepada kunci rasmi.
   * @param {string|null} prefix
   */
  setStorageNamespace(prefix = null) {
    this._storagePrefixOverride = typeof prefix === "string" && prefix.trim() !== ""
      ? prefix.trim()
      : null;
  }

  getAutosaveKey() {
    return this._storagePrefixOverride
      ? `${this._storagePrefixOverride}autosave`
      : this._config.save.autosaveKey;
  }

  getManualSlotKey(slotNumber) {
    const num = Number(slotNumber);
    if (!Number.isInteger(num) || num < 1 || num > this._config.save.maxManualSlots) {
      throw new RangeError(`Nombor slot simpanan '${slotNumber}' di luar julat (1–${this._config.save.maxManualSlots}).`);
    }
    return this._storagePrefixOverride
      ? `${this._storagePrefixOverride}slot_${num}`
      : `${this._config.save.manualSlotPrefix}${num}`;
  }

  getSlotDefinitions() {
    const defs = [
      {
        key: this.getAutosaveKey(),
        slotNumber: 0,
        type: "autosave",
        label: "Simpanan Automatik"
      }
    ];
    for (let i = 1; i <= this._config.save.maxManualSlots; i += 1) {
      defs.push({
        key: this.getManualSlotKey(i),
        slotNumber: i,
        type: "manual",
        label: `Slot Simpanan ${i}`
      });
    }
    return defs;
  }

  isStorageAvailable() {
    if (typeof window === "undefined" || !window.localStorage) {
      return false;
    }
    try {
      const probe = "__blok_c_probe__";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      return true;
    } catch {
      return false;
    }
  }

  hasUnsavedChanges() {
    return this._hasUnsavedChanges;
  }

  getLastAutosaveAt() {
    return this._lastAutosaveAt;
  }

  getCurrentPlaytimeSeconds() {
    if (this._sessionStartMs === null) {
      return Math.max(0, Math.floor(this._accumulatedPlaytimeSec));
    }
    const elapsedSec = Math.max(0, Math.floor((Date.now() - this._sessionStartMs) / 1000));
    return Math.max(0, Math.floor(this._accumulatedPlaytimeSec + elapsedSec));
  }

  _startPlaytimeTracking(initialSeconds = 0) {
    this._accumulatedPlaytimeSec = Math.max(0, Math.floor(Number(initialSeconds) || 0));
    this._sessionStartMs = Date.now();
    this._stateManager.setPlaytimeSeconds(this._accumulatedPlaytimeSec);
  }

  _pausePlaytimeTracking() {
    if (this._sessionStartMs !== null) {
      this._accumulatedPlaytimeSec = this.getCurrentPlaytimeSeconds();
      this._sessionStartMs = null;
      this._stateManager.setPlaytimeSeconds(this._accumulatedPlaytimeSec);
    }
  }

  _bindCheckpointEvents() {
    this._eventBus.on(EVENTS.NEW_GAME_STARTED, () => {
      this._startPlaytimeTracking(0);
      this._hasUnsavedChanges = true;
      // Autosave awal sebaik sesi baharu stabil dimulakan
      this.autosave("new_game_started");
    });

    this._eventBus.on(EVENTS.STATE_CHANGED, ({ path } = {}) => {
      if (this._suspendAutosave) return;
      if (path === "gameState" || path === "settings" || path === "hydrateFromSave" || path === "reset") {
        return;
      }
      const state = this._stateManager.getState();
      if (state.gameState === GAME_STATES.PLAYING && state.player?.name) {
        this._hasUnsavedChanges = true;
      }
    });

    this._eventBus.on(EVENTS.CHAPTER_COMPLETED, ({ chapterId } = {}) => {
      this.autosave(`chapter_completed:${chapterId || "unknown"}`);
    });

    this._eventBus.on(EVENTS.MAJOR_CHOICE_RECORDED, ({ id } = {}) => {
      this.autosave(`major_choice:${id || "unknown"}`);
    });

    this._eventBus.on(EVENTS.EVIDENCE_DISCOVERED, ({ evidence } = {}) => {
      this.autosave(`evidence:${evidence?.id || "unknown"}`);
    });

    this._eventBus.on(EVENTS.LOCATION_UNLOCKED, ({ locationId } = {}) => {
      this.autosave(`location_unlocked:${locationId || "unknown"}`);
    });

    this._eventBus.on(EVENTS.LOCATION_ENTERED, ({ locationId } = {}) => {
      const now = Date.now();
      if (now - this._lastLocationAutosaveMs < AUTOSAVE_LOCATION_COOLDOWN_MS) {
        return;
      }
      const res = this.autosave(`location_entered:${locationId || "unknown"}`);
      if (res.ok) {
        this._lastLocationAutosaveMs = now;
      }
    });

    this._eventBus.on(EVENTS.ENDING_UNLOCKED, ({ endingId } = {}) => {
      this.autosave(`ending_unlocked:${endingId || "unknown"}`);
    });
  }

  /**
   * Menyemak sama ada keadaan permainan semasa selamat untuk disimpan.
   */
  canSaveCurrentState() {
    const state = this._stateManager.getState();
    if (!state || state.gameState === GAME_STATES.BOOTING || state.gameState === GAME_STATES.ERROR) {
      return { allowed: false, reason: "Enjin permainan belum stabil untuk disimpan." };
    }
    if (!state.player || typeof state.player.name !== "string" || state.player.name.trim() === "") {
      return { allowed: false, reason: "Tiada sesi permainan aktif untuk disimpan." };
    }
    if (!state.currentChapter || !state.currentLocation) {
      return { allowed: false, reason: "Maklumat chapter atau lokasi tidak lengkap." };
    }
    return { allowed: true };
  }

  /**
   * Membina paket data simpanan lengkap tanpa menyimpan state UI sementara.
   */
  buildSavePayload({ slotKey, slotType, slotLabel, reason = "manual", existingCreatedAt = null }) {
    const state = this._stateManager.getState();
    const nowIso = new Date().toISOString();
    const playtimeSeconds = this.getCurrentPlaytimeSeconds();
    this._stateManager.setPlaytimeSeconds(playtimeSeconds);

    const chapterObj = this._storyFoundation.getChapter(state.currentChapter);
    const locationObj = this._locationFoundation.getLocation(state.currentLocation);
    const endingCollection = this._endingSystem ? this._endingSystem.getCollectionSummary() : null;

    return {
      saveVersion: this._config.save.saveVersion,
      gameVersion: this._config.identity.version,
      project: this._config.identity.name,
      slotKey,
      slotType,
      slotLabel,
      checkpointReason: reason,
      createdAt: existingCreatedAt || nowIso,
      savedAt: nowIso,
      playtimeSeconds,

      // Data Pemain & Status
      player: { ...state.player },
      currentChapter: state.currentChapter,
      currentChapterCode: chapterObj?.code || state.currentChapter,
      currentChapterTitle: chapterObj?.title || "",
      currentLocation: state.currentLocation,
      currentLocationName: locationObj?.name || state.currentLocation,
      playerStatus: { ...state.playerStatus },

      // Data Cerita & Kebebasan Pemain
      storyFlags: { ...state.storyFlags },
      storyProgress: state.storyProgress,
      playerFreedom: state.playerFreedom,

      // Data Hubungan Watak
      friendRelationship: state.friendRelationship,

      // Data Penerokaan, Inventori & Bukti
      exploration: state.exploration,
      inventory: state.inventory,
      evidence: state.evidence,
      investigation: state.investigation,

      // Data Sistem Seram & Ending
      horror: state.horror,
      endingOutcome: state.endingOutcome || null,
      endingSummary: endingCollection,

      // Snapshot Tetapan semasa (tetapan kekal tetap diurus oleh SettingsManager)
      settings: this._settingsManager.getSettings(),
      meta: {
        createdAt: existingCreatedAt || state.meta?.createdAt || nowIso,
        lastUpdated: nowIso
      }
    };
  }

  /**
   * Mengesahkan dan menjalankan migrasi selamat bagi data simpanan dari LocalStorage.
   * Tidak menindih fail yang tidak serasi secara senyap.
   * @param {string} rawString
   */
  parseAndValidateRaw(rawString) {
    if (typeof rawString !== "string" || rawString.trim() === "") {
      return { status: SAVE_SLOT_STATUS.CORRUPT, valid: false, reason: "Fail simpanan kosong atau rosak." };
    }

    let parsed = null;
    try {
      parsed = JSON.parse(rawString);
    } catch {
      return { status: SAVE_SLOT_STATUS.CORRUPT, valid: false, reason: "Format JSON fail simpanan rosak dan tidak dapat dibaca." };
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { status: SAVE_SLOT_STATUS.CORRUPT, valid: false, reason: "Struktur data simpanan tidak sah." };
    }

    if (!Number.isInteger(parsed.saveVersion) || parsed.saveVersion < 1) {
      return { status: SAVE_SLOT_STATUS.CORRUPT, valid: false, reason: "Nombor versi simpanan tiada atau tidak sah." };
    }

    if (parsed.saveVersion > this._config.save.saveVersion) {
      return {
        status: SAVE_SLOT_STATUS.INCOMPATIBLE,
        valid: false,
        reason: `Fail simpanan menggunakan format versi v${parsed.saveVersion} yang lebih baharu daripada versi permainan semasa (v${this._config.save.saveVersion}).`
      };
    }

    if (!parsed.player || typeof parsed.player.name !== "string" || parsed.player.name.trim() === "") {
      return { status: SAVE_SLOT_STATUS.CORRUPT, valid: false, reason: "Maklumat nama protagonis tidak lengkap." };
    }

    if (typeof parsed.currentChapter !== "string" || parsed.currentChapter.trim() === "") {
      return { status: SAVE_SLOT_STATUS.CORRUPT, valid: false, reason: "Maklumat chapter semasa tidak lengkap." };
    }

    if (!this._storyFoundation.getChapter(parsed.currentChapter)) {
      return { status: SAVE_SLOT_STATUS.CORRUPT, valid: false, reason: `Chapter '${parsed.currentChapter}' tidak dikenali.` };
    }

    if (typeof parsed.currentLocation !== "string" || parsed.currentLocation.trim() === "") {
      return { status: SAVE_SLOT_STATUS.CORRUPT, valid: false, reason: "Maklumat lokasi semasa tidak lengkap." };
    }

    if (!this._locationFoundation.getLocation(parsed.currentLocation)) {
      return { status: SAVE_SLOT_STATUS.CORRUPT, valid: false, reason: `Lokasi '${parsed.currentLocation}' tidak dikenali.` };
    }

    const migrated = this.migrateSavePayload(parsed);
    return {
      status: SAVE_SLOT_STATUS.VALID,
      valid: true,
      data: migrated
    };
  }

  /**
   * Laluan migrasi selamat bagi menaik taraf struktur simpanan lama (contoh: format v1 asas Phase 02)
   * kepada struktur penuh Phase 08 tanpa mengubah data asal di storan secara senyap.
   * @param {object} payload
   */
  migrateSavePayload(payload) {
    const normalized = { ...payload };
    const fallbackTime = normalized.savedAt || normalized.meta?.lastUpdated || null;
    if (!normalized.createdAt) {
      normalized.createdAt = normalized.meta?.createdAt || fallbackTime;
    }
    if (!normalized.savedAt) {
      normalized.savedAt = fallbackTime;
    }
    if (!normalized.gameVersion) {
      normalized.gameVersion = this._config.identity.version;
    }
    if (!Number.isFinite(Number(normalized.playtimeSeconds))) {
      normalized.playtimeSeconds = null;
    }
    return normalized;
  }

  /**
   * Membaca status sebenar kesemua slot simpanan (Autosave + Slot Manual 1–3).
   */
  getAllSlotsSummary() {
    const storageAvailable = this.isStorageAvailable();
    const defs = this.getSlotDefinitions();

    if (!storageAvailable) {
      return {
        storageAvailable: false,
        slots: defs.map((d) => ({ ...d, status: SAVE_SLOT_STATUS.EMPTY, data: null })),
        validSaves: [],
        corruptSlots: []
      };
    }

    const slots = [];
    const validSaves = [];
    const corruptSlots = [];

    for (const def of defs) {
      let raw = null;
      try {
        raw = window.localStorage.getItem(def.key);
      } catch (error) {
        this._reportError(error, "SAVE_READ_FAILED", "Gagal membaca data daripada LocalStorage.");
        continue;
      }

      if (raw === null) {
        slots.push({
          ...def,
          status: SAVE_SLOT_STATUS.EMPTY,
          data: null
        });
        continue;
      }

      const check = this.parseAndValidateRaw(raw);
      if (check.valid) {
        const d = check.data;
        const chapterObj = this._storyFoundation.getChapter(d.currentChapter);
        const locationObj = this._locationFoundation.getLocation(d.currentLocation);
        const entry = {
          ...def,
          status: SAVE_SLOT_STATUS.VALID,
          playerName: d.player.name.trim(),
          chapterId: d.currentChapter,
          chapterCode: chapterObj?.code || d.currentChapter,
          chapterTitle: chapterObj?.title || "",
          locationId: d.currentLocation,
          locationName: locationObj?.name || d.currentLocation,
          createdAt: d.createdAt,
          savedAt: d.savedAt,
          saveVersion: d.saveVersion,
          gameVersion: d.gameVersion,
          playtimeSeconds: Number.isFinite(d.playtimeSeconds) ? d.playtimeSeconds : null,
          evidenceCount: Array.isArray(d.evidence) ? d.evidence.length : 0,
          endingOutcome: d.endingOutcome || null,
          data: d
        };
        slots.push(entry);
        validSaves.push(entry);
      } else {
        const badEntry = {
          ...def,
          status: check.status,
          reason: check.reason,
          data: null
        };
        slots.push(badEntry);
        corruptSlots.push(badEntry);
      }
    }

    validSaves.sort((a, b) => {
      const tA = a.savedAt ? Date.parse(a.savedAt) || 0 : 0;
      const tB = b.savedAt ? Date.parse(b.savedAt) || 0 : 0;
      return tB - tA;
    });

    return {
      storageAvailable: true,
      slots,
      validSaves,
      corruptSlots
    };
  }

  hasValidSave() {
    return this.getAllSlotsSummary().validSaves.length > 0;
  }

  getLatestValidSave() {
    return this.getAllSlotsSummary().validSaves[0] ?? null;
  }

  getSlotSummary(slotKey) {
    return this.getAllSlotsSummary().slots.find((s) => s.key === slotKey) ?? null;
  }

  /**
   * Menyimpan secara automatik pada checkpoint sah.
   * @param {string} [reason]
   */
  autosave(reason = "checkpoint") {
    if (this._suspendAutosave) {
      return { ok: false, reason: "autosave_suspended" };
    }

    const canSave = this.canSaveCurrentState();
    if (!canSave.allowed) {
      return { ok: false, reason: "invalid_state", message: canSave.reason };
    }

    const key = this.getAutosaveKey();
    const existing = this.getSlotSummary(key);
    const existingCreatedAt = existing?.status === SAVE_SLOT_STATUS.VALID ? existing.createdAt : null;

    const payload = this.buildSavePayload({
      slotKey: key,
      slotType: "autosave",
      slotLabel: "Simpanan Automatik",
      reason,
      existingCreatedAt
    });

    const writeRes = this._writePayload(key, payload);
    if (!writeRes.ok) {
      return writeRes;
    }

    this._lastAutosaveAt = payload.savedAt;
    this._hasUnsavedChanges = false;
    this._eventBus.emit(EVENTS.AUTOSAVE_TRIGGERED, {
      key,
      reason,
      savedAt: payload.savedAt,
      chapterId: payload.currentChapter,
      locationId: payload.currentLocation
    });

    return { ok: true, key, payload, message: "Kemajuan disimpan secara automatik." };
  }

  /**
   * Menyimpan secara manual ke Slot 1–3 dengan perlindungan pengesahan tindih.
   * @param {number} slotNumber
   * @param {{ allowOverwrite?: boolean }} [options]
   */
  saveManual(slotNumber, { allowOverwrite = false } = {}) {
    const canSave = this.canSaveCurrentState();
    if (!canSave.allowed) {
      return { ok: false, reason: "invalid_state", message: canSave.reason };
    }

    let key;
    try {
      key = this.getManualSlotKey(slotNumber);
    } catch (error) {
      return { ok: false, reason: "invalid_slot", message: error.message };
    }

    const existing = this.getSlotSummary(key);
    if (existing && existing.status !== SAVE_SLOT_STATUS.EMPTY && !allowOverwrite) {
      return {
        ok: false,
        requiresConfirmation: true,
        reason: "slot_occupied",
        existing,
        message: `Slot Simpanan ${slotNumber} sudah berisi data. Sahkan untuk menindih simpanan sedia ada.`
      };
    }

    const existingCreatedAt = existing?.status === SAVE_SLOT_STATUS.VALID ? existing.createdAt : null;
    const payload = this.buildSavePayload({
      slotKey: key,
      slotType: "manual",
      slotLabel: `Slot Simpanan ${slotNumber}`,
      reason: "manual_save",
      existingCreatedAt
    });

    const writeRes = this._writePayload(key, payload);
    if (!writeRes.ok) {
      return writeRes;
    }

    this._hasUnsavedChanges = false;
    this._eventBus.emit(EVENTS.SAVE_CREATED, {
      key,
      slotNumber,
      savedAt: payload.savedAt,
      playerName: payload.player.name,
      chapterId: payload.currentChapter,
      locationId: payload.currentLocation
    });

    return {
      ok: true,
      key,
      slotNumber,
      payload,
      message: `Kemajuan berjaya disimpan ke Slot Simpanan ${slotNumber}.`
    };
  }

  /**
   * Memuatkan simpanan yang sah daripada Autosave atau Slot Manual dan memulihkan kesemua sistem.
   * @param {string} slotKey
   */
  loadSave(slotKey) {
    const summary = this.getSlotSummary(slotKey);
    if (!summary) {
      return { ok: false, reason: "slot_not_found", message: "Slot simpanan tidak ditemui." };
    }

    if (summary.status === SAVE_SLOT_STATUS.EMPTY) {
      return { ok: false, reason: "slot_empty", message: "Slot simpanan ini masih kosong." };
    }

    if (summary.status !== SAVE_SLOT_STATUS.VALID || !summary.data) {
      return {
        ok: false,
        reason: summary.status,
        message: summary.reason || "Fail simpanan tidak dapat dimuatkan."
      };
    }

    this._suspendAutosave = true;
    try {
      this._stateManager.hydrateFromSave(summary.data);
      this._startPlaytimeTracking(summary.data.playtimeSeconds || 0);

      // Segerakkan semula sistem suasana & ketakutan berdasarkan state yang dipulihkan
      if (this._fearSystem) {
        this._fearSystem.init();
      }
      if (this._horrorAtmosphere) {
        this._horrorAtmosphere.setAmbientProfile(summary.data.currentLocation);
        this._horrorAtmosphere.syncAtmosphere(summary.data.currentLocation);
      }

      if (this._storyEngine) {
        this._storyEngine.resumeFromCurrentState();
      }

      this._hasUnsavedChanges = false;

      this._eventBus.emit(EVENTS.SAVE_LOADED, {
        key: summary.key,
        slotLabel: summary.label,
        playerName: summary.playerName,
        chapterId: summary.chapterId,
        locationId: summary.locationId,
        savedAt: summary.savedAt
      });

      return {
        ok: true,
        save: summary,
        message: `Simpanan '${summary.playerName}' (${summary.chapterCode}) berjaya dimuatkan.`
      };
    } catch (error) {
      this._reportError(error, "SAVE_LOAD_FAILED", "Gagal memulihkan data simpanan.");
      return { ok: false, reason: "load_exception", message: "Ralat berlaku semasa memulihkan fail simpanan." };
    } finally {
      this._suspendAutosave = false;
    }
  }

  /**
   * Memuatkan simpanan sah paling terkini (Sambung Permainan).
   */
  continueLatest() {
    const latest = this.getLatestValidSave();
    if (!latest) {
      return { ok: false, reason: "no_valid_save", message: "Tiada fail simpanan yang sah untuk disambung." };
    }
    return this.loadSave(latest.key);
  }

  /**
   * Memadam fail simpanan hanya selepas pengesahan eksplisit untuk mengelakkan padam tidak sengaja.
   * @param {string} slotKey
   * @param {{ confirmed?: boolean }} [options]
   */
  deleteSave(slotKey, { confirmed = false } = {}) {
    if (!confirmed) {
      return {
        ok: false,
        requiresConfirmation: true,
        reason: "confirmation_required",
        message: "Pengesahan diperlukan sebelum memadam fail simpanan."
      };
    }

    if (!this.isStorageAvailable()) {
      return { ok: false, reason: "storage_unavailable", message: "Storan tempatan tidak dapat diakses." };
    }

    const validKeys = this.getSlotDefinitions().map((d) => d.key);
    if (!validKeys.includes(slotKey)) {
      return { ok: false, reason: "invalid_slot_key", message: "Kunci slot simpanan tidak sah." };
    }

    try {
      window.localStorage.removeItem(slotKey);
      this._eventBus.emit(EVENTS.SAVE_DELETED, { key: slotKey });
      return { ok: true, key: slotKey, message: "Fail simpanan berjaya dipadam." };
    } catch (error) {
      this._reportError(error, "SAVE_DELETE_FAILED", "Gagal memadam fail simpanan.");
      return { ok: false, reason: "delete_failed", message: "Gagal memadam fail simpanan daripada storan pelayar." };
    }
  }

  _writePayload(key, payload) {
    if (!this.isStorageAvailable()) {
      const msg = "LocalStorage tidak tersedia atau disekat oleh pelayar.";
      this._eventBus.emit(EVENTS.SAVE_ERROR, { key, reason: "storage_unavailable", message: msg });
      return { ok: false, reason: "storage_unavailable", message: msg };
    }

    try {
      const serialized = JSON.stringify(payload);
      window.localStorage.setItem(key, serialized);
      return { ok: true };
    } catch (error) {
      const isQuota = error?.name === "QuotaExceededError" || error?.code === 22;
      const msg = isQuota
        ? "Ruang storan pelayar penuh. Padam simpanan lama sebelum menyimpan semula."
        : "Gagal menyimpan data ke LocalStorage.";
      this._reportError(error, "SAVE_WRITE_FAILED", msg);
      this._eventBus.emit(EVENTS.SAVE_ERROR, { key, reason: isQuota ? "quota_exceeded" : "write_failed", message: msg });
      return { ok: false, reason: isQuota ? "quota_exceeded" : "write_failed", message: msg };
    }
  }

  _reportError(error, code, userMessage) {
    if (this._errorHandler) {
      this._errorHandler.handle(error, {
        source: "SaveSystem",
        severity: ERROR_SEVERITY.WARNING,
        code,
        userMessage
      });
    }
  }
}
