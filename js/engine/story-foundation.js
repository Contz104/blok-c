/**
 * BLOK C — Asas Sistem Cerita & Chapter (Phase 01 / Milestone 04E)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memuatkan dan mengesahkan struktur asas tujuh chapter serta pengurusan story flags.
 * Kandungan penuh dialog dan cerita akan dibangunkan pada Phase 03 dan Phase 07.
 */

export class StoryFoundation {
  /**
   * @param {{ config: object, stateManager: import("../core/state-manager.js").StateManager }} options
   */
  constructor({ config, stateManager }) {
    this._config = config;
    this._stateManager = stateManager;
    this._chapters = new Map();
    this._schemaVersion = null;
    this._loaded = false;
  }

  async init() {
    const dataPath = this._config.environment.dataPaths.chapters;
    const response = await fetch(dataPath, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(`Gagal memuatkan data chapter (${dataPath}): HTTP ${response.status}`);
    }

    const payload = await response.json();
    this._loadFromPayload(payload);

    const initialChapterId = this._config.gameplay.initialChapterId;
    if (!this._chapters.has(initialChapterId)) {
      throw new Error(`Chapter permulaan '${initialChapterId}' tiada dalam chapters.json.`);
    }

    this._stateManager.setCurrentChapter(initialChapterId);
    this._loaded = true;
    return this.getAllChapters();
  }

  _loadFromPayload(payload) {
    if (!payload || !Array.isArray(payload.chapters) || payload.chapters.length === 0) {
      throw new Error("Format fail chapters.json tidak sah atau kosong.");
    }

    this._chapters.clear();
    this._schemaVersion = payload.schemaVersion ?? 1;

    for (const chapter of payload.chapters) {
      if (!chapter || typeof chapter.id !== "string" || typeof chapter.title !== "string") {
        throw new Error("Rekod chapter dalam chapters.json mesti mempunyai 'id' dan 'title'.");
      }

      if (!Number.isInteger(chapter.order) || chapter.order < 1) {
        throw new Error(`Chapter '${chapter.id}' mesti mempunyai nilai 'order' integer positif.`);
      }

      if (this._chapters.has(chapter.id)) {
        throw new Error(`ID chapter bertindih dikesan: '${chapter.id}'.`);
      }

      this._chapters.set(chapter.id, Object.freeze({
        ...chapter,
        requiredFlags: Object.freeze(Array.isArray(chapter.requiredFlags) ? [...chapter.requiredFlags] : [])
      }));
    }

    // Semak integriti rujukan nextChapterId
    for (const chapter of this._chapters.values()) {
      if (chapter.nextChapterId !== null && !this._chapters.has(chapter.nextChapterId)) {
        throw new Error(`Chapter '${chapter.id}' merujuk nextChapterId tidak wujud: '${chapter.nextChapterId}'.`);
      }
    }
  }

  isLoaded() {
    return this._loaded;
  }

  getSchemaVersion() {
    return this._schemaVersion;
  }

  getChapter(chapterId) {
    return this._chapters.get(chapterId) ?? null;
  }

  getAllChapters() {
    return Array.from(this._chapters.values()).sort((a, b) => a.order - b.order);
  }

  getCurrentChapter() {
    const currentId = this._stateManager.getSection("currentChapter");
    return this.getChapter(currentId);
  }

  getNextChapter(chapterId) {
    const current = this.getChapter(chapterId);
    if (!current || !current.nextChapterId) return null;
    return this.getChapter(current.nextChapterId);
  }

  setCurrentChapter(chapterId) {
    if (!this._chapters.has(chapterId)) {
      throw new Error(`Chapter '${chapterId}' tidak ditemui.`);
    }
    this._stateManager.setCurrentChapter(chapterId);
    return this.getChapter(chapterId);
  }

  getFlag(flagKey) {
    return this._stateManager.getStoryFlag(flagKey);
  }

  setFlag(flagKey, value) {
    return this._stateManager.setStoryFlag(flagKey, value);
  }

  getAllFlags() {
    return this._stateManager.getSection("storyFlags");
  }
}
