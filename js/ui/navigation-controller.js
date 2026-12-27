/**
 * BLOK C — Pengawal Navigasi Skrin (Phase 02 / Milestone 03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus pertukaran antara skrin menu, sejarah navigasi (butang Kembali),
 * pengesahan sasaran skrin, transisi ringan, dan aksesibiliti fokus papan kekunci.
 */

import { EVENTS } from "../core/event-bus.js";
import { ERROR_SEVERITY } from "../core/error-handler.js";

export class NavigationController {
  /**
   * @param {{ eventBus: import("../core/event-bus.js").EventBus, errorHandler: import("../core/error-handler.js").ErrorHandler, rootEl?: HTMLElement, defaultScreen?: string }} options
   */
  constructor({ eventBus, errorHandler, rootEl = document, defaultScreen = "main-menu", initialScreen = null }) {
    this._eventBus = eventBus;
    this._errorHandler = errorHandler;
    this._rootEl = rootEl;
    this._defaultScreen = defaultScreen;
    this._initialScreen = initialScreen || defaultScreen;
    this._screens = new Map();
    this._history = [];
    this._currentScreen = null;
    this._boundKeydown = null;
  }

  init() {
    this._screens.clear();
    const nodes = this._rootEl.querySelectorAll("[data-screen]");

    for (const node of nodes) {
      const screenId = node.dataset.screen;
      if (screenId) {
        this._screens.set(screenId, node);
        const isInitial = screenId === this._initialScreen;
        node.hidden = !isInitial;
        node.setAttribute("aria-hidden", isInitial ? "false" : "true");
        node.classList.toggle("screen--active", isInitial);
      }
    }

    if (!this._screens.has(this._initialScreen)) {
      throw new Error(`Skrin permulaan '${this._initialScreen}' tidak ditemui dalam DOM.`);
    }

    this._currentScreen = this._initialScreen;
    this._history = [this._initialScreen];
    this._bindKeyboardNavigation();
    return this._currentScreen;
  }

  getCurrentScreen() {
    return this._currentScreen;
  }

  getHistory() {
    return [...this._history];
  }

  hasScreen(screenId) {
    return this._screens.has(screenId);
  }

  /**
   * Beralih ke skrin sasaran dengan semakan keselamatan dan transisi konsisten.
   * @param {string} screenId
   * @param {{ replace?: boolean, focus?: boolean, focusSelector?: string }} [options]
   * @returns {boolean}
   */
  navigateTo(screenId, options = {}) {
    const { replace = false, focus = true, focusSelector = null } = options;

    if (typeof screenId !== "string" || !this._screens.has(screenId)) {
      this._errorHandler?.handle(new Error(`Sasaran skrin tidak sah: '${screenId}'.`), {
        source: "NavigationController.navigateTo",
        severity: ERROR_SEVERITY.WARNING,
        code: "INVALID_SCREEN_NAVIGATION"
      });
      return false;
    }

    if (this._currentScreen === screenId) {
      return false;
    }

    const previousScreen = this._currentScreen;
    if (previousScreen && this._screens.has(previousScreen)) {
      const prevEl = this._screens.get(previousScreen);
      prevEl.classList.remove("screen--active");
      prevEl.hidden = true;
      prevEl.setAttribute("aria-hidden", "true");
    }

    if (replace) {
      if (this._history.length > 0) {
        this._history[this._history.length - 1] = screenId;
      } else {
        this._history.push(screenId);
      }
    } else {
      this._history.push(screenId);
    }

    const nextEl = this._screens.get(screenId);
    nextEl.hidden = false;
    nextEl.setAttribute("aria-hidden", "false");
    nextEl.scrollTop = 0;

    // Paksa reflow ringan supaya animasi fade-in CSS berjalan secara konsisten
    void nextEl.offsetWidth;
    nextEl.classList.add("screen--active");

    this._currentScreen = screenId;

    if (focus) {
      this._focusScreenTarget(nextEl, focusSelector);
    }

    this._eventBus?.emit(EVENTS.SCREEN_CHANGED, {
      from: previousScreen,
      to: screenId,
      historyDepth: this._history.length
    });

    return true;
  }

  /**
   * Kembali ke skrin sebelumnya dalam sejarah navigasi.
   * @returns {boolean}
   */
  goBack() {
    if (this._history.length <= 1) {
      if (this._currentScreen !== this._defaultScreen) {
        return this.returnToMainMenu();
      }
      return false;
    }

    this._history.pop();
    const targetScreen = this._history[this._history.length - 1];
    return this.navigateTo(targetScreen, { replace: true });
  }

  /**
   * Pulang terus ke Menu Utama dan bersihkan sejarah navigasi.
   * @returns {boolean}
   */
  returnToMainMenu() {
    this._history = [];
    return this.navigateTo(this._defaultScreen, { replace: false });
  }

  /**
   * Keluar ke skrin Selamat Datang dan bersihkan sejarah navigasi.
   * @returns {boolean}
   */
  returnToWelcome() {
    this._history = [];
    return this.navigateTo(this._initialScreen, { replace: false });
  }

  _focusScreenTarget(screenEl, focusSelector) {
    let target = null;
    if (focusSelector) {
      target = screenEl.querySelector(focusSelector);
    }
    if (!target) {
      target = screenEl.querySelector("[data-autofocus]") || screenEl.querySelector("h2, h1");
    }

    if (target && typeof target.focus === "function") {
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus();
      }
    }
  }

  _bindKeyboardNavigation() {
    if (this._boundKeydown || typeof document === "undefined") {
      return;
    }

    this._boundKeydown = (event) => {
      if (
        event.key === "Escape"
        && this._currentScreen
        && this._currentScreen !== this._defaultScreen
        && this._currentScreen !== this._initialScreen
      ) {
        event.preventDefault();
        this.goBack();
      }
    };

    document.addEventListener("keydown", this._boundKeydown);
  }

  destroy() {
    if (this._boundKeydown && typeof document !== "undefined") {
      document.removeEventListener("keydown", this._boundKeydown);
      this._boundKeydown = null;
    }
  }
}
