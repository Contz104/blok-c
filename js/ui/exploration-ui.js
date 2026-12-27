/**
 * BLOK C — Antaramuka Penerokaan Berasaskan Cerita & Interaksi Kontekstual (v1.0.4)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memaparkan pilihan interaksi persekitaran HANYA apabila situasi cerita semasa
 * membenarkannya (berdasarkan explorationContext pada baris cerita).
 * Menggunakan semula ExplorationEngine, InteractionEngine, LocationFoundation,
 * dan InspectionRngSystem tanpa menu "Teroka" bebas yang terasing daripada cerita.
 */

import { EVENTS } from "../core/event-bus.js";
import { LOCATION_ACCESS } from "../engine/exploration-engine.js";

const CLASSIFICATION_LABELS = Object.freeze({
  main: "Utama",
  main_story: "Utama",
  optional: "Pilihan",
  secret: "Rahsia"
});

export class ExplorationUI {
  /**
   * @param {{ engine: import("../engine/game-engine.js").GameEngine, navigation: import("./navigation-controller.js").NavigationController }} options
   */
  constructor({ engine, navigation }) {
    this._engine = engine;
    this._navigation = navigation;
    this._eventBus = engine.getEventBus();
    this._stateManager = engine.getModule("state");
    this._exploration = engine.getModule("exploration");
    this._interaction = engine.getModule("interaction");
    this._dialogue = engine.getModule("dialogue");

    this._activeContext = null;
    this._activeSideLocationId = null;
    this._storyRoomOpen = true;
  }

  init() {
    this._bindControls();
    this._bindEvents();
    this._syncDockBadges();
  }

  _bindControls() {
    const dockProgress = document.getElementById("dock-btn-progress");
    const btnStoryRoomToggle = document.getElementById("btn-story-room-toggle");
    const btnCloseStoryDoc = document.getElementById("btn-close-story-doc");

    btnStoryRoomToggle?.addEventListener("click", () => {
      this._setStoryRoomOpen(!this._storyRoomOpen);
    });

    btnCloseStoryDoc?.addEventListener("click", () => {
      const docBox = document.getElementById("story-room-doc-viewer");
      if (docBox) docBox.hidden = true;
    });

    dockProgress?.addEventListener("click", () => {
      this.renderProgressScreen();
      this._navigation.navigateTo("exploration-progress");
    });
  }

  _bindEvents() {
    this._eventBus.on(EVENTS.DIALOGUE_STARTED, () => {
      this._resetContextualPanel();
      this._ensureDialogueStageOnly();
      this._syncDockBadges();
    });

    this._eventBus.on(EVENTS.DIALOGUE_LINE, (entry) => {
      // Jika pemain berada di bilik sampingan (contoh: tandas/bilik terkunci), pulang ke lokasi asal cerita sebelum baris baharu
      if (this._activeSideLocationId && this._activeContext?.locationId) {
        this._stateManager.setCurrentLocation(this._activeContext.locationId);
        this._activeSideLocationId = null;
      }

      if (entry && entry.explorationContext) {
        this._activateStoryContext(entry.explorationContext);
      } else {
        this._resetContextualPanel();
      }
      this._syncDockBadges();
    });

    this._eventBus.on(EVENTS.DIALOGUE_ENDED, () => {
      if (this._activeSideLocationId && this._activeContext?.locationId) {
        this._stateManager.setCurrentLocation(this._activeContext.locationId);
        this._activeSideLocationId = null;
      }
      this._resetContextualPanel();
      this._syncDockBadges();
    });

    this._eventBus.on(EVENTS.EXPLORATION_UPDATED, () => {
      this._syncDockBadges();
      if (this._activeContext) {
        this._renderContextualPanel();
      }
      if (this._navigation.getCurrentScreen() === "exploration-progress") {
        this.renderProgressScreen();
      }
    });

    this._eventBus.on(EVENTS.LOCATION_UNLOCKED, () => {
      if (this._activeContext) {
        this._renderContextualPanel();
      }
      this._syncDockBadges();
    });

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "gameplay") {
        this._ensureDialogueStageOnly();
        this._syncDockBadges();
        const activeEntry = this._dialogue.getCurrentEntry();
        if (this._dialogue.isActive() && activeEntry?.explorationContext) {
          if (!this._activeContext) {
            this._activateStoryContext(activeEntry.explorationContext);
          } else {
            this._renderContextualPanel();
          }
        } else {
          this._resetContextualPanel();
        }
      } else if (to === "exploration-progress") {
        this.renderProgressScreen();
      }
    });
  }

  _ensureDialogueStageOnly() {
    const dlgStage = document.getElementById("dialogue-stage");
    const expStage = document.getElementById("exploration-stage");
    if (dlgStage) dlgStage.hidden = false;
    if (expStage) expStage.hidden = true;
  }

  /**
   * Mengaktifkan panel interaksi kontekstual apabila baris cerita semasa mempunyai explorationContext.
   * @param {object} context
   */
  _activateStoryContext(context) {
    this._activeContext = context;
    this._activeSideLocationId = null;
    this._clearStoryRoomResult();

    if (context.locationId && this._stateManager.getSection("currentLocation") !== context.locationId) {
      this._stateManager.setCurrentLocation(context.locationId);
    }

    this._storyRoomOpen = true;
    this._renderContextualPanel();
  }

  _resetContextualPanel() {
    this._activeContext = null;
    this._activeSideLocationId = null;
    this._clearStoryRoomResult();
    const panel = document.getElementById("story-room-panel");
    if (panel) panel.hidden = true;
  }

  _setStoryRoomOpen(isOpen) {
    this._storyRoomOpen = Boolean(isOpen);
    const drawer = document.getElementById("story-room-drawer");
    const toggleBtn = document.getElementById("btn-story-room-toggle");

    if (drawer) drawer.hidden = !this._storyRoomOpen;
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-expanded", String(this._storyRoomOpen));
      toggleBtn.textContent = this._storyRoomOpen ? "Sembunyi" : "Papar";
    }
  }

  _getEffectiveLocationId() {
    return this._activeSideLocationId || this._activeContext?.locationId || this._stateManager.getSection("currentLocation");
  }

  _getContextualObjects() {
    const locId = this._getEffectiveLocationId();
    const allAtLoc = this._interaction.getObjectsAtLocation(locId);

    // Jika berada di bilik utama cerita, tapis mengikut allowedObjects supaya sentiasa selari situasi cerita
    if (!this._activeSideLocationId && Array.isArray(this._activeContext?.allowedObjects)) {
      const allowed = new Set(this._activeContext.allowedObjects);
      return allAtLoc.filter((obj) => allowed.has(obj.id));
    }

    return allAtLoc;
  }

  _renderContextualPanel() {
    const panel = document.getElementById("story-room-panel");
    const labelEl = document.getElementById("story-room-toggle-label");
    const countEl = document.getElementById("story-room-count-badge");
    const hintEl = document.getElementById("story-room-hint");
    if (!panel || !this._activeContext || !this._dialogue.isActive()) {
      if (panel) panel.hidden = true;
      return;
    }

    const effectiveLocId = this._getEffectiveLocationId();
    const effectiveLoc = this._exploration.getLocation(effectiveLocId);
    const objects = this._getContextualObjects();
    const sideLocations = Array.isArray(this._activeContext.allowSideLocations)
      ? this._activeContext.allowSideLocations
      : [];

    if (objects.length === 0 && sideLocations.length === 0 && !this._activeSideLocationId) {
      panel.hidden = true;
      return;
    }

    panel.hidden = false;
    this._setStoryRoomOpen(this._storyRoomOpen);

    if (labelEl) {
      labelEl.textContent = this._activeSideLocationId
        ? `Di Dalam ${effectiveLoc?.name || effectiveLocId}`
        : (this._activeContext.title || `Periksa ${effectiveLoc?.name || "Sekeliling"}`);
    }

    if (countEl) {
      countEl.textContent = `${objects.length} objek`;
    }

    if (hintEl) {
      hintEl.textContent = this._activeSideLocationId
        ? (effectiveLoc?.shortDescription || "Kau sedang memeriksa kawasan berhampiran. Keluar semula bila selesai.")
        : (this._activeContext.prompt || "Kau boleh memeriksa objek yang tersedia atau terus abaikan dan sambung cerita.");
    }

    this._renderSideNavigation(sideLocations, effectiveLoc);
    this._renderStoryRoomObjects(objects);
  }

  _renderSideNavigation(sideLocationIds, currentLoc) {
    const navEl = document.getElementById("story-room-side-nav");
    if (!navEl) return;

    navEl.innerHTML = "";

    // Jika sedang berada di bilik sampingan (contoh: Tandas Asrama / Bilik Lama Terkunci), beri butang keluar kembali ke bilik cerita utama
    if (this._activeSideLocationId && this._activeContext?.locationId) {
      const mainLoc = this._exploration.getLocation(this._activeContext.locationId);
      const leaveBtn = document.createElement("button");
      leaveBtn.type = "button";
      leaveBtn.className = "explore-action-btn explore-action-btn--accent";
      leaveBtn.dataset.storyLeaveSide = "true";
      leaveBtn.textContent = `\u2190 Keluar dari ${currentLoc?.name || "Bilik"} (Kembali ke ${mainLoc?.name || "Asal"})`;
      leaveBtn.addEventListener("click", () => {
        this._activeSideLocationId = null;
        this._stateManager.setCurrentLocation(this._activeContext.locationId);
        this._clearStoryRoomResult();
        this._renderContextualPanel();
      });
      navEl.appendChild(leaveBtn);
      navEl.hidden = false;
      return;
    }

    if (!Array.isArray(sideLocationIds) || sideLocationIds.length === 0) {
      navEl.hidden = true;
      return;
    }

    let renderedCount = 0;
    for (const targetId of sideLocationIds) {
      const targetLoc = this._exploration.getLocation(targetId);
      if (!targetLoc) continue;

      const access = this._exploration.evaluateLocationAccess(targetId);
      // Sembunyikan bilik rahsia yang belum dibuka petunjuknya
      if (targetLoc.category === "secret" && access.status === LOCATION_ACCESS.LOCKED) {
        continue;
      }

      if (access.status === LOCATION_ACCESS.AVAILABLE) {
        const enterBtn = document.createElement("button");
        enterBtn.type = "button";
        enterBtn.className = "explore-action-btn explore-action-btn--accent";
        enterBtn.dataset.storyEnterSide = targetId;
        enterBtn.textContent = `Masuk ke ${targetLoc.name}`;
        enterBtn.addEventListener("click", () => {
          const moveRes = this._exploration.moveTo(targetId);
          if (moveRes.ok) {
            this._activeSideLocationId = targetId;
            this._clearStoryRoomResult();
            this._renderContextualPanel();
          } else {
            this._renderStoryRoomResult({ ok: false, message: moveRes.message || access.reason });
          }
        });
        navEl.appendChild(enterBtn);
        renderedCount += 1;
      } else if (access.status === LOCATION_ACCESS.UNLOCKABLE_WITH_ITEM) {
        const unlockBtn = document.createElement("button");
        unlockBtn.type = "button";
        unlockBtn.className = "explore-action-btn explore-action-btn--accent";
        unlockBtn.dataset.storyUnlockSide = targetId;
        unlockBtn.textContent = `Buka Kunci ${targetLoc.name}`;
        unlockBtn.addEventListener("click", () => {
          const res = this._exploration.unlockLocation(targetId);
          this._renderStoryRoomResult({
            ok: res.ok,
            objectName: targetLoc.name,
            actionLabel: "Buka Kunci",
            text: res.message,
            message: res.message,
            feedback: []
          });
          this._renderContextualPanel();
        });
        navEl.appendChild(unlockBtn);
        renderedCount += 1;
      }
    }

    navEl.hidden = renderedCount === 0;
  }

  _renderStoryRoomObjects(objects) {
    const container = document.getElementById("story-room-objects");
    if (!container) return;

    container.innerHTML = "";

    for (const obj of objects) {
      const card = document.createElement("article");
      card.className = `explore-card explore-card--compact${obj.inspected ? " explore-card--inspected" : ""}`;
      card.dataset.storyObjectId = obj.id;

      const head = document.createElement("div");
      head.className = "explore-card__head";

      const title = document.createElement("h4");
      title.className = "explore-card__title";
      title.textContent = obj.name;

      const badges = document.createElement("div");
      badges.className = "explore-card__badges";

      const classBadge = document.createElement("span");
      classBadge.className = `mini-badge mini-badge--${obj.classification}`;
      classBadge.textContent = CLASSIFICATION_LABELS[obj.classification] || "Pilihan";
      badges.appendChild(classBadge);

      if (obj.inspected) {
        const doneBadge = document.createElement("span");
        doneBadge.className = "mini-badge mini-badge--seen";
        doneBadge.textContent = "Diperiksa";
        badges.appendChild(doneBadge);
      }

      head.append(title, badges);

      const desc = document.createElement("p");
      desc.className = "explore-card__desc";
      desc.textContent = obj.description;

      const actionsRow = document.createElement("div");
      actionsRow.className = "explore-card__actions";

      for (const act of obj.availableActions) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `explore-action-btn${act.type === "take" || act.type === "unlock" ? " explore-action-btn--accent" : ""}`;
        btn.dataset.storyObject = obj.id;
        btn.dataset.storyAction = act.type;
        btn.textContent = act.label;

        btn.addEventListener("click", () => {
          const result = this._interaction.interact(obj.id, act.type);
          this._renderStoryRoomResult(result);
          this._renderContextualPanel();
          this._syncDockBadges();
        });

        actionsRow.appendChild(btn);
      }

      card.append(head, desc, actionsRow);
      container.appendChild(card);
    }
  }

  _renderStoryRoomResult(result) {
    const box = document.getElementById("story-room-result");
    const titleEl = document.getElementById("story-room-result-title");
    const textEl = document.getElementById("story-room-result-text");
    const feedEl = document.getElementById("story-room-result-feedback");
    const docViewer = document.getElementById("story-room-doc-viewer");
    const docTitle = document.getElementById("story-room-doc-title");
    const docBody = document.getElementById("story-room-doc-body");
    if (!box || !result) return;

    box.hidden = false;
    box.classList.toggle("explore-result--warn", !result.ok);

    if (!result.ok) {
      if (titleEl) titleEl.textContent = "Tidak Dapat Dilakukan";
      if (textEl) textEl.textContent = result.message;
      if (feedEl) { feedEl.textContent = ""; feedEl.hidden = true; }
      if (docViewer) docViewer.hidden = true;
      this._renderRngCard("story-room-rng", null);
      return;
    }

    if (titleEl) titleEl.textContent = `${result.objectName} — ${result.actionLabel}`;
    if (textEl) textEl.textContent = result.text;

    if (feedEl) {
      if (Array.isArray(result.feedback) && result.feedback.length > 0) {
        feedEl.textContent = result.feedback.join(" • ");
        feedEl.hidden = false;
      } else {
        feedEl.textContent = "";
        feedEl.hidden = true;
      }
    }

    this._renderRngCard("story-room-rng", result.rngOutcome);

    if (docViewer) {
      if (result.documentContent) {
        if (docTitle) docTitle.textContent = result.documentTitle || result.objectName;
        if (docBody) docBody.textContent = result.documentContent;
        docViewer.hidden = false;
      } else {
        docViewer.hidden = true;
      }
    }

    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  _renderRngCard(cardId, rngOutcome) {
    const card = document.getElementById(cardId);
    const badgeEl = document.getElementById(`${cardId}-badge`);
    const deltaEl = document.getElementById(`${cardId}-delta`);
    const textEl = document.getElementById(`${cardId}-text`);
    const dlgEl = document.getElementById(`${cardId}-dialogue`);
    if (!card) return;

    if (!rngOutcome) {
      card.hidden = true;
      delete card.dataset.rngTier;
      if (dlgEl) { dlgEl.textContent = ""; dlgEl.hidden = true; }
      return;
    }

    card.dataset.rngTier = rngOutcome.tier || "ambience";
    if (badgeEl) badgeEl.textContent = `Kejadian Rawak • ${rngOutcome.badgeLabel}`;
    if (textEl) textEl.textContent = rngOutcome.text;

    if (dlgEl) {
      if (rngOutcome.dialogueResponse && rngOutcome.dialogueResponse.text) {
        dlgEl.textContent = `${rngOutcome.dialogueResponse.speakerName}: "${rngOutcome.dialogueResponse.text}"`;
        dlgEl.hidden = false;
      } else {
        dlgEl.textContent = "";
        dlgEl.hidden = true;
      }
    }

    if (deltaEl) {
      const parts = [];
      if (rngOutcome.fearDelta > 0) parts.push(`Ketakutan +${rngOutcome.fearDelta}`);
      else if (rngOutcome.fearDelta < 0) parts.push(`Ketakutan ${rngOutcome.fearDelta}`);
      if (rngOutcome.focusDelta > 0) parts.push(`Fokus +${rngOutcome.focusDelta}`);
      else if (rngOutcome.focusDelta < 0) parts.push(`Fokus ${rngOutcome.focusDelta}`);
      deltaEl.textContent = parts.join(" • ");
    }

    card.hidden = false;
  }

  _clearStoryRoomResult() {
    const box = document.getElementById("story-room-result");
    const docViewer = document.getElementById("story-room-doc-viewer");
    if (box) box.hidden = true;
    if (docViewer) docViewer.hidden = true;
    this._renderRngCard("story-room-rng", null);
  }

  _syncDockBadges() {
    const progress = this._exploration.getExplorationProgress();
    const progBadge = document.getElementById("dock-progress-pct");
    if (progBadge) {
      progBadge.textContent = `${progress.totals.overallPercent}%`;
    }
  }

  renderProgressScreen() {
    const progress = this._exploration.getExplorationProgress();
    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    set("prog-main-locations", `${progress.mainStory.locationsVisited} / ${progress.mainStory.locationsTotal}`);
    set("prog-main-objects", `${progress.mainStory.objectsInspected} / ${progress.mainStory.objectsTotal}`);
    set("prog-opt-locations", `${progress.optional.locationsVisited} / ${progress.optional.locationsTotal}`);
    set("prog-opt-objects", `${progress.optional.objectsInspected} / ${progress.optional.objectsTotal}`);
    set("prog-refused-count", `${progress.optional.refusedLocationsCount}`);
    set("prog-secret-locations", `${progress.secret.locationsFound} / ${progress.secret.locationsTotal}`);
    set("prog-secret-objects", `${progress.secret.objectsFound} / ${progress.secret.objectsTotal}`);
    set("prog-docs-read", `${progress.totals.documentsRead}`);
    set("prog-items-found", `${progress.totals.itemsDiscovered}`);
    set("prog-evidence-found", `${progress.totals.evidenceDiscovered}`);
    set("prog-overall-pct", `${progress.totals.overallPercent}%`);
  }
}
