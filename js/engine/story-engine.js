/**
 * BLOK C — Enjin Perkembangan Cerita & 7 Chapter (Phase 03 / Milestone 05)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus status 7 chapter (LOCKED, ACTIVE, COMPLETED), syarat pembukaan chapter
 * seterusnya, sekatan melangkau chapter, sokongan pelbagai scene, dan integrasi
 * penuh dengan DialogueEngine serta StateManager (sedia untuk Save System Phase 08).
 */

import { EVENTS } from "../core/event-bus.js";
import { GAME_STATES } from "../core/state-manager.js";
import { evaluateConditions } from "./condition-evaluator.js";

export const CHAPTER_STATUS = Object.freeze({
  LOCKED: "LOCKED",
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED"
});

export class StoryEngine {
  /**
   * @param {{ config: object, eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager, storyFoundation: import("./story-foundation.js").StoryFoundation, locationFoundation: import("./location-foundation.js").LocationFoundation, dialogueEngine: import("./dialogue-engine.js").DialogueEngine, storyFlags: import("../systems/story-flags.js").StoryFlagsSystem }} options
   */
  constructor({
    config,
    eventBus,
    stateManager,
    storyFoundation,
    locationFoundation,
    dialogueEngine,
    storyFlags,
    playerFreedom = null
  }) {
    this._config = config;
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._storyFoundation = storyFoundation;
    this._locationFoundation = locationFoundation;
    this._dialogueEngine = dialogueEngine;
    this._storyFlags = storyFlags;
    this._playerFreedom = playerFreedom;
    this._boundDialogueEnd = false;
  }

  init() {
    this._ensureChapterStatesInitialized();

    if (!this._boundDialogueEnd) {
      this._eventBus.on(EVENTS.DIALOGUE_ENDED, (summary) => {
        if (summary?.completesChapter && summary.chapterId) {
          this.completeChapter(summary.chapterId);
        }
      });
      this._boundDialogueEnd = true;
    }

    return this.getChapterOverview();
  }

  _ensureChapterStatesInitialized() {
    const chapters = this._storyFoundation.getAllChapters();
    const progress = this._stateManager.getSection("storyProgress");
    const chapterStates = { ...(progress.chapterStates || {}) };

    for (const chapter of chapters) {
      if (!chapterStates[chapter.id]) {
        chapterStates[chapter.id] = chapter.order === 1
          ? CHAPTER_STATUS.ACTIVE
          : CHAPTER_STATUS.LOCKED;
      }
    }

    this._stateManager.updateStoryProgress({ chapterStates });
  }

  getAllChapters() {
    return this._storyFoundation.getAllChapters();
  }

  getCurrentChapter() {
    return this._storyFoundation.getCurrentChapter();
  }

  getChapterStatus(chapterId) {
    const states = this._stateManager.getSection("storyProgress").chapterStates || {};
    return states[chapterId] || CHAPTER_STATUS.LOCKED;
  }

  getChapterOverview() {
    const chapters = this.getAllChapters();
    const progress = this._stateManager.getSection("storyProgress");
    const completedScenes = progress.completedScenes || [];

    return chapters.map((chapter) => {
      const status = this.getChapterStatus(chapter.id);
      const sceneIds = Array.isArray(chapter.sceneIds) ? chapter.sceneIds : [];
      const doneScenes = sceneIds.filter((id) => completedScenes.includes(id)).length;

      return {
        ...chapter,
        status,
        completedSceneCount: doneScenes,
        totalSceneCount: sceneIds.length,
        canUnlock: status === CHAPTER_STATUS.LOCKED ? this.canUnlockChapter(chapter.id).allowed : false
      };
    });
  }

  getOverallProgress() {
    const overview = this.getChapterOverview();
    const completedChapters = overview.filter((c) => c.status === CHAPTER_STATUS.COMPLETED).length;
    const totalChapters = overview.length;
    const percent = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;

    return {
      completedChapters,
      totalChapters,
      percent
    };
  }

  /**
   * Menyemak sama ada sesuatu chapter layak dibuka berdasarkan urutan dan syarat cerita.
   * @param {string} chapterId
   * @returns {{ allowed: boolean, reasons: string[] }}
   */
  canUnlockChapter(chapterId) {
    const chapter = this._storyFoundation.getChapter(chapterId);
    if (!chapter) {
      return { allowed: false, reasons: [`Chapter '${chapterId}' tidak wujud.`] };
    }

    const currentStatus = this.getChapterStatus(chapterId);
    if (currentStatus === CHAPTER_STATUS.ACTIVE || currentStatus === CHAPTER_STATUS.COMPLETED) {
      return { allowed: true, reasons: [] };
    }

    const reasons = [];
    const allChapters = this.getAllChapters();

    // Sekat melangkau chapter: chapter sebelumnya mesti COMPLETED
    if (chapter.order > 1) {
      const prevChapter = allChapters.find((c) => c.order === chapter.order - 1);
      if (prevChapter && this.getChapterStatus(prevChapter.id) !== CHAPTER_STATUS.COMPLETED) {
        reasons.push(`${prevChapter.code} perlu diselesaikan terlebih dahulu.`);
      }
    }

    // Semak requiredFlags
    if (Array.isArray(chapter.requiredFlags) && chapter.requiredFlags.length > 0) {
      for (const flagId of chapter.requiredFlags) {
        if (!this._storyFlags.get(flagId)) {
          reasons.push(`Syarat cerita '${flagId}' belum dipenuhi.`);
        }
      }
    }

    // Semak unlockConditions lanjutan jika ada
    if (chapter.unlockConditions) {
      const passed = evaluateConditions(chapter.unlockConditions, {
        state: this._stateManager.getState(),
        chapters: allChapters
      });
      if (!passed) {
        reasons.push("Syarat pembukaan chapter belum dipenuhi.");
      }
    }

    return {
      allowed: reasons.length === 0,
      reasons
    };
  }

  /**
   * Membuka chapter jika semua syarat dipenuhi.
   * @param {string} chapterId
   */
  unlockChapter(chapterId) {
    const check = this.canUnlockChapter(chapterId);
    if (!check.allowed) {
      return { ok: false, reason: "unlock_conditions_not_met", reasons: check.reasons };
    }

    const currentStatus = this.getChapterStatus(chapterId);
    if (currentStatus === CHAPTER_STATUS.LOCKED) {
      this._stateManager.setChapterState(chapterId, CHAPTER_STATUS.ACTIVE);
      const chapter = this._storyFoundation.getChapter(chapterId);
      this._eventBus.emit(EVENTS.CHAPTER_UNLOCKED, {
        chapterId,
        code: chapter?.code || chapterId,
        title: chapter?.title || ""
      });
    }

    return { ok: true, chapterId, status: this.getChapterStatus(chapterId) };
  }

  /**
   * Menandakan chapter sebagai COMPLETED dan cuba membuka chapter seterusnya jika syarat dipenuhi.
   * @param {string} chapterId
   */
  completeChapter(chapterId = this._stateManager.getSection("currentChapter")) {
    const chapter = this._storyFoundation.getChapter(chapterId);
    if (!chapter) {
      return { ok: false, reason: "chapter_not_found" };
    }

    if (this.getChapterStatus(chapterId) === CHAPTER_STATUS.LOCKED) {
      return { ok: false, reason: "cannot_complete_locked_chapter" };
    }

    this._stateManager.setChapterState(chapterId, CHAPTER_STATUS.COMPLETED);
    this._eventBus.emit(EVENTS.CHAPTER_COMPLETED, {
      chapterId,
      code: chapter.code,
      title: chapter.title
    });

    let unlockedNext = null;
    if (chapter.nextChapterId) {
      const unlockAttempt = this.unlockChapter(chapter.nextChapterId);
      if (unlockAttempt.ok) {
        unlockedNext = this._storyFoundation.getChapter(chapter.nextChapterId);
      }
    }

    return {
      ok: true,
      completedChapter: chapter,
      unlockedNext
    };
  }

  /**
   * Beralih ke chapter tertentu hanya jika chapter tersebut sudah dibuka (mengelak langkau chapter).
   * @param {string} chapterId
   * @param {{ startOpeningScene?: boolean }} [options]
   */
  goToChapter(chapterId, options = {}) {
    const { startOpeningScene = false } = options;
    const chapter = this._storyFoundation.getChapter(chapterId);

    if (!chapter) {
      return { ok: false, reason: "chapter_not_found" };
    }

    const status = this.getChapterStatus(chapterId);
    if (status === CHAPTER_STATUS.LOCKED) {
      const check = this.canUnlockChapter(chapterId);
      if (!check.allowed) {
        return { ok: false, reason: "chapter_locked", reasons: check.reasons };
      }
      this.unlockChapter(chapterId);
    }

    this._storyFoundation.setCurrentChapter(chapterId);
    if (chapter.startingLocationId && this._locationFoundation.getLocation(chapter.startingLocationId)) {
      this._locationFoundation.setCurrentLocation(chapter.startingLocationId);
    }

    let sceneResult = null;
    if (startOpeningScene) {
      const targetSceneId = this.resolveChapterStartingScene(chapterId);
      if (targetSceneId && this._dialogueEngine.getScene(targetSceneId)) {
        sceneResult = this._dialogueEngine.startScene(targetSceneId);
      }
    }

    return { ok: true, chapter, sceneResult };
  }

  /**
   * Memilih scene permulaan chapter mengikut laluan alternatif atau syarat cerita semasa.
   * @param {string} chapterId
   */
  resolveChapterStartingScene(chapterId) {
    const chapter = this._storyFoundation.getChapter(chapterId);
    if (!chapter) return null;

    if (Array.isArray(chapter.alternativeScenes)) {
      const context = {
        state: this._stateManager.getState(),
        chapters: this.getAllChapters()
      };
      for (const alt of chapter.alternativeScenes) {
        if (alt?.sceneId && (!alt.conditions || evaluateConditions(alt.conditions, context))) {
          return alt.sceneId;
        }
      }
    }

    return chapter.startingSceneId || null;
  }

  /**
   * Mengembalikan himpunan 7 dimensi persediaan Ending (Phase 08).
   */
  getEndingPreparation() {
    if (!this._playerFreedom) return null;
    return this._playerFreedom.getEndingPreparationSnapshot();
  }

  /**
   * Memulakan sesi cerita baharu dari Chapter 01 — The Disturbance.
   * @param {string} playerName
   */
  startNewStory(playerName) {
    this._dialogueEngine.stopScene();
    this._stateManager.reset();
    this._ensureChapterStatesInitialized();

    const initialChapterId = this._config.gameplay.initialChapterId;
    const initialLocationId = this._config.gameplay.initialLocationId;

    this._stateManager.setPlayerName(playerName);
    this._storyFoundation.setCurrentChapter(initialChapterId);
    this._locationFoundation.setCurrentLocation(initialLocationId);
    this._stateManager.setGameState(GAME_STATES.PLAYING);

    this._eventBus.emit(EVENTS.NEW_GAME_STARTED, {
      playerName,
      chapterId: initialChapterId,
      locationId: initialLocationId
    });

    const chapter = this._storyFoundation.getChapter(initialChapterId);
    const openingSceneId = this.resolveChapterStartingScene(initialChapterId);
    let sceneResult = null;
    if (openingSceneId && this._dialogueEngine.getScene(openingSceneId)) {
      sceneResult = this._dialogueEngine.startScene(openingSceneId);
    }

    return {
      ok: true,
      chapter,
      sceneResult
    };
  }

  /**
   * Mengembalikan chapter aktif seterusnya yang mempunyai scene cerita untuk dimainkan.
   */
  getNextPlayableChapter() {
    const overview = this.getChapterOverview();
    const active = overview.find((c) => c.status === CHAPTER_STATUS.ACTIVE);
    if (!active) return null;
    const startingSceneId = this.resolveChapterStartingScene(active.id);
    if (!startingSceneId || !this._dialogueEngine.getScene(startingSceneId)) {
      return null;
    }
    return {
      chapter: active,
      startingSceneId
    };
  }

  /**
   * Menyambung sesi yang dipulihkan daripada simpanan (Save System Phase 08).
   */
  resumeFromCurrentState() {
    this._dialogueEngine.stopScene();
    this._ensureChapterStatesInitialized();
    this._stateManager.setGameState(GAME_STATES.PLAYING);

    const progress = this._stateManager.getSection("storyProgress");
    const chapter = this.getCurrentChapter();

    if (progress.activeSceneId && this._dialogueEngine.getScene(progress.activeSceneId)) {
      const startIndex = Number.isInteger(progress.activeLineIndex) ? progress.activeLineIndex : 0;
      const sceneResult = this._dialogueEngine.startScene(progress.activeSceneId, {
        allowReplay: true,
        startIndex
      });
      return { ok: true, chapter, sceneResult };
    }

    const openingSceneId = chapter ? this.resolveChapterStartingScene(chapter.id) : null;
    if (openingSceneId && this._dialogueEngine.getScene(openingSceneId)) {
      if (!this._stateManager.isSceneCompleted(openingSceneId)) {
        const sceneResult = this._dialogueEngine.startScene(openingSceneId);
        return { ok: true, chapter, sceneResult };
      }
    }

    return { ok: true, chapter, sceneResult: null };
  }
}
