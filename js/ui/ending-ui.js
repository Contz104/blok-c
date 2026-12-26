/**
 * BLOK C — Antaramuka Pengakhiran & Koleksi Ending (Phase 08 / Milestone 04–05)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memaparkan skrin Epilog Pengakhiran (4 Pengakhiran Utama + 1 Pengakhiran Rahsia),
 * kesudahan dinamik watak, statistik sesi, serta skrin Koleksi Pengakhiran tanpa
 * mendedahkan spoiler bagi pengakhiran yang belum dibuka.
 */

import { EVENTS } from "../core/event-bus.js";
import { GAME_STATES } from "../core/state-manager.js";

function formatDateShort(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  try {
    return d.toLocaleDateString("ms-MY", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0 saat";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs} saat`;
}

export class EndingUI {
  /**
   * @param {{ engine: import("../engine/game-engine.js").GameEngine, navigation: import("./navigation-controller.js").NavigationController }} options
   */
  constructor({ engine, navigation }) {
    this._engine = engine;
    this._navigation = navigation;
    this._eventBus = engine.getEventBus();
    this._stateManager = engine.getModule("state");
    this._endingSystem = engine.getModule("endingSystem");
  }

  init() {
    this._bindControls();
    this._bindEvents();
  }

  _bindControls() {
    const btnMenuEndings = document.getElementById("btn-endings-gallery");
    const btnViewEnding = document.getElementById("btn-complete-view-ending");
    const btnEndingToGallery = document.getElementById("btn-ending-to-gallery");
    const btnEndingToLoad = document.getElementById("btn-ending-to-load");
    const btnEndingHome = document.getElementById("btn-ending-home");

    btnMenuEndings?.addEventListener("click", () => {
      this.renderGallery();
      this._navigation.navigateTo("endings-gallery");
    });

    btnViewEnding?.addEventListener("click", () => {
      this.openCurrentEnding();
    });

    btnEndingToGallery?.addEventListener("click", () => {
      this.renderGallery();
      this._navigation.navigateTo("endings-gallery");
    });

    btnEndingToLoad?.addEventListener("click", () => {
      this._navigation.navigateTo("load-game");
    });

    btnEndingHome?.addEventListener("click", () => {
      this._stateManager.setGameState(GAME_STATES.MENU);
      this._navigation.returnToMainMenu();
    });
  }

  _bindEvents() {
    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "endings-gallery") {
        this.renderGallery();
      }
    });
  }

  /**
   * Menilai (atau membaca hasil sedia ada) dan memaparkan skrin Pengakhiran penuh.
   */
  openCurrentEnding() {
    let outcome = this._stateManager.getSection("endingOutcome");
    if (!outcome) {
      outcome = this._endingSystem.resolveAndRecordEnding();
    }
    this.renderEndingOutcome(outcome, { fromGallery: false });
    this._navigation.navigateTo("ending-screen");
    this._eventBus.emit(EVENTS.ENDING_VIEWED, { endingId: outcome.endingId });
  }

  renderEndingOutcome(outcome, { fromGallery = false } = {}) {
    if (!outcome) return;

    const codeEl = document.getElementById("ending-code-badge");
    const titleEl = document.getElementById("ending-title");
    const subEl = document.getElementById("ending-subtitle");
    const newBadge = document.getElementById("ending-new-badge");
    const quoteEl = document.getElementById("ending-quote");
    const bodyEl = document.getElementById("ending-epilogue-body");
    const outcomesWrap = document.getElementById("ending-character-outcomes");
    const outcomesList = document.getElementById("ending-outcomes-list");
    const statsWrap = document.getElementById("ending-stats-section");
    const statsList = document.getElementById("ending-stats-list");

    if (codeEl) {
      codeEl.textContent = outcome.code || "PENGAKHIRAN";
      codeEl.dataset.endingCategory = outcome.category || "main";
    }
    if (titleEl) titleEl.textContent = outcome.name || "BLOK C";
    if (subEl) subEl.textContent = outcome.malaySubtitle || "";
    if (newBadge) newBadge.hidden = !(outcome.firstTimeUnlocked && !fromGallery);
    if (quoteEl) quoteEl.textContent = outcome.epilogueQuote || "";

    if (bodyEl) {
      bodyEl.innerHTML = "";
      for (const para of outcome.epilogueParagraphs || []) {
        const p = document.createElement("p");
        p.className = "ending-paragraph";
        p.textContent = para;
        bodyEl.appendChild(p);
      }
    }

    if (outcomesWrap && outcomesList) {
      if (Array.isArray(outcome.characterOutcomes) && outcome.characterOutcomes.length > 0) {
        outcomesList.innerHTML = "";
        for (const item of outcome.characterOutcomes) {
          const card = document.createElement("article");
          card.className = "ending-outcome-card";

          const head = document.createElement("div");
          head.className = "ending-outcome-card__head";

          const name = document.createElement("strong");
          name.textContent = item.name;

          const role = document.createElement("span");
          role.className = "mini-badge";
          role.textContent = item.role;

          head.append(name, role);

          const text = document.createElement("p");
          text.className = "ending-outcome-card__text";
          text.textContent = item.outcome;

          card.append(head, text);
          outcomesList.appendChild(card);
        }
        outcomesWrap.hidden = false;
      } else {
        outcomesWrap.hidden = true;
      }
    }

    if (statsWrap && statsList) {
      const s = outcome.statistics || outcome.lastStatistics || null;
      if (s) {
        const rows = [
          ["Babak Diselesaikan", `${s.completedChapters} / ${s.totalChapters}`],
          ["Kepercayaan Farid", `${s.friendTrust}/100`],
          ["Keselamatan Farid", `${s.friendSafety}/100`],
          ["Bukti Ditemui", `${s.evidenceDiscovered} / ${s.evidenceTotal}`],
          ["Keputusan Direkodkan", `${s.decisionsRecorded}`],
          ["Masa Bermain", formatDuration(s.playtimeSeconds)]
        ];
        statsList.innerHTML = "";
        for (const [label, val] of rows) {
          const row = document.createElement("div");
          row.className = "dossier-list__row";
          const dt = document.createElement("dt");
          dt.textContent = label;
          const dd = document.createElement("dd");
          dd.textContent = val;
          row.append(dt, dd);
          statsList.appendChild(row);
        }
        statsWrap.hidden = false;
      } else {
        statsWrap.hidden = true;
      }
    }
  }

  /**
   * Memaparkan Koleksi Pengakhiran (4 Utama + 1 Rahsia tanpa spoiler jika belum dibuka).
   */
  renderGallery() {
    const summaryEl = document.getElementById("endings-gallery-summary");
    const listEl = document.getElementById("endings-gallery-list");
    if (!listEl) return;

    const view = this._endingSystem.getCollectionView();
    if (summaryEl) {
      const secretNote = view.secretUnlockedCount > 0
        ? ` • Pengakhiran Rahsia Ditemui (${view.secretUnlockedCount}/${view.secretTotalCount})`
        : "";
      summaryEl.textContent = `Pengakhiran Utama Dibuka: ${view.mainUnlockedCount} / ${view.mainTotalCount}${secretNote}`;
    }

    listEl.innerHTML = "";
    for (const item of view.items) {
      const card = document.createElement("article");
      card.className = `ending-gallery-card${item.unlocked ? " ending-gallery-card--unlocked" : " ending-gallery-card--locked"}${item.category === "secret" ? " ending-gallery-card--secret" : ""}`;
      card.dataset.endingId = item.id;

      const top = document.createElement("div");
      top.className = "chapter-card__top";

      const title = document.createElement("h3");
      title.className = "chapter-card__title";
      title.textContent = item.unlocked
        ? `${item.code} — ${item.name}`
        : (item.category === "secret" ? "RAHSIA — ???" : `${item.code} — ${item.name}`);

      const badge = document.createElement("span");
      badge.className = `chapter-badge ${item.unlocked ? "chapter-badge--completed" : "chapter-badge--locked"}`;
      badge.textContent = item.unlocked ? "Dibuka" : "Terkunci";

      top.append(title, badge);

      const desc = document.createElement("p");
      desc.className = "chapter-card__summary";
      desc.textContent = item.description;

      card.append(top, desc);

      if (item.unlocked) {
        const meta = document.createElement("p");
        meta.className = "chapter-card__req";
        meta.textContent = `Dibuka pada ${formatDateShort(item.firstUnlockedAt)} • Dicapai ${item.timesReached} kali`;
        card.appendChild(meta);

        const readBtn = document.createElement("button");
        readBtn.type = "button";
        readBtn.className = "explore-action-btn explore-action-btn--accent chapter-card__action";
        readBtn.dataset.reviewEnding = item.id;
        readBtn.textContent = "Baca Epilog";
        readBtn.addEventListener("click", () => {
          this.renderEndingOutcome({
            endingId: item.id,
            code: item.code,
            name: item.name,
            malaySubtitle: item.malaySubtitle,
            category: item.category,
            epilogueQuote: item.epilogueQuote,
            epilogueParagraphs: item.epilogueParagraphs,
            characterOutcomes: [],
            statistics: item.lastStatistics || null
          }, { fromGallery: true });
          this._navigation.navigateTo("ending-screen");
        });
        card.appendChild(readBtn);
      }

      listEl.appendChild(card);
    }
  }
}
