/**
 * BLOK C — Antaramuka Simpanan Manual, Autosave, Muatkan & Padam (Phase 08 / Milestone 02–03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus skrin Simpan Permainan (dari gameplay) dan skrin Muatkan Permainan
 * (dari Menu Utama) dengan maklumat sebenar (nama, chapter, lokasi, tarikh, masa bermain),
 * pengesahan tindih slot, pengesahan muatkan jika ada perubahan belum disimpan,
 * pengesahan padam, dan penunjuk autosave halus tanpa mengganggu bacaan.
 */

import { EVENTS } from "../core/event-bus.js";
import { SAVE_SLOT_STATUS } from "../systems/save-system.js";

function formatTimestamp(isoString) {
  if (!isoString) return "Tarikh tidak direkodkan";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "Tarikh tidak sah";
  try {
    return d.toLocaleString("ms-MY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return d.toISOString();
  }
}

function formatPlaytime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) return `${hrs}j ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs} saat`;
}

export class SaveUI {
  /**
   * @param {{ engine: import("../engine/game-engine.js").GameEngine, navigation: import("./navigation-controller.js").NavigationController }} options
   */
  constructor({ engine, navigation }) {
    this._engine = engine;
    this._navigation = navigation;
    this._eventBus = engine.getEventBus();
    this._saveSystem = engine.getModule("saveSystem");

    this._pendingAction = null; // { mode: "overwrite"|"delete"|"load", key: string, slotNumber?: number }
    this._autosaveTimer = null;
  }

  init() {
    this._bindControls();
    this._bindEvents();
  }

  _bindControls() {
    const btnOpenSave = document.getElementById("btn-gameplay-save");
    const btnRefreshLoad = document.getElementById("btn-refresh-saves");
    const btnTriggerAutosave = document.getElementById("btn-manual-autosave");

    btnOpenSave?.addEventListener("click", () => {
      this._pendingAction = null;
      this.renderSaveManager();
      this._navigation.navigateTo("save-game");
    });

    btnRefreshLoad?.addEventListener("click", () => {
      this._pendingAction = null;
      this.renderLoadScreen();
      this._setFeedback("load-status-message", "Senarai simpanan telah disemak semula.");
    });

    btnTriggerAutosave?.addEventListener("click", () => {
      const res = this._saveSystem.autosave("manual_checkpoint");
      this._setFeedback("save-status-message", res.message || "Gagal menyimpan secara automatik.", !res.ok);
      this.renderSaveManager();
    });
  }

  _bindEvents() {
    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      this._pendingAction = null;
      if (to === "save-game") {
        this.renderSaveManager();
      } else if (to === "load-game") {
        this.renderLoadScreen();
      }
    });

    this._eventBus.on(EVENTS.AUTOSAVE_TRIGGERED, () => {
      this._flashAutosaveIndicator();
      if (this._navigation.getCurrentScreen() === "save-game") {
        this.renderSaveManager();
      }
    });

    this._eventBus.on(EVENTS.SAVE_CREATED, () => {
      if (this._navigation.getCurrentScreen() === "save-game") {
        this.renderSaveManager();
      }
    });

    this._eventBus.on(EVENTS.SAVE_DELETED, () => {
      if (this._navigation.getCurrentScreen() === "save-game") {
        this.renderSaveManager();
      } else if (this._navigation.getCurrentScreen() === "load-game") {
        this.renderLoadScreen();
      }
    });
  }

  _flashAutosaveIndicator() {
    const badge = document.getElementById("hud-autosave-indicator");
    if (!badge) return;
    badge.textContent = "Disimpan automatik";
    badge.hidden = false;

    if (this._autosaveTimer !== null) {
      window.clearTimeout(this._autosaveTimer);
    }
    this._autosaveTimer = window.setTimeout(() => {
      badge.hidden = true;
      this._autosaveTimer = null;
    }, 2600);
  }

  _setFeedback(elId, message, isError = false) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = message;
    el.classList.toggle("panel-status--error", Boolean(isError));
  }

  /**
   * Memaparkan skrin Simpan & Urus Slot Permainan (semasa dalam sesi gameplay).
   */
  renderSaveManager() {
    const container = document.getElementById("save-slots-container");
    const statusEl = document.getElementById("save-status-message");
    if (!container) return;

    const summary = this._saveSystem.getAllSlotsSummary();
    container.innerHTML = "";

    if (!summary.storageAvailable) {
      container.innerHTML = `
        <div class="empty-panel empty-panel--warn">
          <p class="empty-panel__title">LocalStorage tidak tersedia</p>
          <p class="empty-panel__text">Pelayar ini menyekat storan tempatan. Kemajuan permainan tidak dapat disimpan.</p>
        </div>
      `;
      if (statusEl) statusEl.textContent = "Akses storan tempatan disekat oleh pelayar.";
      return;
    }

    const canSave = this._saveSystem.canSaveCurrentState();
    if (statusEl && !statusEl.textContent.trim()) {
      statusEl.textContent = this._saveSystem.hasUnsavedChanges()
        ? "Terdapat kemajuan baharu yang belum disimpan secara manual."
        : "Pilih slot simpanan untuk merekodkan kemajuan semasa.";
    }

    for (const slot of summary.slots) {
      container.appendChild(this._buildSlotCard(slot, {
        allowSave: slot.type === "manual" && canSave.allowed,
        context: "save-game"
      }));
    }
  }

  /**
   * Memaparkan skrin Muatkan Permainan (dari Menu Utama atau semasa permainan).
   */
  renderLoadScreen() {
    const container = document.getElementById("load-slots-container");
    const statusEl = document.getElementById("load-status-message");
    if (!container) return;

    const summary = this._saveSystem.getAllSlotsSummary();
    container.innerHTML = "";

    if (!summary.storageAvailable) {
      container.innerHTML = `
        <div class="empty-panel empty-panel--warn">
          <p class="empty-panel__title">LocalStorage tidak dapat diakses</p>
          <p class="empty-panel__text">Pelayar ini menyekat akses penyimpanan tempatan. Sila benarkan storan pelayar untuk memuatkan fail simpanan.</p>
        </div>
      `;
      if (statusEl) statusEl.textContent = "Akses storan tempatan disekat.";
      return;
    }

    const nonEmpty = summary.slots.filter((s) => s.status !== SAVE_SLOT_STATUS.EMPTY);
    if (nonEmpty.length === 0) {
      container.innerHTML = `
        <div class="empty-panel">
          <p class="empty-panel__title">Belum ada fail simpanan ditemui</p>
          <p class="empty-panel__text">Tiada rekod simpanan permainan pada pelayar ini buat masa sekarang. Fail simpanan sebenar akan dipaparkan di sini selepas permainan disimpan.</p>
        </div>
      `;
      if (statusEl) statusEl.textContent = "0 fail simpanan ditemui dalam LocalStorage.";
      return;
    }

    for (const slot of nonEmpty) {
      container.appendChild(this._buildSlotCard(slot, {
        allowSave: false,
        context: "load-game"
      }));
    }

    if (statusEl) {
      statusEl.textContent = `${summary.validSaves.length} fail simpanan sah ditemui${summary.corruptSlots.length > 0 ? ` (${summary.corruptSlots.length} rosak/tidak serasi)` : ""}.`;
    }
  }

  _buildSlotCard(slot, { allowSave, context }) {
    const card = document.createElement("article");
    const statusClass = slot.status === SAVE_SLOT_STATUS.VALID
      ? "save-card--valid"
      : slot.status === SAVE_SLOT_STATUS.EMPTY
        ? "save-card--empty"
        : "save-card--corrupt";
    card.className = `save-card save-card--rich ${statusClass}`;
    card.dataset.slotKey = slot.key;
    card.dataset.slotStatus = slot.status;

    const top = document.createElement("div");
    top.className = "save-card__header";

    const title = document.createElement("h3");
    title.className = "save-card__title";
    title.textContent = slot.status === SAVE_SLOT_STATUS.VALID
      ? `${slot.label} — ${slot.playerName}`
      : slot.label;

    const badge = document.createElement("span");
    badge.className = `mini-badge save-badge--${slot.status}`;
    badge.textContent = slot.status === SAVE_SLOT_STATUS.VALID
      ? (slot.type === "autosave" ? "Autosave" : "Disimpan")
      : slot.status === SAVE_SLOT_STATUS.EMPTY
        ? "Kosong"
        : slot.status === SAVE_SLOT_STATUS.INCOMPATIBLE
          ? "Tidak Serasi"
          : "Rosak";

    top.append(title, badge);
    card.appendChild(top);

    const body = document.createElement("div");
    body.className = "save-card__info";

    if (slot.status === SAVE_SLOT_STATUS.VALID) {
      const meta = document.createElement("p");
      meta.className = "save-card__meta";
      meta.textContent = `${slot.chapterCode}: ${slot.chapterTitle} • ${slot.locationName}`;

      const time = document.createElement("p");
      time.className = "save-card__time";
      const playLabel = formatPlaytime(slot.playtimeSeconds);
      time.textContent = playLabel
        ? `Disimpan: ${formatTimestamp(slot.savedAt)} • Masa: ${playLabel} • Bukti: ${slot.evidenceCount}`
        : `Disimpan: ${formatTimestamp(slot.savedAt)} • Bukti: ${slot.evidenceCount}`;

      body.append(meta, time);
    } else if (slot.status === SAVE_SLOT_STATUS.EMPTY) {
      const emptyNote = document.createElement("p");
      emptyNote.className = "save-card__meta";
      emptyNote.textContent = "Tiada data disimpan dalam slot ini.";
      body.appendChild(emptyNote);
    } else {
      const errNote = document.createElement("p");
      errNote.className = "save-card__meta";
      errNote.textContent = `${slot.reason || "Fail simpanan tidak dapat dibaca."} Data asal tidak dipadam secara automatik.`;
      body.appendChild(errNote);
    }

    card.appendChild(body);

    // Kawasan pengesahan sebaris (tindih / muatkan dengan perubahan belum disimpan / padam)
    if (this._pendingAction && this._pendingAction.key === slot.key) {
      const confirmBox = document.createElement("div");
      confirmBox.className = "save-confirm-bar";

      const msg = document.createElement("p");
      msg.className = "save-confirm-bar__text";
      if (this._pendingAction.mode === "overwrite") {
        msg.textContent = `Tindih data sedia ada dalam ${slot.label}?`;
      } else if (this._pendingAction.mode === "delete") {
        msg.textContent = `Padam fail dalam ${slot.label} secara kekal?`;
      } else {
        msg.textContent = "Ada kemajuan semasa yang belum disimpan. Teruskan muatkan slot ini?";
      }

      const confirmBtns = document.createElement("div");
      confirmBtns.className = "explore-card__actions";

      const yesBtn = document.createElement("button");
      yesBtn.type = "button";
      yesBtn.className = "explore-action-btn explore-action-btn--accent";
      yesBtn.dataset.confirmAction = this._pendingAction.mode;
      yesBtn.textContent = this._pendingAction.mode === "delete"
        ? "Sahkan Padam"
        : this._pendingAction.mode === "overwrite"
          ? "Sahkan Tindih"
          : "Sahkan Muatkan";

      yesBtn.addEventListener("click", () => {
        const pending = this._pendingAction;
        this._pendingAction = null;
        if (pending.mode === "overwrite") {
          const res = this._saveSystem.saveManual(pending.slotNumber, { allowOverwrite: true });
          this._setFeedback("save-status-message", res.message, !res.ok);
          this.renderSaveManager();
        } else if (pending.mode === "delete") {
          const res = this._saveSystem.deleteSave(pending.key, { confirmed: true });
          this._setFeedback(
            context === "save-game" ? "save-status-message" : "load-status-message",
            res.message,
            !res.ok
          );
          if (context === "save-game") this.renderSaveManager();
          else this.renderLoadScreen();
        } else if (pending.mode === "load") {
          this._executeLoad(pending.key, context);
        }
      });

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "explore-action-btn";
      cancelBtn.textContent = "Batal";
      cancelBtn.addEventListener("click", () => {
        this._pendingAction = null;
        if (context === "save-game") this.renderSaveManager();
        else this.renderLoadScreen();
      });

      confirmBtns.append(yesBtn, cancelBtn);
      confirmBox.append(msg, confirmBtns);
      card.appendChild(confirmBox);
      return card;
    }

    // Butang tindakan standard
    const actions = document.createElement("div");
    actions.className = "explore-card__actions";

    if (allowSave) {
      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "explore-action-btn explore-action-btn--accent";
      saveBtn.dataset.saveSlot = String(slot.slotNumber);
      saveBtn.textContent = slot.status === SAVE_SLOT_STATUS.EMPTY ? "Simpan Di Sini" : "Tindih Simpanan";
      saveBtn.addEventListener("click", () => {
        const res = this._saveSystem.saveManual(slot.slotNumber, { allowOverwrite: false });
        if (res.requiresConfirmation) {
          this._pendingAction = { mode: "overwrite", key: slot.key, slotNumber: slot.slotNumber };
          this.renderSaveManager();
        } else {
          this._setFeedback("save-status-message", res.message, !res.ok);
          this.renderSaveManager();
        }
      });
      actions.appendChild(saveBtn);
    }

    if (slot.status === SAVE_SLOT_STATUS.VALID) {
      const loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = allowSave ? "explore-action-btn" : "explore-action-btn explore-action-btn--accent";
      loadBtn.dataset.loadKey = slot.key;
      loadBtn.textContent = "Muatkan";
      loadBtn.addEventListener("click", () => {
        if (context === "save-game" && this._saveSystem.hasUnsavedChanges()) {
          this._pendingAction = { mode: "load", key: slot.key };
          this.renderSaveManager();
          return;
        }
        this._executeLoad(slot.key, context);
      });
      actions.appendChild(loadBtn);
    }

    if (slot.status !== SAVE_SLOT_STATUS.EMPTY) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "explore-action-btn explore-action-btn--quiet";
      delBtn.dataset.deleteKey = slot.key;
      delBtn.textContent = "Padam";
      delBtn.addEventListener("click", () => {
        this._pendingAction = { mode: "delete", key: slot.key };
        if (context === "save-game") this.renderSaveManager();
        else this.renderLoadScreen();
      });
      actions.appendChild(delBtn);
    }

    if (actions.children.length > 0) {
      card.appendChild(actions);
    }

    return card;
  }

  _executeLoad(slotKey, context) {
    const res = this._saveSystem.loadSave(slotKey);
    if (!res.ok) {
      this._setFeedback(
        context === "save-game" ? "save-status-message" : "load-status-message",
        res.message || "Gagal memuatkan fail simpanan.",
        true
      );
      return;
    }
    this._navigation.navigateTo("gameplay");
  }
}
