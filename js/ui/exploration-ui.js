/**
 * BLOK C — Antaramuka Penerokaan, Navigasi & Interaksi Objek (Phase 04)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memaparkan lokasi semasa, objek persekitaran, pembaca dokumen rasmi,
 * navigasi laluan bersambung, kawasan terkunci, pilihan menolak kawasan (Player Freedom),
 * dan skrin ringkasan kemajuan penerokaan (Utama / Pilihan / Rahsia).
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
    this._storyEngine = engine.getModule("storyEngine");
    this._mode = "dialogue"; // "dialogue" | "explore"
    this._storyRoomOpen = false;
    this._lastStoryRoomLocationId = null;
  }

  init() {
    this._bindControls();
    this._bindEvents();
  }

  _bindControls() {
    const btnStartExplore = document.getElementById("btn-complete-explore");
    const dockExplore = document.getElementById("dock-btn-explore");
    const dockProgress = document.getElementById("dock-btn-progress");
    const dockChapters = document.getElementById("dock-btn-chapters");
    const btnPrevLoc = document.getElementById("btn-explore-prev-location");
    const btnCloseDoc = document.getElementById("btn-close-document");
    const btnExploreStory = document.getElementById("btn-explore-continue-story");
    const btnStoryRoomToggle = document.getElementById("btn-story-room-toggle");
    const btnCloseStoryDoc = document.getElementById("btn-close-story-doc");

    btnStoryRoomToggle?.addEventListener("click", () => {
      this._setStoryRoomOpen(!this._storyRoomOpen);
    });

    btnCloseStoryDoc?.addEventListener("click", () => {
      const docBox = document.getElementById("story-room-doc-viewer");
      if (docBox) docBox.hidden = true;
    });

    btnExploreStory?.addEventListener("click", () => {
      const nextPlayable = this._storyEngine?.getNextPlayableChapter();
      if (nextPlayable) {
        this._storyEngine.goToChapter(nextPlayable.chapter.id, { startOpeningScene: true });
      }
    });

    btnStartExplore?.addEventListener("click", () => {
      this.enterExplorationMode();
    });

    dockExplore?.addEventListener("click", () => {
      // Jika cerita sedang berjalan, buka panel Periksa Bilik terus di dalam cerita tanpa menghentikan dialog
      if (this._dialogue.isActive()) {
        this.enterDialogueMode();
        this._syncStoryRoomPanel();
        this._setStoryRoomOpen(!this._storyRoomOpen);
        if (this._storyRoomOpen) {
          document.getElementById("story-room-panel")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        return;
      }
      this.enterExplorationMode();
    });

    dockProgress?.addEventListener("click", () => {
      this.renderProgressScreen();
      this._navigation.navigateTo("exploration-progress");
    });

    dockChapters?.addEventListener("click", () => {
      this._navigation.navigateTo("chapters-overview");
    });

    btnPrevLoc?.addEventListener("click", () => {
      const res = this._exploration.goBackToPreviousLocation();
      if (res.ok) {
        this._showResultNotice(`Kau kembali ke ${res.location.name}.`);
        this.renderCurrentLocation();
      } else {
        this._showResultNotice(res.message, true);
      }
    });

    btnCloseDoc?.addEventListener("click", () => {
      const docBox = document.getElementById("exploration-document-viewer");
      if (docBox) docBox.hidden = true;
    });
  }

  _bindEvents() {
    this._eventBus.on(EVENTS.DIALOGUE_STARTED, () => {
      this.enterDialogueMode();
      this._setStoryRoomOpen(false);
      this._clearStoryRoomResult();
      this._syncStoryRoomPanel();
    });

    this._eventBus.on(EVENTS.DIALOGUE_LINE, () => {
      const locId = this._exploration.getCurrentLocation()?.id || null;
      if (locId && locId !== this._lastStoryRoomLocationId) {
        this._setStoryRoomOpen(false);
        this._clearStoryRoomResult();
      }
      this._syncStoryRoomPanel();
    });

    this._eventBus.on(EVENTS.DIALOGUE_ENDED, (summary) => {
      if (!summary?.nextSceneId) {
        this._setStoryRoomOpen(false);
        const panel = document.getElementById("story-room-panel");
        if (panel) panel.hidden = true;
      }
    });

    this._eventBus.on(EVENTS.LOCATION_CHANGED, () => {
      if (this._dialogue.isActive()) {
        this._syncStoryRoomPanel();
      }
    });

    this._eventBus.on(EVENTS.LOCATION_ENTERED, () => {
      if (this._mode === "explore") {
        this.renderCurrentLocation();
      } else if (this._dialogue.isActive()) {
        this._syncStoryRoomPanel();
      }
      this._syncDockBadges();
    });

    this._eventBus.on(EVENTS.LOCATION_UNLOCKED, () => {
      if (this._mode === "explore") {
        this.renderCurrentLocation();
      } else if (this._dialogue.isActive()) {
        this._syncStoryRoomPanel();
      }
      this._syncDockBadges();
    });

    this._eventBus.on(EVENTS.EXPLORATION_UPDATED, () => {
      this._syncDockBadges();
      if (this._dialogue.isActive() && this._storyRoomOpen) {
        this._syncStoryRoomPanel();
      }
      if (this._navigation.getCurrentScreen() === "exploration-progress") {
        this.renderProgressScreen();
      }
    });

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "gameplay") {
        this._syncDockBadges();
        if (this._mode === "explore") {
          this.renderCurrentLocation();
        } else if (this._dialogue.isActive()) {
          this._syncStoryRoomPanel();
        }
      } else if (to === "exploration-progress") {
        this.renderProgressScreen();
      }
    });
  }

  getMode() {
    return this._mode;
  }

  enterDialogueMode() {
    this._mode = "dialogue";
    const dlgStage = document.getElementById("dialogue-stage");
    const expStage = document.getElementById("exploration-stage");
    const dockExplore = document.getElementById("dock-btn-explore");

    if (dlgStage) dlgStage.hidden = false;
    if (expStage) expStage.hidden = true;
    dockExplore?.classList.remove("dock-btn--active");
    this._syncDockBadges();
  }

  enterExplorationMode() {
    this._mode = "explore";
    const dlgStage = document.getElementById("dialogue-stage");
    const expStage = document.getElementById("exploration-stage");
    const dockExplore = document.getElementById("dock-btn-explore");

    if (dlgStage) dlgStage.hidden = true;
    if (expStage) expStage.hidden = false;
    dockExplore?.classList.add("dock-btn--active");

    this._clearResultBox();
    this.renderCurrentLocation();
    this._syncDockBadges();
  }

  renderCurrentLocation() {
    const loc = this._exploration.getCurrentLocation();
    if (!loc) return;

    const stage = document.getElementById("exploration-stage");
    const nameEl = document.getElementById("explore-location-name");
    const floorEl = document.getElementById("explore-location-floor");
    const descEl = document.getElementById("explore-location-desc");
    const atmoEl = document.getElementById("explore-location-atmo");
    const headerLocEl = document.getElementById("gameplay-location-name");
    const prevBtn = document.getElementById("btn-explore-prev-location");
    const locVisualWrap = document.getElementById("explore-location-visual");
    const locVisualImg = document.getElementById("explore-location-img");

    if (stage) stage.dataset.locationMood = loc.moodPreset || "default";
    if (nameEl) nameEl.textContent = loc.name;
    if (floorEl) floorEl.textContent = loc.floor || "";
    if (descEl) descEl.textContent = loc.shortDescription || "";
    if (atmoEl) atmoEl.textContent = loc.atmosphereDescription || "";
    if (headerLocEl) headerLocEl.textContent = loc.name;
    if (prevBtn) prevBtn.hidden = !this._exploration.canGoBack();

    if (locVisualWrap && locVisualImg) {
      if (loc.visualRef) {
        locVisualImg.src = loc.visualRef;
        locVisualImg.alt = `Latar lokasi ${loc.name}`;
        locVisualWrap.hidden = false;
        locVisualImg.onerror = () => { locVisualWrap.hidden = true; };
      } else {
        locVisualWrap.hidden = true;
      }
    }

    this._renderObjects(loc.id);
    this._renderNavigationOptions(loc.id);
    this._syncStoryCta();
    this._syncDockBadges();
  }

  _syncStoryCta() {
    const ctaWrap = document.getElementById("explore-story-cta");
    const ctaBtn = document.getElementById("btn-explore-continue-story");
    if (!ctaWrap || !ctaBtn || !this._storyEngine) return;

    const nextPlayable = this._storyEngine.getNextPlayableChapter();
    if (nextPlayable) {
      ctaWrap.hidden = false;
      ctaBtn.textContent = `Teruskan Cerita: ${nextPlayable.chapter.code} — ${nextPlayable.chapter.title}`;
    } else {
      ctaWrap.hidden = true;
    }
  }

  _renderObjects(locationId) {
    const container = document.getElementById("explore-objects-list");
    if (!container) return;

    const objects = this._interaction.getObjectsAtLocation(locationId);
    container.innerHTML = "";

    if (objects.length === 0) {
      const empty = document.createElement("p");
      empty.className = "explore-empty";
      empty.textContent = "Tiada objek khusus untuk diperiksa di sini buat masa sekarang.";
      container.appendChild(empty);
      return;
    }

    for (const obj of objects) {
      const card = document.createElement("article");
      card.className = `explore-card${obj.inspected ? " explore-card--inspected" : ""}`;
      card.dataset.objectId = obj.id;

      const head = document.createElement("div");
      head.className = "explore-card__head";

      const title = document.createElement("h3");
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
        btn.dataset.objectId = obj.id;
        btn.dataset.actionType = act.type;
        btn.textContent = act.label;

        btn.addEventListener("click", () => {
          const result = this._interaction.interact(obj.id, act.type);
          this._renderInteractionResult(result);
          this.renderCurrentLocation();
        });

        actionsRow.appendChild(btn);
      }

      card.append(head, desc, actionsRow);
      container.appendChild(card);
    }
  }

  _renderNavigationOptions(locationId) {
    const container = document.getElementById("explore-routes-list");
    if (!container) return;

    const options = this._exploration.getNavigationOptions(locationId);
    container.innerHTML = "";

    for (const opt of options) {
      const card = document.createElement("article");
      card.className = `route-card route-card--${opt.access.status.toLowerCase()}`;
      card.dataset.targetLocation = opt.id;

      const info = document.createElement("div");
      info.className = "route-card__info";

      const titleRow = document.createElement("div");
      titleRow.className = "route-card__title-row";

      const name = document.createElement("h3");
      name.className = "route-card__title";
      name.textContent = opt.name;

      const floor = document.createElement("span");
      floor.className = "route-card__floor";
      floor.textContent = opt.floor;

      titleRow.append(name, floor);

      const statusText = document.createElement("p");
      statusText.className = "route-card__meta";

      if (opt.access.status === LOCATION_ACCESS.AVAILABLE) {
        statusText.textContent = opt.visited ? "Pernah dilawati • Laluan terbuka" : "Belum dilawati • Laluan terbuka";
      } else if (opt.access.status === LOCATION_ACCESS.UNLOCKABLE_WITH_ITEM) {
        statusText.textContent = opt.access.reason;
      } else {
        statusText.textContent = opt.access.reason || "Laluan terkunci.";
      }

      info.append(titleRow, statusText);

      const controls = document.createElement("div");
      controls.className = "route-card__controls";

      if (opt.access.status === LOCATION_ACCESS.AVAILABLE) {
        const moveBtn = document.createElement("button");
        moveBtn.type = "button";
        moveBtn.className = "explore-action-btn explore-action-btn--accent";
        moveBtn.dataset.moveTo = opt.id;
        moveBtn.textContent = "Masuk";
        moveBtn.addEventListener("click", () => {
          const res = this._exploration.moveTo(opt.id);
          if (res.ok) {
            this._showResultNotice(`Kau melangkah masuk ke ${res.location.name}.`);
            this.renderCurrentLocation();
          } else {
            this._showResultNotice(res.message, true);
          }
        });
        controls.appendChild(moveBtn);
      } else if (opt.access.status === LOCATION_ACCESS.UNLOCKABLE_WITH_ITEM) {
        const unlockBtn = document.createElement("button");
        unlockBtn.type = "button";
        unlockBtn.className = "explore-action-btn explore-action-btn--accent";
        unlockBtn.dataset.unlockLocation = opt.id;
        unlockBtn.textContent = "Buka Kunci";
        unlockBtn.addEventListener("click", () => {
          const res = this._exploration.unlockLocation(opt.id);
          this._showResultNotice(res.message, !res.ok);
          this.renderCurrentLocation();
        });
        controls.appendChild(unlockBtn);
      } else {
        const lockedBtn = document.createElement("button");
        lockedBtn.type = "button";
        lockedBtn.className = "explore-action-btn";
        lockedBtn.dataset.tryLocked = opt.id;
        lockedBtn.textContent = "Cuba Masuk";
        lockedBtn.addEventListener("click", () => {
          const res = this._exploration.moveTo(opt.id);
          this._showResultNotice(res.message, true);
        });
        controls.appendChild(lockedBtn);
      }

      // Player Freedom: pilihan menolak / mengabaikan kawasan tertentu
      if (!opt.visited && !opt.refused && opt.id !== "dormitory") {
        const refuseBtn = document.createElement("button");
        refuseBtn.type = "button";
        refuseBtn.className = "explore-action-btn explore-action-btn--quiet";
        refuseBtn.dataset.refuseLocation = opt.id;
        refuseBtn.textContent = "Abaikan";
        refuseBtn.addEventListener("click", () => {
          const res = this._exploration.refuseLocation(opt.id);
          if (res.ok) {
            this._showResultNotice(res.message);
            this.renderCurrentLocation();
          }
        });
        controls.appendChild(refuseBtn);
      }

      card.append(info, controls);
      container.appendChild(card);
    }
  }

  _renderInteractionResult(result) {
    if (!result) return;

    if (!result.ok) {
      this._showResultNotice(result.message, true);
      return;
    }

    const box = document.getElementById("exploration-result-box");
    const titleEl = document.getElementById("explore-result-title");
    const textEl = document.getElementById("explore-result-text");
    const feedEl = document.getElementById("explore-result-feedback");
    const docViewer = document.getElementById("exploration-document-viewer");
    const docTitle = document.getElementById("document-viewer-title");
    const docBody = document.getElementById("document-viewer-body");

    if (box) {
      box.hidden = false;
      box.classList.remove("explore-result--warn");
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

    this._renderRngCard("explore-result-rng", result.rngOutcome);

    if (docViewer) {
      if (result.documentContent) {
        if (docTitle) docTitle.textContent = result.documentTitle || result.objectName;
        if (docBody) docBody.textContent = result.documentContent;
        docViewer.hidden = false;
      } else {
        docViewer.hidden = true;
      }
    }
  }

  _renderRngCard(cardId, rngOutcome) {
    const card = document.getElementById(cardId);
    const badgeEl = document.getElementById(`${cardId}-badge`);
    const deltaEl = document.getElementById(`${cardId}-delta`);
    const textEl = document.getElementById(`${cardId}-text`);
    if (!card) return;

    if (!rngOutcome) {
      card.hidden = true;
      delete card.dataset.rngTier;
      return;
    }

    card.dataset.rngTier = rngOutcome.tier || "spooky";
    if (badgeEl) badgeEl.textContent = `Kejadian Rawak • ${rngOutcome.badgeLabel}`;
    if (textEl) textEl.textContent = rngOutcome.text;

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

  _setStoryRoomOpen(isOpen) {
    this._storyRoomOpen = Boolean(isOpen);
    const drawer = document.getElementById("story-room-drawer");
    const toggleBtn = document.getElementById("btn-story-room-toggle");
    const chev = document.getElementById("story-room-chevron");
    const dockExplore = document.getElementById("dock-btn-explore");

    if (drawer) drawer.hidden = !this._storyRoomOpen;
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(this._storyRoomOpen));
    if (chev) chev.textContent = this._storyRoomOpen ? "\u25B4" : "\u25BE";
    if (this._mode === "dialogue") {
      dockExplore?.classList.toggle("dock-btn--active", this._storyRoomOpen);
    }

    if (this._storyRoomOpen) {
      this._renderStoryRoomObjects();
    }
  }

  _syncStoryRoomPanel() {
    const panel = document.getElementById("story-room-panel");
    const labelEl = document.getElementById("story-room-toggle-label");
    const countEl = document.getElementById("story-room-count-badge");
    if (!panel) return;

    if (!this._dialogue.isActive()) {
      panel.hidden = true;
      return;
    }

    const loc = this._exploration.getCurrentLocation();
    if (!loc) {
      panel.hidden = true;
      return;
    }

    const objects = this._interaction.getObjectsAtLocation(loc.id);
    this._lastStoryRoomLocationId = loc.id;

    if (objects.length === 0) {
      panel.hidden = true;
      return;
    }

    panel.hidden = false;
    if (labelEl) labelEl.textContent = `Periksa Bilik: ${loc.name}`;
    if (countEl) countEl.textContent = `${objects.length} objek`;

    if (this._storyRoomOpen) {
      this._renderStoryRoomObjects();
    }
  }

  _renderStoryRoomObjects() {
    const container = document.getElementById("story-room-objects");
    const loc = this._exploration.getCurrentLocation();
    if (!container || !loc) return;

    const objects = this._interaction.getObjectsAtLocation(loc.id);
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
          this._renderStoryRoomObjects();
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

  _clearStoryRoomResult() {
    const box = document.getElementById("story-room-result");
    const docViewer = document.getElementById("story-room-doc-viewer");
    if (box) box.hidden = true;
    if (docViewer) docViewer.hidden = true;
    this._renderRngCard("story-room-rng", null);
  }

  _showResultNotice(message, isWarning = false) {
    const box = document.getElementById("exploration-result-box");
    const titleEl = document.getElementById("explore-result-title");
    const textEl = document.getElementById("explore-result-text");
    const feedEl = document.getElementById("explore-result-feedback");
    const docViewer = document.getElementById("exploration-document-viewer");

    if (box) {
      box.hidden = false;
      box.classList.toggle("explore-result--warn", Boolean(isWarning));
    }
    if (titleEl) titleEl.textContent = isWarning ? "Laluan Terhalang" : "Penerokaan";
    if (textEl) textEl.textContent = message;
    if (feedEl) {
      feedEl.textContent = "";
      feedEl.hidden = true;
    }
    if (docViewer) docViewer.hidden = true;
    this._renderRngCard("explore-result-rng", null);
  }

  _clearResultBox() {
    const box = document.getElementById("exploration-result-box");
    const docViewer = document.getElementById("exploration-document-viewer");
    if (box) box.hidden = true;
    if (docViewer) docViewer.hidden = true;
    this._renderRngCard("explore-result-rng", null);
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
