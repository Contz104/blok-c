/**
 * BLOK C — Antaramuka Menu Utama, Permainan Baharu, Muatkan & Kredit (Phase 02 / Milestone 01–03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus semua interaksi menu utama, borang nama protagonis, semakan simpanan
 * sebenar (tanpa data palsu), kredit rasmi, dan skrin keluar yang serasi pelayar.
 */

import { EVENTS } from "../core/event-bus.js";
import { GAME_STATES } from "../core/state-manager.js";

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 24;
const VALID_NAME_PATTERN = /^[A-Za-z0-9\u00C0-\u024F\s'._-]+$/;

function formatSaveTimestamp(isoString) {
  if (!isoString) return "Tarikh tidak direkodkan";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Tarikh tidak sah";
  try {
    return date.toLocaleString("ms-MY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return date.toISOString();
  }
}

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
    this._locations = engine.getModule("locations");
    this._story = engine.getModule("story");
  }

  init() {
    this._renderIdentity();
    this._bindMenuButtons();
    this._bindNewGameForm();
    this._bindLoadScreenActions();
    this._bindGlobalBackButtons();

    this.refreshContinueState();
    this.renderLoadGameList();

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "main-menu") {
        this.refreshContinueState();
      } else if (to === "load-game") {
        this.renderLoadGameList();
      }
    });

    this._stateManager.setGameState(GAME_STATES.MENU);
  }

  _renderIdentity() {
    const { identity, language } = this._config;
    document.title = `${identity.name} — ${identity.developer}`;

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
    const btnNewGame = document.getElementById("btn-new-game");
    const btnContinue = document.getElementById("btn-continue");
    const btnLoadGame = document.getElementById("btn-load-game");
    const btnSettings = document.getElementById("btn-settings");
    const btnCredits = document.getElementById("btn-credits");
    const btnExit = document.getElementById("btn-exit");

    btnNewGame?.addEventListener("click", () => {
      this._clearNewGameError();
      this._navigation.navigateTo("new-game", { focusSelector: "#protagonist-name-input" });
    });

    btnContinue?.addEventListener("click", () => {
      this._handleContinueGame();
    });

    btnLoadGame?.addEventListener("click", () => {
      this.renderLoadGameList();
      this._navigation.navigateTo("load-game");
    });

    btnSettings?.addEventListener("click", () => {
      this._navigation.navigateTo("settings");
    });

    btnCredits?.addEventListener("click", () => {
      this._navigation.navigateTo("credits");
    });

    btnExit?.addEventListener("click", () => {
      this._navigation.navigateTo("exit-screen");
    });
  }

  /**
   * Menyemak kewujudan simpanan sah dalam LocalStorage dan mengemas kini butang Sambung.
   */
  refreshContinueState() {
    const btnContinue = document.getElementById("btn-continue");
    const hintEl = document.getElementById("continue-hint");
    if (!btnContinue) return;

    const report = this._saveInspector.inspectAll();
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
    const latest = this._saveInspector.getLatestValidSave();
    if (!latest) {
      this.refreshContinueState();
      return;
    }

    this._restoreSaveRecord(latest);
  }

  _restoreSaveRecord(saveRecord) {
    this._stateManager.hydrateFromSave(saveRecord.data);
    this._stateManager.setGameState(GAME_STATES.READY);

    this._eventBus.emit(EVENTS.SAVE_LOADED, {
      key: saveRecord.key,
      playerName: saveRecord.playerName,
      chapterId: saveRecord.chapterId,
      locationId: saveRecord.locationId
    });

    this._renderSessionSummary({
      modeLabel: "Simpanan Dipulihkan",
      playerName: saveRecord.playerName,
      chapterId: saveRecord.chapterId,
      locationId: saveRecord.locationId
    });

    this._navigation.navigateTo("session-ready");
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
    const initialChapterId = this._config.gameplay.initialChapterId;
    const initialLocationId = this._config.gameplay.initialLocationId;

    this._stateManager.reset();
    this._stateManager.setPlayerName(playerName);
    this._story.setCurrentChapter(initialChapterId);
    this._locations.setCurrentLocation(initialLocationId);
    this._stateManager.setGameState(GAME_STATES.READY);

    this._eventBus.emit(EVENTS.NEW_GAME_STARTED, {
      playerName,
      chapterId: initialChapterId,
      locationId: initialLocationId
    });

    this._renderSessionSummary({
      modeLabel: "Sesi Baharu Disiapkan",
      playerName,
      chapterId: initialChapterId,
      locationId: initialLocationId
    });

    this._navigation.navigateTo("session-ready");
  }

  _renderSessionSummary({ modeLabel, playerName, chapterId, locationId }) {
    const chapter = this._story.getChapter(chapterId);
    const location = this._locations.getLocation(locationId);

    this._setText("session-badge", modeLabel);
    this._setText("session-player-name", playerName);
    this._setText(
      "session-chapter-name",
      chapter ? `${chapter.code} — ${chapter.title}` : chapterId
    );
    this._setText("session-location-name", location ? location.name : locationId);
    this._setText(
      "session-location-desc",
      location ? location.shortDescription : ""
    );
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

  _bindLoadScreenActions() {
    const refreshBtn = document.getElementById("btn-refresh-saves");
    refreshBtn?.addEventListener("click", () => {
      this.renderLoadGameList();
      this.refreshContinueState();
      const statusEl = document.getElementById("load-status-message");
      if (statusEl) {
        statusEl.textContent = "Senarai simpanan telah disemak semula.";
      }
    });
  }

  /**
   * Memaparkan maklumat simpanan sebenar dari LocalStorage tanpa sebarang slot rekaan.
   */
  renderLoadGameList() {
    const listContainer = document.getElementById("load-slots-container");
    const statusEl = document.getElementById("load-status-message");
    if (!listContainer) return;

    const report = this._saveInspector.inspectAll();
    listContainer.innerHTML = "";

    if (!report.storageAvailable) {
      const notice = document.createElement("div");
      notice.className = "empty-panel empty-panel--warn";
      notice.innerHTML = `
        <p class="empty-panel__title">LocalStorage tidak dapat diakses</p>
        <p class="empty-panel__text">Pelayar ini menyekat akses penyimpanan tempatan. Sila benarkan storan pelayar untuk memuatkan fail simpanan.</p>
      `;
      listContainer.appendChild(notice);
      if (statusEl) statusEl.textContent = "Akses storan tempatan disekat.";
      return;
    }

    if (report.validSaves.length === 0 && report.corruptSlots.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-panel";
      empty.innerHTML = `
        <p class="empty-panel__title">Belum ada fail simpanan ditemui</p>
        <p class="empty-panel__text">Tiada rekod simpanan permainan pada pelayar ini buat masa sekarang. Fail simpanan sebenar akan dipaparkan di sini selepas permainan disimpan.</p>
      `;
      listContainer.appendChild(empty);
      if (statusEl) statusEl.textContent = "0 fail simpanan ditemui dalam LocalStorage.";
      return;
    }

    for (const save of report.validSaves) {
      const chapter = this._story.getChapter(save.chapterId);
      const location = this._locations.getLocation(save.locationId);

      const card = document.createElement("article");
      card.className = "save-card";

      const info = document.createElement("div");
      info.className = "save-card__info";

      const title = document.createElement("h3");
      title.className = "save-card__title";
      title.textContent = `${save.label} — ${save.playerName}`;

      const meta = document.createElement("p");
      meta.className = "save-card__meta";
      meta.textContent = `${chapter ? `${chapter.code}: ${chapter.title}` : save.chapterId} • ${location ? location.name : save.locationId}`;

      const time = document.createElement("p");
      time.className = "save-card__time";
      time.textContent = `Disimpan: ${formatSaveTimestamp(save.savedAt)}`;

      info.append(title, meta, time);

      const loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "btn btn--primary btn--sm";
      loadBtn.textContent = "Muatkan";
      loadBtn.addEventListener("click", () => {
        this._restoreSaveRecord(save);
      });

      card.append(info, loadBtn);
      listContainer.appendChild(card);
    }

    for (const corrupt of report.corruptSlots) {
      const warnCard = document.createElement("article");
      warnCard.className = "save-card save-card--corrupt";

      const info = document.createElement("div");
      info.className = "save-card__info";

      const title = document.createElement("h3");
      title.className = "save-card__title";
      title.textContent = `${corrupt.label} — Tidak Dapat Dibaca`;

      const reason = document.createElement("p");
      reason.className = "save-card__meta";
      reason.textContent = `${corrupt.reason} Data asal tidak dipadam.`;

      info.append(title, reason);
      warnCard.append(info);
      listContainer.appendChild(warnCard);
    }

    if (statusEl) {
      statusEl.textContent = `${report.validSaves.length} fail simpanan sah ditemui.`;
    }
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
