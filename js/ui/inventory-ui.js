/**
 * BLOK C — Antaramuka Inventori & Penggunaan Item (Phase 05 / Milestone 01 & 02)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memaparkan senarai item dalam beg pemain, butiran item terpilih, tindakan Guna Item
 * mengikut lokasi semasa, pembuangan item dibenarkan, dan paparan kosong yang kemas.
 */

import { EVENTS } from "../core/event-bus.js";

export class InventoryUI {
  /**
   * @param {{ engine: import("../engine/game-engine.js").GameEngine, navigation: import("./navigation-controller.js").NavigationController }} options
   */
  constructor({ engine, navigation }) {
    this._engine = engine;
    this._navigation = navigation;
    this._eventBus = engine.getEventBus();
    this._inventory = engine.getModule("inventory");
    this._exploration = engine.getModule("exploration");
  }

  init() {
    this._bindControls();
    this._bindEvents();
    this.syncBadge();
  }

  _bindControls() {
    const dockBtn = document.getElementById("dock-btn-inventory");
    const btnCloseDoc = document.getElementById("btn-close-inv-doc");

    dockBtn?.addEventListener("click", () => {
      this._clearFeedback();
      this.render();
      this._navigation.navigateTo("inventory-screen");
    });

    btnCloseDoc?.addEventListener("click", () => {
      const viewer = document.getElementById("inv-document-viewer");
      if (viewer) viewer.hidden = true;
    });
  }

  _bindEvents() {
    this._eventBus.on(EVENTS.INVENTORY_UPDATED, () => {
      this.syncBadge();
      if (this._navigation.getCurrentScreen() === "inventory-screen") {
        this.render();
      }
    });

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "inventory-screen") {
        this.render();
      }
    });
  }

  syncBadge() {
    const badge = document.getElementById("dock-inventory-count");
    if (badge) {
      badge.textContent = String(this._inventory.getAllItems().length);
    }
  }

  render() {
    this.syncBadge();

    const listEl = document.getElementById("inventory-items-list");
    const detailEl = document.getElementById("inventory-detail-panel");
    const locLabel = document.getElementById("inventory-current-location");
    if (!listEl) return;

    const currentLoc = this._exploration.getCurrentLocation();
    if (locLabel) {
      locLabel.textContent = `Lokasi semasa: ${currentLoc ? currentLoc.name : "-"}`;
    }

    const items = this._inventory.getAllItems();
    listEl.innerHTML = "";

    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-panel";
      empty.innerHTML = `
        <p class="empty-panel__title">Beg kau masih kosong</p>
        <p class="empty-panel__text">Tiada item dikutip setakat ini. Terokai bilik dan objek di BLOK C jika kau ingin mencari barang berguna.</p>
      `;
      listEl.appendChild(empty);
      if (detailEl) detailEl.hidden = true;
      return;
    }

    let selected = this._inventory.getSelectedItem();
    if (!selected) {
      selected = this._inventory.selectItem(items[0].id);
    }

    for (const item of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `inv-item-btn${selected && selected.id === item.id ? " inv-item-btn--selected" : ""}`;
      btn.dataset.itemId = item.id;

      const thumb = document.createElement("span");
      thumb.className = "inv-item-thumb";
      if (item.iconRef) {
        const img = document.createElement("img");
        img.src = item.iconRef;
        img.alt = "";
        img.loading = "lazy";
        img.className = "inv-item-thumb__img";
        img.onerror = () => {
          img.remove();
          thumb.textContent = "\u25C8";
        };
        thumb.appendChild(img);
      } else {
        thumb.textContent = "\u25C8";
      }

      const left = document.createElement("span");
      left.className = "inv-item-btn__main";

      const title = document.createElement("span");
      title.className = "inv-item-btn__name";
      title.textContent = item.quantity > 1 ? `${item.name} (x${item.quantity})` : item.name;

      const meta = document.createElement("span");
      meta.className = "inv-item-btn__meta";
      meta.textContent = `${item.categoryLabel || item.category} • ${item.acquiredLocationName || "-"}`;

      left.append(title, meta);

      const statePill = document.createElement("span");
      statePill.className = "mini-badge";
      statePill.textContent = item.usedCount > 0 ? "Digunakan" : "Sedia";

      btn.append(thumb, left, statePill);
      btn.addEventListener("click", () => {
        this._inventory.selectItem(item.id);
        this._clearFeedback();
        this.render();
      });

      listEl.appendChild(btn);
    }

    if (selected && detailEl) {
      this._renderItemDetail(selected, detailEl);
    }
  }

  _renderItemDetail(item, detailEl) {
    detailEl.hidden = false;
    const previewWrap = document.getElementById("inv-detail-preview");
    const previewImg = document.getElementById("inv-detail-image");
    if (previewWrap && previewImg) {
      if (item.iconRef) {
        previewImg.src = item.iconRef;
        previewImg.alt = item.name;
        previewWrap.hidden = false;
        previewImg.onerror = () => { previewWrap.hidden = true; };
      } else {
        previewWrap.hidden = true;
      }
    }

    const nameEl = document.getElementById("inv-detail-name");
    const catEl = document.getElementById("inv-detail-category");
    const descEl = document.getElementById("inv-detail-desc");
    const metaEl = document.getElementById("inv-detail-meta");
    const hintEl = document.getElementById("inv-detail-hint");
    const actionsEl = document.getElementById("inv-detail-actions");

    if (nameEl) nameEl.textContent = item.name;
    if (catEl) catEl.textContent = item.categoryLabel || item.category;
    if (descEl) descEl.textContent = item.description;
    if (metaEl) {
      metaEl.textContent = `Ditemui di ${item.acquiredLocationName || "-"} (${item.acquiredChapterCode || "-"})`;
    }
    if (hintEl) {
      hintEl.textContent = item.usageHint || "";
      hintEl.hidden = !item.usageHint;
    }

    if (actionsEl) {
      actionsEl.innerHTML = "";

      if (item.usable) {
        const useBtn = document.createElement("button");
        useBtn.type = "button";
        useBtn.id = "btn-use-selected-item";
        useBtn.className = "btn btn--primary btn--sm";
        useBtn.textContent = "Guna Item";
        useBtn.addEventListener("click", () => {
          const outcome = this._inventory.useItem(item.id);
          this._renderUseOutcome(outcome);
          this.render();
        });
        actionsEl.appendChild(useBtn);
      }

      if (item.removable) {
        const dropBtn = document.createElement("button");
        dropBtn.type = "button";
        dropBtn.id = "btn-remove-selected-item";
        dropBtn.className = "btn btn--ghost btn--sm";
        dropBtn.textContent = "Keluarkan";
        dropBtn.addEventListener("click", () => {
          const res = this._inventory.removeItem(item.id);
          this._showFeedback(res.message, !res.ok);
          this.render();
        });
        actionsEl.appendChild(dropBtn);
      }
    }
  }

  _renderUseOutcome(outcome) {
    if (!outcome) return;
    const extra = Array.isArray(outcome.feedback) && outcome.feedback.length > 0
      ? ` (${outcome.feedback.join(" • ")})`
      : "";
    this._showFeedback(`${outcome.message}${extra}`, !outcome.ok);

    const viewer = document.getElementById("inv-document-viewer");
    const docTitle = document.getElementById("inv-doc-title");
    const docBody = document.getElementById("inv-doc-body");

    if (viewer) {
      if (outcome.ok && outcome.documentContent) {
        if (docTitle) docTitle.textContent = outcome.documentTitle || "Catatan";
        if (docBody) docBody.textContent = outcome.documentContent;
        viewer.hidden = false;
      } else {
        viewer.hidden = true;
      }
    }
  }

  _showFeedback(message, isWarn = false) {
    const box = document.getElementById("inventory-feedback");
    if (!box) return;
    box.textContent = message;
    box.classList.toggle("explore-result--warn", Boolean(isWarn));
    box.hidden = false;
  }

  _clearFeedback() {
    const box = document.getElementById("inventory-feedback");
    const viewer = document.getElementById("inv-document-viewer");
    if (box) box.hidden = true;
    if (viewer) viewer.hidden = true;
  }
}
