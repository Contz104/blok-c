/**
 * BLOK C — Antaramuka Status Pemain & Peristiwa Paranormal (Phase 06)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memaparkan jalur Status Pemain (Keadaan, Ketakutan, Fokus, Tarik Nafas) serta
 * kad gangguan paranormal interaktif dengan kebebasan pemain untuk menyiasat atau mengabaikan.
 */

import { EVENTS } from "../core/event-bus.js";

export class HorrorUI {
  /**
   * @param {{ engine: import("../engine/game-engine.js").GameEngine, navigation: import("./navigation-controller.js").NavigationController }} options
   */
  constructor({ engine, navigation }) {
    this._engine = engine;
    this._navigation = navigation;
    this._eventBus = engine.getEventBus();
    this._playerStatus = engine.getModule("playerStatus");
    this._fear = engine.getModule("fear");
    this._events = engine.getModule("paranormalEvents");
    this._atmosphere = engine.getModule("atmosphere");
  }

  init() {
    this._bindControls();
    this._bindEvents();
    this.syncStatusBar();
  }

  _bindControls() {
    const btnCalm = document.getElementById("btn-calm-down");
    const btnInvestigate = document.getElementById("btn-paranormal-investigate");
    const btnIgnore = document.getElementById("btn-paranormal-ignore");

    btnCalm?.addEventListener("click", () => {
      this._playerStatus.calmDown({
        fearReduction: 14,
        focusRestore: 10,
        reason: "Kau menarik nafas perlahan dan cuba menenangkan diri."
      });
      this._showResolutionText("Kau menarik nafas panjang. Degupan jantung terasa sedikit reda.");
      this.syncStatusBar();
    });

    btnInvestigate?.addEventListener("click", () => {
      const res = this._events.investigateActiveEvent();
      if (res.ok) {
        this._hideEventCard();
        this._showResolutionText(res.text);
      }
      this.syncStatusBar();
    });

    btnIgnore?.addEventListener("click", () => {
      const res = this._events.ignoreActiveEvent();
      if (res.ok) {
        this._hideEventCard();
        this._showResolutionText(res.text);
      }
      this.syncStatusBar();
    });
  }

  _bindEvents() {
    this._eventBus.on(EVENTS.PLAYER_STATUS_CHANGED, () => this.syncStatusBar());
    this._eventBus.on(EVENTS.FEAR_CHANGED, () => this.syncStatusBar());
    this._eventBus.on(EVENTS.EXPLORATION_UPDATED, () => this.syncStatusBar());

    this._eventBus.on(EVENTS.PARANORMAL_EVENT_TRIGGERED, (evt) => {
      this.renderActiveEvent(evt);
      this.syncStatusBar();
    });

    this._eventBus.on(EVENTS.PARANORMAL_EVENT_RESOLVED, () => {
      this._hideEventCard();
      this.syncStatusBar();
    });

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "gameplay") {
        this.syncStatusBar();
        const active = this._events.getActiveEvent();
        if (active) {
          this.renderActiveEvent(active);
        } else {
          this._hideEventCard();
        }
      }
    });
  }

  syncStatusBar() {
    const status = this._playerStatus.getStatus();
    const fear = this._fear.getSnapshot();

    const condEl = document.getElementById("status-condition-val");
    const fearEl = document.getElementById("status-fear-val");
    const focusEl = document.getElementById("status-focus-val");
    const btnCalm = document.getElementById("btn-calm-down");
    const fearNoteEl = document.getElementById("status-fear-note");

    if (condEl) condEl.textContent = `${status.conditionTier} (${status.condition})`;
    if (fearEl) {
      fearEl.textContent = `${fear.levelLabel} (${fear.fear})`;
      fearEl.dataset.fearLevel = fear.levelId;
    }
    if (focusEl) focusEl.textContent = `${status.focusTier} (${status.focus})`;

    if (btnCalm) {
      btnCalm.hidden = fear.fear < 15;
    }

    if (fearNoteEl) {
      if (fear.narrativeNote) {
        fearNoteEl.textContent = fear.narrativeNote;
        fearNoteEl.hidden = false;
      } else {
        fearNoteEl.textContent = "";
        fearNoteEl.hidden = true;
      }
    }
  }

  renderActiveEvent(evt) {
    const card = document.getElementById("paranormal-event-card");
    const catEl = document.getElementById("paranormal-event-category");
    const titleEl = document.getElementById("paranormal-event-title");
    const descEl = document.getElementById("paranormal-event-desc");

    if (!card || !evt) return;

    if (catEl) catEl.textContent = evt.categoryLabel || evt.category;
    if (titleEl) titleEl.textContent = evt.name;
    if (descEl) descEl.textContent = evt.description;
    card.dataset.eventId = evt.id;
    card.hidden = false;
  }

  _hideEventCard() {
    const card = document.getElementById("paranormal-event-card");
    if (card) {
      card.hidden = true;
      delete card.dataset.eventId;
    }
  }

  _showResolutionText(text) {
    const box = document.getElementById("exploration-result-box");
    const titleEl = document.getElementById("explore-result-title");
    const textEl = document.getElementById("explore-result-text");
    const feedEl = document.getElementById("explore-result-feedback");
    const docViewer = document.getElementById("exploration-document-viewer");

    if (!box || !text) return;
    box.hidden = false;
    box.classList.remove("explore-result--warn");
    if (titleEl) titleEl.textContent = "Pemerhatian Suasana";
    if (textEl) textEl.textContent = text;
    if (feedEl) feedEl.hidden = true;
    if (docViewer) docViewer.hidden = true;
  }
}
