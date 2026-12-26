/**
 * BLOK C — Antaramuka Dialog, Pilihan & Perkembangan Chapter (Phase 03 / Milestone 01–05)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memaparkan skrin gameplay gaya portrait text-adventure: HUD atas, jalur kemajuan,
 * paparan naratif & dialog berperingkat (mengikut tetapan Kelajuan Teks), pilihan
 * bercabang, maklum balas kesan pilihan, dan paparan status 7 chapter.
 */

import { EVENTS } from "../core/event-bus.js";
import { GAME_STATES } from "../core/state-manager.js";
import { CHAPTER_STATUS } from "../engine/story-engine.js";

const STATUS_LABELS = Object.freeze({
  [CHAPTER_STATUS.LOCKED]: "Terkunci",
  [CHAPTER_STATUS.ACTIVE]: "Aktif",
  [CHAPTER_STATUS.COMPLETED]: "Selesai"
});

export class DialogueUI {
  /**
   * @param {{ engine: import("../engine/game-engine.js").GameEngine, navigation: import("./navigation-controller.js").NavigationController }} options
   */
  constructor({ engine, navigation }) {
    this._engine = engine;
    this._navigation = navigation;
    this._config = engine.getConfig();
    this._eventBus = engine.getEventBus();
    this._stateManager = engine.getModule("state");
    this._settingsManager = engine.getModule("settings");
    this._relationship = engine.getModule("relationship");
    this._locations = engine.getModule("locations");
    this._dialogueEngine = engine.getModule("dialogue");
    this._storyEngine = engine.getModule("storyEngine");

    this._typingTimer = null;
    this._isTyping = false;
    this._fullCurrentText = "";
    this._currentEntry = null;
    this._stepCounter = 0;
    this._historyEntries = [];
    this._pendingFeedback = [];
    this._boundKeyHandler = null;
  }

  init() {
    this._bindControls();
    this._bindEngineEvents();
    this.syncHud();
  }

  _bindControls() {
    const btnContinue = document.getElementById("btn-dialogue-continue");
    const btnSettings = document.getElementById("btn-gameplay-settings");
    const btnChapters = document.getElementById("btn-gameplay-chapters");
    const btnMenu = document.getElementById("btn-gameplay-menu");
    const btnCompleteChapters = document.getElementById("btn-complete-chapters");
    const btnCompleteNext = document.getElementById("btn-complete-next-chapter");
    const dialogueBox = document.getElementById("dialogue-current-card");

    btnContinue?.addEventListener("click", () => {
      this.handleContinueAction();
    });

    dialogueBox?.addEventListener("click", () => {
      if (this._isTyping) {
        this.completeTypingImmediately();
      }
    });

    btnSettings?.addEventListener("click", () => {
      this._navigation.navigateTo("settings");
    });

    btnChapters?.addEventListener("click", () => {
      this.renderChaptersOverview();
      this._navigation.navigateTo("chapters-overview");
    });

    btnCompleteChapters?.addEventListener("click", () => {
      this.renderChaptersOverview();
      this._navigation.navigateTo("chapters-overview");
    });

    btnCompleteNext?.addEventListener("click", () => {
      const nextPlayable = this._storyEngine.getNextPlayableChapter();
      if (nextPlayable) {
        this._storyEngine.goToChapter(nextPlayable.chapter.id, { startOpeningScene: true });
      }
    });

    btnMenu?.addEventListener("click", () => {
      this._clearTypingTimer();
      this._stateManager.setGameState(GAME_STATES.MENU);
      this._navigation.returnToMainMenu();
    });

    this._boundKeyHandler = (event) => {
      if (this._navigation.getCurrentScreen() !== "gameplay") return;
      if (event.target && ["INPUT", "TEXTAREA"].includes(event.target.tagName)) return;

      // Navigasi papan kekunci bagi pilihan dialog (ArrowUp/ArrowDown/Home/End & nombor 1–9)
      if (!this._isTyping && this._currentEntry && this._currentEntry.choices.length > 0) {
        if (this._handleChoiceKeyboard(event)) {
          return;
        }
      }

      if (event.target && event.target.tagName === "BUTTON") return;

      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        this.handleContinueAction();
      }
    };
    document.addEventListener("keydown", this._boundKeyHandler);
  }

  _bindEngineEvents() {
    this._eventBus.on(EVENTS.DIALOGUE_STARTED, () => {
      this._clearTypingTimer();
      this._historyEntries = [];
      this._stepCounter = 0;
      this._pendingFeedback = [];
      this._hideChapterCompleteCard();
      this._renderHistory();
      this.syncHud();
    });

    this._eventBus.on(EVENTS.DIALOGUE_LINE, (entry) => {
      this._renderActiveEntry(entry);
      this.syncHud();
    });

    this._eventBus.on(EVENTS.CHOICE_SELECTED, ({ label, feedback }) => {
      if (this._currentEntry) {
        this._pushToHistory(this._currentEntry);
      }
      this._pushToHistory({
        type: "choice_echo",
        speakerName: this._stateManager.getSection("player").name || "Kau",
        text: label
      });
      if (Array.isArray(feedback) && feedback.length > 0) {
        this._pendingFeedback = [...feedback];
      }
      this.syncHud();
    });

    this._eventBus.on(EVENTS.DIALOGUE_ENDED, (summary) => {
      this._clearTypingTimer();
      if (this._currentEntry) {
        this._pushToHistory(this._currentEntry);
        this._currentEntry = null;
      }
      if (!summary?.nextSceneId) {
        this._renderSceneCompletion(summary);
      }
      this.syncHud();
    });

    this._eventBus.on(EVENTS.RELATIONSHIP_CHANGED, () => this.syncHud());
    this._eventBus.on(EVENTS.CHAPTER_CHANGED, () => this.syncHud());
    this._eventBus.on(EVENTS.LOCATION_CHANGED, () => this.syncHud());
    this._eventBus.on(EVENTS.CHAPTER_COMPLETED, () => this.syncHud());
    this._eventBus.on(EVENTS.CHAPTER_UNLOCKED, () => this.syncHud());

    this._eventBus.on(EVENTS.SCREEN_CHANGED, ({ to }) => {
      if (to === "gameplay") {
        this.syncHud();
        if (!this._dialogueEngine.isActive() && this._currentEntry === null) {
          this._renderSceneCompletion({
            chapterId: this._stateManager.getSection("currentChapter")
          });
        }
      } else if (to === "chapters-overview") {
        this.renderChaptersOverview();
      }
    });
  }

  /**
   * Memaparkan baris dialog atau naratif yang sedang aktif dengan kesan teks berperingkat.
   * @param {object} entry
   */
  _renderActiveEntry(entry) {
    this._clearTypingTimer();
    this._hideChapterCompleteCard();

    if (this._currentEntry && this._currentEntry.id !== entry.id) {
      this._pushToHistory(this._currentEntry);
    }

    this._currentEntry = entry;
    this._stepCounter += 1;
    this._fullCurrentText = entry.text || "";

    const card = document.getElementById("dialogue-current-card");
    const speakerEl = document.getElementById("dialogue-speaker");
    const roleEl = document.getElementById("dialogue-speaker-role");
    const portraitEl = document.getElementById("dialogue-speaker-portrait");
    const speakerRow = document.getElementById("dialogue-speaker-row");
    const textEl = document.getElementById("dialogue-text");
    const stepEl = document.getElementById("dialogue-step-number");
    const feedbackEl = document.getElementById("dialogue-feedback");

    if (card) {
      card.hidden = false;
      card.dataset.entryType = entry.type;
      card.dataset.speakerTone = entry.speakerTone || "narrative";
      if (entry.textEffect) {
        card.dataset.textEffect = entry.textEffect;
      } else {
        delete card.dataset.textEffect;
      }
    }

    if (stepEl) {
      stepEl.textContent = String(this._stepCounter);
    }

    if (entry.type === "narrative" || !entry.speakerName) {
      if (speakerRow) speakerRow.hidden = true;
      if (portraitEl) portraitEl.hidden = true;
    } else {
      if (speakerRow) speakerRow.hidden = false;
      if (speakerEl) speakerEl.textContent = entry.speakerName;
      if (roleEl) roleEl.textContent = entry.speakerRole || "";
      if (portraitEl) {
        if (entry.speakerPortrait) {
          portraitEl.src = entry.speakerPortrait;
          portraitEl.alt = `Potret ${entry.speakerName}`;
          portraitEl.hidden = false;
          portraitEl.onerror = () => { portraitEl.hidden = true; };
        } else {
          portraitEl.hidden = true;
        }
      }
    }

    // Gabungkan maklum balas pilihan terdahulu & kesan baris semasa
    const combinedFeedback = [
      ...this._pendingFeedback,
      ...(Array.isArray(entry.appliedFeedback) ? entry.appliedFeedback : [])
    ];
    this._pendingFeedback = [];

    if (feedbackEl) {
      if (combinedFeedback.length > 0) {
        feedbackEl.textContent = combinedFeedback.join(" • ");
        feedbackEl.hidden = false;
      } else {
        feedbackEl.textContent = "";
        feedbackEl.hidden = true;
      }
    }

    this._renderActionArea(entry, true);

    if (textEl) {
      textEl.className = "dialogue-text";
      if (entry.textEffect) {
        textEl.dataset.textEffect = entry.textEffect;
      } else {
        delete textEl.dataset.textEffect;
      }
      this._startTypewriter(textEl, this._fullCurrentText, () => {
        this._applyHorrorTextFx(textEl, this._fullCurrentText, entry.textEffect);
        this._renderActionArea(entry, false);
      });
    } else {
      this._renderActionArea(entry, false);
    }
  }

  /**
   * Menerapkan kesan teks bergetar / merah berdarah mengikut huruf untuk momen seram,
   * sambil mematuhi Tetapan Screen Effects, Horror Intensity (Reduced) dan prefers-reduced-motion.
   * @param {HTMLElement} targetEl
   * @param {string} fullText
   * @param {string|null} effectType
   */
  _applyHorrorTextFx(targetEl, fullText, effectType) {
    if (!targetEl) return;
    if (!effectType) {
      targetEl.textContent = fullText;
      return;
    }

    const settings = this._settingsManager.getSettings();
    const reducedMotion = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const allowMotion = settings.display.screenEffects
      && settings.display.horrorIntensity !== "reduced"
      && !reducedMotion;

    targetEl.classList.add(`hx-text--${effectType}`);

    if (!allowMotion) {
      targetEl.textContent = fullText;
      return;
    }

    // Pecahkan mengikut perkataan supaya baris membalut kemas tanpa memotong perkataan
    targetEl.innerHTML = "";
    const tokens = fullText.split(/(\s+)/);
    let charIndex = 0;

    for (const token of tokens) {
      if (/^\s+$/.test(token)) {
        targetEl.appendChild(document.createTextNode(token));
        continue;
      }

      const wordSpan = document.createElement("span");
      wordSpan.className = "hx-word";

      for (const ch of token) {
        const span = document.createElement("span");
        span.className = "hx-char";
        if (effectType === "blood_drip" && charIndex % 5 === 1 && /[A-Za-z0-9]/.test(ch)) {
          span.classList.add("hx-char--drip");
        }
        span.style.setProperty("--hx-delay", `${((charIndex * 53) % 420)}ms`);
        span.textContent = ch;
        wordSpan.appendChild(span);
        charIndex += 1;
      }

      targetEl.appendChild(wordSpan);
    }
  }

  _startTypewriter(targetEl, fullText, onDone) {
    const settings = this._settingsManager.getSettings();
    const speedKey = settings.display.textSpeed || "normal";
    const speedMap = this._config.displayOptions?.textSpeedMs || { slow: 36, normal: 20, fast: 8 };
    const charDelay = speedMap[speedKey] ?? 20;

    const reducedMotion = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reducedMotion || fullText.length === 0) {
      targetEl.textContent = fullText;
      this._isTyping = false;
      onDone();
      return;
    }

    let cursor = 0;
    this._isTyping = true;
    targetEl.textContent = "";

    this._typingTimer = window.setInterval(() => {
      cursor += 1;
      targetEl.textContent = fullText.slice(0, cursor);

      if (cursor >= fullText.length) {
        this._clearTypingTimer();
        this._isTyping = false;
        onDone();
      }
    }, charDelay);
  }

  completeTypingImmediately() {
    if (!this._isTyping) return;
    this._clearTypingTimer();
    this._isTyping = false;

    const textEl = document.getElementById("dialogue-text");
    if (textEl) {
      this._applyHorrorTextFx(textEl, this._fullCurrentText, this._currentEntry?.textEffect || null);
    }

    if (this._currentEntry) {
      this._renderActionArea(this._currentEntry, false);
    }
  }

  _clearTypingTimer() {
    if (this._typingTimer !== null) {
      window.clearInterval(this._typingTimer);
      this._typingTimer = null;
    }
  }

  _renderActionArea(entry, stillTyping) {
    const continueBtn = document.getElementById("btn-dialogue-continue");
    const choicesBox = document.getElementById("dialogue-choices");
    const choiceHelper = document.getElementById("dialogue-choice-helper");

    // UI hanya memaparkan pilihan tersedia yang dihantar oleh Core Story Engine
    const visibleChoices = Array.isArray(entry.choices)
      ? entry.choices.filter((c) => c && c.available !== false && c.hidden !== true)
      : [];
    const hasChoices = visibleChoices.length > 0;

    if (stillTyping) {
      if (choicesBox) {
        choicesBox.innerHTML = "";
        choicesBox.hidden = true;
      }
      if (choiceHelper) choiceHelper.hidden = true;
      if (continueBtn) {
        continueBtn.hidden = false;
        continueBtn.textContent = "Papar Penuh";
      }
      return;
    }

    if (hasChoices) {
      if (continueBtn) continueBtn.hidden = true;
      if (choicesBox) {
        choicesBox.innerHTML = "";
        choicesBox.hidden = false;
        choicesBox.dataset.choiceCount = String(visibleChoices.length);

        visibleChoices.forEach((choice, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-btn";
          btn.dataset.choiceId = choice.id;
          btn.dataset.choiceIndex = String(idx);
          if (choice.tone) {
            btn.dataset.choiceTone = choice.tone;
          }

          const keyBadge = document.createElement("span");
          keyBadge.className = "choice-btn__index";
          keyBadge.setAttribute("aria-hidden", "true");
          keyBadge.textContent = String(idx + 1);

          const marker = document.createElement("span");
          marker.className = "choice-btn__marker";
          marker.setAttribute("aria-hidden", "true");
          marker.textContent = "\u2726";

          const body = document.createElement("span");
          body.className = "choice-btn__body";

          const label = document.createElement("span");
          label.className = "choice-btn__text";
          label.textContent = choice.text;
          body.appendChild(label);

          if (choice.hint) {
            const hint = document.createElement("span");
            hint.className = "choice-btn__hint";
            hint.textContent = choice.hint;
            body.appendChild(hint);
          }

          btn.append(keyBadge, marker, body);
          btn.addEventListener("click", () => {
            this._triggerChoiceSelection(choice.id, choicesBox);
          });

          choicesBox.appendChild(btn);
        });
      }
      if (choiceHelper) {
        choiceHelper.textContent = visibleChoices.length === 1
          ? "Klik, sentuh, atau tekan kekunci 1 untuk memilih."
          : `Klik, sentuh, atau guna kekunci anak panah / nombor 1\u2013${Math.min(visibleChoices.length, 9)} untuk memilih.`;
        choiceHelper.hidden = false;
      }
    } else {
      if (choicesBox) {
        choicesBox.innerHTML = "";
        choicesBox.hidden = true;
        delete choicesBox.dataset.choiceCount;
      }
      if (choiceHelper) choiceHelper.hidden = true;
      if (continueBtn) {
        continueBtn.hidden = false;
        continueBtn.textContent = "Teruskan";
      }
    }
  }

  _triggerChoiceSelection(choiceId, choicesBox) {
    if (!choicesBox) return;
    const allButtons = choicesBox.querySelectorAll("button.choice-btn");
    for (const b of allButtons) {
      if (b.disabled) return;
    }
    for (const b of allButtons) {
      b.disabled = true;
    }
    this._dialogueEngine.selectChoice(choiceId);
  }

  _handleChoiceKeyboard(event) {
    const choicesBox = document.getElementById("dialogue-choices");
    if (!choicesBox || choicesBox.hidden) return false;

    const buttons = Array.from(choicesBox.querySelectorAll("button.choice-btn:not(:disabled)"));
    if (buttons.length === 0) return false;

    const activeIndex = buttons.indexOf(document.activeElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = activeIndex === -1 ? 0 : (activeIndex + 1) % buttons.length;
      buttons[next].focus();
      return true;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = activeIndex === -1 ? buttons.length - 1 : (activeIndex - 1 + buttons.length) % buttons.length;
      buttons[prev].focus();
      return true;
    }

    if (event.key === "Home") {
      event.preventDefault();
      buttons[0].focus();
      return true;
    }

    if (event.key === "End") {
      event.preventDefault();
      buttons[buttons.length - 1].focus();
      return true;
    }

    if (/^[1-9]$/.test(event.key) && !event.ctrlKey && !event.altKey && !event.metaKey) {
      const idx = Number(event.key) - 1;
      if (idx < buttons.length) {
        event.preventDefault();
        buttons[idx].click();
        return true;
      }
    }

    return false;
  }

  handleContinueAction() {
    if (this._isTyping) {
      this.completeTypingImmediately();
      return;
    }

    if (!this._dialogueEngine.isActive()) {
      return;
    }

    if (this._currentEntry && this._currentEntry.choices.length > 0) {
      return;
    }

    this._dialogueEngine.advance();
  }

  _pushToHistory(entry) {
    if (!entry || !entry.text) return;
    this._historyEntries.push({
      type: entry.type,
      speakerName: entry.speakerName || null,
      text: entry.text
    });

    // Kekalkan 12 baris terakhir untuk kelancaran bacaan
    if (this._historyEntries.length > 12) {
      this._historyEntries.shift();
    }

    this._renderHistory();
  }

  _renderHistory() {
    const container = document.getElementById("dialogue-history");
    if (!container) return;

    container.innerHTML = "";
    for (const item of this._historyEntries) {
      const p = document.createElement("p");
      p.className = `history-line history-line--${item.type}`;

      if (item.speakerName && item.type !== "narrative") {
        const strong = document.createElement("strong");
        strong.className = "history-line__speaker";
        strong.textContent = `${item.speakerName}: `;
        p.appendChild(strong);
      }

      const span = document.createElement("span");
      span.textContent = item.text;
      p.appendChild(span);

      container.appendChild(p);
    }

    container.scrollTop = container.scrollHeight;
  }

  _renderSceneCompletion(summary) {
    const card = document.getElementById("dialogue-current-card");
    const continueBtn = document.getElementById("btn-dialogue-continue");
    const choicesBox = document.getElementById("dialogue-choices");
    const choiceHelper = document.getElementById("dialogue-choice-helper");
    const completePanel = document.getElementById("chapter-complete-panel");

    if (card) card.hidden = true;
    if (continueBtn) continueBtn.hidden = true;
    if (choiceHelper) choiceHelper.hidden = true;
    if (choicesBox) {
      choicesBox.innerHTML = "";
      choicesBox.hidden = true;
    }

    if (!completePanel) return;

    const overview = this._storyEngine.getChapterOverview();
    const completedChapter = overview.find((c) => c.id === summary?.chapterId) || overview[0];
    const nextChapter = completedChapter?.nextChapterId
      ? overview.find((c) => c.id === completedChapter.nextChapterId)
      : null;
    const rel = this._relationship.getSnapshot();

    const titleEl = document.getElementById("complete-panel-title");
    const descEl = document.getElementById("complete-panel-desc");
    const trustEl = document.getElementById("complete-trust-val");
    const safetyEl = document.getElementById("complete-safety-val");
    const nextEl = document.getElementById("complete-next-chapter");
    const nextBtn = document.getElementById("btn-complete-next-chapter");
    const viewEndingBtn = document.getElementById("btn-complete-view-ending");
    const endingRow = document.getElementById("complete-ending-row");
    const endingVal = document.getElementById("complete-ending-summary");

    const nextPlayable = this._storyEngine.getNextPlayableChapter();
    const isFinalChapterDone = completedChapter?.id === "chapter_07"
      && completedChapter?.status === CHAPTER_STATUS.COMPLETED;

    if (titleEl) {
      titleEl.textContent = isFinalChapterDone
        ? "CHAPTER 07 — Kemuncak BLOK C Selesai"
        : (completedChapter ? `${completedChapter.code} Selesai` : "Babak Selesai");
    }

    if (descEl) {
      if (isFinalChapterDone) {
        descEl.textContent = "Semua tujuh chapter cerita utama BLOK C telah selesai. Pengakhiran kau telah ditentukan berdasarkan keseluruhan keputusan, hubungan dengan Farid, dan bukti yang kau kumpulkan.";
      } else if (nextChapter && nextChapter.status === CHAPTER_STATUS.ACTIVE) {
        descEl.textContent = `${nextChapter.code} — ${nextChapter.title} telah dibuka berdasarkan keputusan kau. Kau boleh teruskan cerita sekarang atau meneroka kawasan asrama BLOK C secara bebas terlebih dahulu.`;
      } else {
        descEl.textContent = "Perkembangan cerita telah direkodkan dalam state permainan.";
      }
    }

    if (trustEl) trustEl.textContent = `${rel.friend_trust}/100 (${rel.trustTier})`;
    if (safetyEl) safetyEl.textContent = `${rel.friend_safety}/100 (${rel.safetyTier})`;
    if (nextEl) {
      nextEl.textContent = nextChapter
        ? `${nextChapter.code} — ${nextChapter.title} (${STATUS_LABELS[nextChapter.status]})`
        : "Tamat — Sedia Memaparkan Pengakhiran";
    }

    if (nextBtn) {
      if (nextPlayable && !isFinalChapterDone) {
        nextBtn.hidden = false;
        nextBtn.textContent = `Teruskan ke ${nextPlayable.chapter.code} — ${nextPlayable.chapter.title}`;
      } else {
        nextBtn.hidden = true;
      }
    }

    if (viewEndingBtn) {
      viewEndingBtn.hidden = !isFinalChapterDone;
    }

    if (endingRow && endingVal) {
      if (isFinalChapterDone) {
        const outcome = this._stateManager.getSection("endingOutcome");
        if (outcome) {
          endingVal.textContent = `${outcome.code} — ${outcome.name}`;
        } else {
          const prep = this._storyEngine.getEndingPreparation();
          const topEnding = prep?.branchingConditions?.endingTendencies?.[0]?.endingId || "ditentukan";
          endingVal.textContent = `Arah Ending: ${topEnding}`;
        }
        endingRow.hidden = false;
      } else {
        endingRow.hidden = true;
      }
    }

    completePanel.hidden = false;
  }

  _hideChapterCompleteCard() {
    const completePanel = document.getElementById("chapter-complete-panel");
    if (completePanel) completePanel.hidden = true;
  }

  /**
   * Mengemas kini bar HUD atas (nama, kepercayaan, keselamatan, lokasi & jalur chapter).
   */
  syncHud() {
    const state = this._stateManager.getState();
    const rel = this._relationship.getSnapshot();
    const chapter = this._storyEngine.getCurrentChapter();
    const location = this._locations.getCurrentLocation();
    const progress = this._storyEngine.getOverallProgress();

    const nameEl = document.getElementById("hud-player-name");
    const trustText = document.getElementById("hud-trust-value");
    const safetyText = document.getElementById("hud-safety-value");
    const trustPips = document.getElementById("hud-trust-pips");
    const safetyPips = document.getElementById("hud-safety-pips");
    const chapBadge = document.getElementById("hud-chapter-badge");
    const chapTitle = document.getElementById("gameplay-chapter-title");
    const locName = document.getElementById("gameplay-location-name");
    const progressFill = document.getElementById("hud-progress-fill");
    const sceneVisualWrap = document.getElementById("gameplay-scene-visual");
    const sceneVisualImg = document.getElementById("gameplay-scene-img");

    if (nameEl) nameEl.textContent = state.player.name || "Pelajar";
    if (trustText) trustText.textContent = `${rel.friend_trust}`;
    if (safetyText) safetyText.textContent = `${rel.friend_safety}`;
    if (trustPips) this._renderPips(trustPips, rel.friend_trust, "trust");
    if (safetyPips) this._renderPips(safetyPips, rel.friend_safety, "safety");

    if (chapBadge && chapter) chapBadge.textContent = `CH 0${chapter.order}`;
    if (chapTitle && chapter) chapTitle.textContent = `${chapter.code} — ${chapter.title}`;
    if (locName && location) locName.textContent = location.name;

    if (sceneVisualWrap && sceneVisualImg && location?.visualRef) {
      if (sceneVisualImg.dataset.currentSrc !== location.visualRef) {
        sceneVisualImg.dataset.currentSrc = location.visualRef;
        sceneVisualImg.src = location.visualRef;
        sceneVisualImg.alt = `Suasana ${location.name} BLOK C`;
        sceneVisualWrap.hidden = false;
        sceneVisualImg.onerror = () => { sceneVisualWrap.hidden = true; };
      }
    }

    if (progressFill) {
      // Minimum 8% supaya pemain nampak kedudukan permulaan babak
      const visualPct = Math.max(8, progress.percent);
      progressFill.style.width = `${visualPct}%`;
    }
  }

  _renderPips(container, value, kind) {
    const total = 5;
    const filled = Math.round((Math.min(100, Math.max(0, value)) / 100) * total);
    container.innerHTML = "";
    for (let i = 0; i < total; i += 1) {
      const pip = document.createElement("span");
      pip.className = `hud-pip hud-pip--${kind}${i < filled ? " hud-pip--filled" : ""}`;
      container.appendChild(pip);
    }
  }

  /**
   * Memaparkan senarai penuh 7 chapter beserta status (Aktif / Selesai / Terkunci).
   */
  renderChaptersOverview() {
    const container = document.getElementById("chapters-list-container");
    const statusMsg = document.getElementById("chapters-status-message");
    if (!container) return;

    const overview = this._storyEngine.getChapterOverview();
    const overall = this._storyEngine.getOverallProgress();
    container.innerHTML = "";

    if (statusMsg) {
      statusMsg.textContent = `${overall.completedChapters} daripada ${overall.totalChapters} chapter telah diselesaikan.`;
    }

    for (const ch of overview) {
      const card = document.createElement("article");
      card.className = `chapter-card chapter-card--${ch.status.toLowerCase()}`;

      const top = document.createElement("div");
      top.className = "chapter-card__top";

      const heading = document.createElement("h3");
      heading.className = "chapter-card__title";
      heading.textContent = `${ch.code} — ${ch.title}`;

      const badge = document.createElement("span");
      badge.className = `chapter-badge chapter-badge--${ch.status.toLowerCase()}`;
      badge.textContent = STATUS_LABELS[ch.status] || ch.status;

      top.append(heading, badge);

      const summary = document.createElement("p");
      summary.className = "chapter-card__summary";
      summary.textContent = ch.summary;

      card.append(top, summary);

      if (ch.status === CHAPTER_STATUS.LOCKED) {
        const check = this._storyEngine.canUnlockChapter(ch.id);
        const req = document.createElement("p");
        req.className = "chapter-card__req";
        req.textContent = check.reasons[0] || "Belum dibuka.";
        card.appendChild(req);
      } else if (ch.status === CHAPTER_STATUS.ACTIVE) {
        const startSceneId = this._storyEngine.resolveChapterStartingScene(ch.id);
        if (startSceneId && this._dialogueEngine.getScene(startSceneId)) {
          const playBtn = document.createElement("button");
          playBtn.type = "button";
          playBtn.className = "explore-action-btn explore-action-btn--accent chapter-card__action";
          playBtn.dataset.playChapter = ch.id;
          playBtn.textContent = `Mainkan ${ch.code}`;
          playBtn.addEventListener("click", () => {
            this._navigation.navigateTo("gameplay");
            this._storyEngine.goToChapter(ch.id, { startOpeningScene: true });
          });
          card.appendChild(playBtn);
        }
      }

      container.appendChild(card);
    }
  }
}
