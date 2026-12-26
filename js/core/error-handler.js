/**
 * BLOK C — Sistem Pengendalian Ralat Berpusat (Phase 01 / Milestone 02)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Merekodkan ralat secara tersusun, melindungi aplikasi daripada kegagalan senyap,
 * dan menyampaikan mesej yang jelas sekiranya berlaku gangguan kritikal.
 */

import { EVENTS } from "./event-bus.js";

export const ERROR_SEVERITY = Object.freeze({
  INFO: "info",
  WARNING: "warning",
  ERROR: "error",
  CRITICAL: "critical"
});

export class ErrorHandler {
  /**
   * @param {{ eventBus?: import("./event-bus.js").EventBus, maxLogs?: number, debugLogging?: boolean }} [options]
   */
  constructor(options = {}) {
    this._eventBus = options.eventBus ?? null;
    this._maxLogs = Number.isInteger(options.maxLogs) && options.maxLogs > 0
      ? options.maxLogs
      : 100;
    this._debugLogging = Boolean(options.debugLogging ?? true);
    this._logs = [];
    this._isEmittingError = false;
    this._globalListenersBound = false;
    this._onCriticalCallback = null;

    this._boundWindowError = (event) => {
      const err = event?.error instanceof Error
        ? event.error
        : new Error(event?.message || "Ralat runtime yang tidak dijangka.");
      this.handle(err, {
        source: "window.onerror",
        severity: ERROR_SEVERITY.ERROR,
        code: "RUNTIME_UNCAUGHT"
      });
    };

    this._boundUnhandledRejection = (event) => {
      const reason = event?.reason;
      const err = reason instanceof Error
        ? reason
        : new Error(typeof reason === "string" ? reason : "Promise gagal tanpa pengendali.");
      this.handle(err, {
        source: "window.unhandledrejection",
        severity: ERROR_SEVERITY.ERROR,
        code: "PROMISE_REJECTION"
      });
    };
  }

  /**
   * Tetapkan callback tambahan bagi ralat kritikal (contohnya paparan status UI).
   * @param {(record: object) => void} callback
   */
  setCriticalCallback(callback) {
    this._onCriticalCallback = typeof callback === "function" ? callback : null;
  }

  /**
   * Pasang pengendali ralat global browser (idempoten).
   */
  registerGlobalHandlers() {
    if (this._globalListenersBound || typeof window === "undefined") {
      return;
    }

    window.addEventListener("error", this._boundWindowError);
    window.addEventListener("unhandledrejection", this._boundUnhandledRejection);
    this._globalListenersBound = true;
  }

  /**
   * Tanggalkan pengendali ralat global browser.
   */
  unregisterGlobalHandlers() {
    if (!this._globalListenersBound || typeof window === "undefined") {
      return;
    }

    window.removeEventListener("error", this._boundWindowError);
    window.removeEventListener("unhandledrejection", this._boundUnhandledRejection);
    this._globalListenersBound = false;
  }

  /**
   * Kendalikan dan rekodkan ralat secara berpusat.
   * @param {Error|string|unknown} error
   * @param {{ source?: string, severity?: string, code?: string, userMessage?: string, details?: object }} [context]
   * @returns {object} Rekod ralat yang dinormalisasi.
   */
  handle(error, context = {}) {
    const normalizedError = error instanceof Error
      ? error
      : new Error(typeof error === "string" ? error : "Ralat tidak diketahui.");

    const record = Object.freeze({
      id: `err_${Date.now()}_${this._logs.length + 1}`,
      timestamp: new Date().toISOString(),
      code: context.code || "BLOK_C_ERROR",
      source: context.source || "unknown",
      severity: context.severity || ERROR_SEVERITY.ERROR,
      message: normalizedError.message,
      userMessage: context.userMessage || "Ralat teknikal berlaku semasa memproses sistem.",
      stack: normalizedError.stack || "",
      details: context.details ? { ...context.details } : null
    });

    this._logs.push(record);
    if (this._logs.length > this._maxLogs) {
      this._logs.shift();
    }

    if (this._debugLogging || record.severity === ERROR_SEVERITY.CRITICAL) {
      const logMethod = record.severity === ERROR_SEVERITY.WARNING ? console.warn : console.error;
      logMethod(`[BLOK C][${record.severity.toUpperCase()}][${record.source}] ${record.message}`);
    }

    if (this._eventBus && !this._isEmittingError) {
      this._isEmittingError = true;
      try {
        this._eventBus.emit(EVENTS.ENGINE_ERROR, record);
      } finally {
        this._isEmittingError = false;
      }
    }

    if (record.severity === ERROR_SEVERITY.CRITICAL && this._onCriticalCallback) {
      try {
        this._onCriticalCallback(record);
      } catch (callbackError) {
        console.error("[BLOK C][ErrorHandler] Gagal menjalankan critical callback:", callbackError);
      }
    }

    return record;
  }

  getLogs() {
    return [...this._logs];
  }

  getLastError() {
    return this._logs.length > 0 ? this._logs[this._logs.length - 1] : null;
  }

  clearLogs() {
    this._logs.length = 0;
  }
}
