/**
 * BLOK C — Antaramuka Menu Utama, Permainan Baharu & Kredit (Phase 02 / Milestone 01–03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus semua interaksi menu utama, borang nama protagonis, status Sambung Permainan,
 * kredit rasmi, dan skrin keluar yang serasi pelayar.
 */

import { EVENTS } from "../core/event-bus.js";
import { GAME_STATES } from "../core/state-manager.js";

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 24;
const VALID_NAME_PATTERN = /^[A-Za-z0-9\u00C0-\u024F\s'._-]+$/;

export class MenuUI {
  /**
   * @param {{ engine: import("../engine/game-engine.js").GameEngine, navigation: import("./navigation-controller.js").NavigationController }} options
   */
  constructor({ engine, navigation }) {
    this._engine = engine;
    this._navigation = navigation;
    this._config = engine.getConfig();
    this._eventBus = engine.getEventBus();
    this._stateManager = engine.getModule("state");
    this._saveInspector = engine.getModule("saves");
    this._saveSystem = engine.getModule("saveSystem");
    this._story = engine.getModule("story");
    this._storyEngine = engine.getModule("storyEngine");
    this._atmosphere = engine.getModule("atmosphere");
  }

  init() {
    this._renderIdentity();
    this._bindMenuButtons();
    this._bindNewGameForm();
    this._bindGlobalBackButtons();

    this.refreshContinueState();

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "main-menu") {
        this.refreshContinueState();
      }
    });

    this._eventBus.on(EVENTS.SAVE_CREATED, () => this.refreshContinueState());
    this._eventBus.on(EVENTS.AUTOSAVE_TRIGGERED, () => this.refreshContinueState());
    this._eventBus.on(EVENTS.SAVE_DELETED, () => this.refreshContinueState());

    this._stateManager.setGameState(GAME_STATES.MENU);
  }

  _renderIdentity() {
    const { identity, language } = this._config;
    document.title = `${identity.name} — ${identity.developer}`;

    this._setText("welcome-studio-label", `${identity.developer.toUpperCase()} MEMPERSEMBAHKAN`);
    this._setText("welcome-game-title", identity.name);
    this._setText("welcome-game-tagline", `\u201C${identity.tagline}\u201D`);
    this._setText("welcome-version-badge", `v${identity.version}`);
    this._setText(
      "welcome-footer-text",
      `${identity.name} \u2022 ${identity.developer} \u2022 Dicipta oleh ${identity.creator}`
    );

    this._setText("menu-studio-label", `${identity.developer.toUpperCase()} MEMPERSEMBAHKAN`);
    this._setText("menu-game-title", identity.name);
    this._setText("menu-game-tagline", `\u201C${identity.tagline}\u201D`);
    this._setText("menu-version-badge", `v${identity.version}`);
    this._setText(
      "menu-footer-text",
      `${identity.name} \u2022 ${identity.developer} \u2022 Dicipta oleh ${identity.creator}`
    );

    // Kredit rasmi daripada konfigurasi tunggal
    this._setText("credits-title", identity.name);
    this._setText("credits-developer", identity.developer);
    this._setText("credits-creator", identity.creator);
    this._setText("credits-version", `v${identity.version}`);
    this._setText("credits-language", language.label);
  }

  _bindMenuButtons() {
    const btnEnterBlokC = document.getElementById("btn-enter-blok-c");
    const btnNewGame = document.getElementById("btn-new-game");
    const btnContinue = document.getElementById("btn-continue");
    const btnLoadGame = document.getElementById("btn-load-game");
    const btnSettings = document.getElementById("btn-settings");
    const btnCredits = document.getElementById("btn-credits");
    const btnExit = document.getElementById("btn-exit");

    btnEnterBlokC?.addEventListener("click", () => {
      this._atmosphere?.unlockAudioFromUserGesture();
      this._atmosphere?.playAudioCue("door_creak");
      this._navigation.returnToMainMenu();
    });

    btnNewGame?.addEventListener("click", () => {
      this._clearNewGameError();
      this._navigation.navigateTo("new-game", { focusSelector: "#protagonist-name-input" });
    });

    btnContinue?.addEventListener("click", () => {
      this._handleContinueGame();
    });

    btnLoadGame?.addEventListener("click", () => {
      this._navigation.navigateTo("load-game");
    });

    btnSettings?.addEventListener("click", () => {
      this._navigation.navigateTo("settings");
    });

    btnCredits?.addEventListener("click", () => {
      this._navigation.navigateTo("credits");
    });

    btnExit?.addEventListener("click", () => {
      this._stateManager.setGameState(GAME_STATES.MENU);
      this._navigation.returnToWelcome();
    });
  }

  /**
   * Menyemak kewujudan simpanan sah dalam LocalStorage dan mengemas kini butang Sambung.
   */
  refreshContinueState() {
    const btnContinue = document.getElementById("btn-continue");
    const hintEl = document.getElementById("continue-hint");
    if (!btnContinue) return;

    const report = this._saveSystem
      ? this._saveSystem.getAllSlotsSummary()
      : this._saveInspector.inspectAll();
    const latest = report.validSaves[0] ?? null;

    if (latest) {
      btnContinue.disabled = false;
      btnContinue.setAttribute("aria-disabled", "false");
      btnContinue.classList.remove("menu-btn--disabled");

      const chapter = this._story.getChapter(latest.chapterId);
      const chapterLabel = chapter ? chapter.code : latest.chapterId;
      if (hintEl) {
        hintEl.textContent = `${latest.playerName} • ${chapterLabel}`;
      }
    } else {
      btnContinue.disabled = true;
      btnContinue.setAttribute("aria-disabled", "true");
      btnContinue.classList.add("menu-btn--disabled");

      if (hintEl) {
        hintEl.textContent = report.corruptSlots.length > 0
          ? "Fail simpanan rosak ditemui (semak Muatkan Permainan)"
          : "Tiada fail simpanan ditemui";
      }
    }
  }

  _handleContinueGame() {
    if (this._saveSystem) {
      const res = this._saveSystem.continueLatest();
      if (res.ok) {
        this._navigation.navigateTo("gameplay");
      } else {
        this.refreshContinueState();
      }
      return;
    }

    const latest = this._saveInspector.getLatestValidSave();
    if (!latest) {
      this.refreshContinueState();
      return;
    }

    this._restoreSaveRecord(latest);
  }

  _restoreSaveRecord(saveRecord) {
    this._stateManager.hydrateFromSave(saveRecord.data);

    this._eventBus.emit(EVENTS.SAVE_LOADED, {
      key: saveRecord.key,
      playerName: saveRecord.playerName,
      chapterId: saveRecord.chapterId,
      locationId: saveRecord.locationId
    });

    this._navigation.navigateTo("gameplay");
    this._storyEngine.resumeFromCurrentState();
  }

  _bindNewGameForm() {
    const form = document.getElementById("new-game-form");
    const input = document.getElementById("protagonist-name-input");

    if (!form || !input) return;

    input.addEventListener("input", () => {
      this._clearNewGameError();
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const rawName = input.value.trim();
      const validationError = this._validateProtagonistName(rawName);

      if (validationError) {
        this._showNewGameError(validationError);
        input.focus();
        return;
      }

      this._startNewGameSession(rawName);
    });
  }

  _validateProtagonistName(name) {
    if (!name || name.length < NAME_MIN_LENGTH) {
      return `Sila masukkan nama watak (sekurang-kurangnya ${NAME_MIN_LENGTH} aksara).`;
    }
    if (name.length > NAME_MAX_LENGTH) {
      return `Nama watak terlalu panjang (maksimum ${NAME_MAX_LENGTH} aksara).`;
    }
    if (!VALID_NAME_PATTERN.test(name)) {
      return "Gunakan huruf, nombor atau tanda ringkas yang sah sahaja.";
    }
    return null;
  }

  _startNewGameSession(playerName) {
    this._navigation.navigateTo("gameplay");
    this._storyEngine.startNewStory(playerName);
  }

  _showNewGameError(message) {
    const errEl = document.getElementById("new-game-error");
    const input = document.getElementById("protagonist-name-input");
    if (errEl) {
      errEl.textContent = message;
      errEl.hidden = false;
    }
    input?.setAttribute("aria-invalid", "true");
  }

  _clearNewGameError() {
    const errEl = document.getElementById("new-game-error");
    const input = document.getElementById("protagonist-name-input");
    if (errEl) {
      errEl.textContent = "";
      errEl.hidden = true;
    }
    input?.removeAttribute("aria-invalid");
  }

  _bindGlobalBackButtons() {
    const backButtons = document.querySelectorAll("[data-nav-back]");
    for (const btn of backButtons) {
      btn.addEventListener("click", () => {
        this._navigation.goBack();
      });
    }

    const homeButtons = document.querySelectorAll("[data-nav-home]");
    for (const btn of homeButtons) {
      btn.addEventListener("click", () => {
        this._stateManager.setGameState(GAME_STATES.MENU);
        this._navigation.returnToMainMenu();
      });
    }
  }

  _setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
}
