/**
 * BLOK C — Antaramuka Jurnal Penyiasatan & Bukti (Phase 05 / Milestone 04 & 05)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memaparkan bukti terkumpul mengikut 5 kategori rasmi (Dokumen, Gambar, Rakaman Audio,
 * Barang Peribadi, Bukti Paranormal) serta Nota Penyiasatan dan ringkasan kemajuan
 * Penyiasatan Utama / Pilihan / Rahsia tanpa mendedahkan bukti belum ditemui.
 */

import { EVENTS } from "../core/event-bus.js";

const CLASSIFICATION_LABELS = Object.freeze({
  main: "Utama",
  optional: "Pilihan",
  secret: "Rahsia"
});

const CATEGORY_LABELS = Object.freeze({
  documents: "Dokumen",
  photographs: "Gambar",
  audio_records: "Rakaman Audio",
  personal_belongings: "Barang Peribadi",
  paranormal_evidence: "Bukti Paranormal"
});

export class JournalUI {
  /**
   * @param {{ engine: import("../engine/game-engine.js").GameEngine, navigation: import("./navigation-controller.js").NavigationController }} options
   */
  constructor({ engine, navigation }) {
    this._engine = engine;
    this._navigation = navigation;
    this._eventBus = engine.getEventBus();
    this._evidence = engine.getModule("evidence");
    this._activeTab = "all";
  }

  init() {
    this._bindControls();
    this._bindEvents();
    this.syncBadge();
  }

  _bindControls() {
    const dockBtn = document.getElementById("dock-btn-journal");
    dockBtn?.addEventListener("click", () => {
      this.render();
      this._navigation.navigateTo("journal-screen");
    });

    const tabs = document.querySelectorAll("[data-journal-tab]");
    for (const tab of tabs) {
      tab.addEventListener("click", () => {
        this._activeTab = tab.dataset.journalTab || "all";
        this.render();
      });
    }
  }

  _bindEvents() {
    this._eventBus.on(EVENTS.EVIDENCE_DISCOVERED, () => {
      this.syncBadge();
      if (this._navigation.getCurrentScreen() === "journal-screen") {
        this.render();
      }
    });

    this._eventBus.on(EVENTS.JOURNAL_UPDATED, () => {
      this.syncBadge();
      if (this._navigation.getCurrentScreen() === "journal-screen") {
        this.render();
      }
    });

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "journal-screen") {
        this.render();
      }
    });
  }

  syncBadge() {
    const badge = document.getElementById("dock-journal-count");
    if (badge) {
      badge.textContent = String(this._evidence.getCollectedEvidence().length);
    }
  }

  setActiveTab(tabId) {
    this._activeTab = tabId || "all";
    this.render();
  }

  render() {
    this.syncBadge();
    this._renderProgressStrip();
    this._syncTabStates();

    const listEl = document.getElementById("journal-entries-list");
    if (!listEl) return;

    listEl.innerHTML = "";

    if (this._activeTab === "notes") {
      this._renderNotes(listEl);
      return;
    }

    const entries = this._evidence.getByCategory(this._activeTab);
    if (entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-panel";
      empty.innerHTML = `
        <p class="empty-panel__title">Belum ada bukti ditemui</p>
        <p class="empty-panel__text">Tiada rekod bukti bagi kategori ini setakat ini. Terokai kawasan BLOK C atau semak item yang kau simpan untuk mengumpul petunjuk.</p>
      `;
      listEl.appendChild(empty);
      return;
    }

    for (const ev of entries) {
      const card = document.createElement("article");
      card.className = "journal-card";
      card.dataset.evidenceId = ev.id;

      const head = document.createElement("div");
      head.className = "journal-card__head";

      const title = document.createElement("h3");
      title.className = "journal-card__title";
      title.textContent = ev.name;

      const badges = document.createElement("div");
      badges.className = "explore-card__badges";

      const catBadge = document.createElement("span");
      catBadge.className = "mini-badge";
      catBadge.textContent = CATEGORY_LABELS[ev.category] || ev.category;

      const clsBadge = document.createElement("span");
      clsBadge.className = `mini-badge mini-badge--${ev.classification || "optional"}`;
      clsBadge.textContent = CLASSIFICATION_LABELS[ev.classification] || "Pilihan";

      badges.append(catBadge, clsBadge);
      head.append(title, badges);

      const desc = document.createElement("p");
      desc.className = "journal-card__desc";
      desc.textContent = ev.description;

      const meta = document.createElement("p");
      meta.className = "journal-card__meta";
      meta.textContent = `Lokasi: ${ev.discoveryLocationName || "-"} • ${ev.discoveryChapterCode || "-"} • Berkaitan: ${ev.relatedCharacter || "-"}`;

      const method = document.createElement("p");
      method.className = "journal-card__method";
      method.textContent = `Cara ditemui: ${ev.discoveryMethod || "-"}`;

      card.append(head, desc, meta, method);
      listEl.appendChild(card);
    }
  }

  _renderNotes(listEl) {
    const notes = this._evidence.getNotes();
    if (notes.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-panel";
      empty.innerHTML = `
        <p class="empty-panel__title">Belum ada nota penyiasatan</p>
        <p class="empty-panel__text">Nota penting akan direkodkan secara automatik berdasarkan bukti dan pemerhatian yang benar-benar kau temui.</p>
      `;
      listEl.appendChild(empty);
      return;
    }

    for (const note of notes) {
      const card = document.createElement("article");
      card.className = "journal-card journal-card--note";

      const title = document.createElement("h3");
      title.className = "journal-card__title";
      title.textContent = note.title;

      const text = document.createElement("p");
      text.className = "journal-card__desc";
      text.textContent = note.text;

      const meta = document.createElement("p");
      meta.className = "journal-card__meta";
      meta.textContent = `${note.locationName || "-"} • ${note.chapterCode || "-"}`;

      card.append(title, text, meta);
      listEl.appendChild(card);
    }
  }

  _renderProgressStrip() {
    const prog = this._evidence.getInvestigationProgress();
    const set = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    set("journal-prog-main", `${prog.mainInvestigation.discovered}/${prog.mainInvestigation.total}`);
    set("journal-prog-opt", `${prog.optionalInvestigation.discovered}/${prog.optionalInvestigation.total}`);
    set("journal-prog-secret", `${prog.secretDiscoveries.discovered}/${prog.secretDiscoveries.total}`);
    set("journal-prog-notes", `${prog.notesCount}`);
  }

  _syncTabStates() {
    const counts = this._evidence.getCategoryCounts();
    const notesCount = this._evidence.getNotes().length;
    const tabs = document.querySelectorAll("[data-journal-tab]");

    for (const tab of tabs) {
      const key = tab.dataset.journalTab;
      const isActive = key === this._activeTab;
      tab.classList.toggle("journal-tab--active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");

      const countEl = tab.querySelector("[data-tab-count]");
      if (countEl) {
        countEl.textContent = String(key === "notes" ? notesCount : (counts[key] ?? 0));
      }
    }
  }
}
