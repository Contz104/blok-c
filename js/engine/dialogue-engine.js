/**
 * BLOK C — Enjin Dialog & Pilihan Interaktif (Phase 03 / Milestone 01, 02 & 04)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus paparan dialog watak, naratif tanpa nama watak, pilihan bercabang,
 * dialog bersyarat, perlindungan anti-pengulangan kesan, dan kesinambungan scene.
 */

import { EVENTS } from "../core/event-bus.js";
import { evaluateConditions } from "./condition-evaluator.js";

function interpolateText(text, state) {
  if (typeof text !== "string") return "";
  const playerName = state?.player?.name?.trim() || "Kau";
  return text.replace(/\{playerName\}/g, playerName);
}

export class DialogueEngine {
  /**
   * @param {{ config: object, eventBus: import("../core/event-bus.js").EventBus, stateManager: import("../core/state-manager.js").StateManager, storyFlags: import("../systems/story-flags.js").StoryFlagsSystem, relationship: import("../systems/relationship.js").RelationshipSystem, storyFoundation: import("./story-foundation.js").StoryFoundation }} options
   */
  constructor({ config, eventBus, stateManager, storyFlags, relationship, storyFoundation, playerFreedom = null, consequenceSystem = null }) {
    this._config = config;
    this._eventBus = eventBus;
    this._stateManager = stateManager;
    this._storyFlags = storyFlags;
    this._relationship = relationship;
    this._storyFoundation = storyFoundation;
    this._playerFreedom = playerFreedom;
    this._consequenceSystem = consequenceSystem;

    this._characters = new Map();
    this._mainScenes = new Map();
    this._scenes = new Map();

    this._activeScene = null;
    this._activeLineIndex = -1;
    this._activeResolvedEntry = null;
    this._choiceLockedForLine = false;
    this._loaded = false;
  }

  async init() {
    await Promise.all([
      this._loadCharacters(this._config.environment.dataPaths.characters),
      this._loadMainDialogues(this._config.environment.dataPaths.dialogues)
    ]);
    this._loaded = true;
    return {
      characterCount: this._characters.size,
      sceneCount: this._scenes.size
    };
  }

  async _loadCharacters(path) {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Gagal memuatkan data watak (${path}): HTTP ${res.status}`);
    }
    const payload = await res.json();
    if (!payload || !Array.isArray(payload.characters)) {
      throw new Error("Format fail characters.json tidak sah.");
    }

    this._characters.clear();
    for (const char of payload.characters) {
      if (!char?.id || !char?.name) {
        throw new Error("Setiap rekod watak mesti mempunyai 'id' dan 'name'.");
      }
      this._characters.set(char.id, Object.freeze({ ...char }));
    }
  }

  async _loadMainDialogues(path) {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Gagal memuatkan data dialog (${path}): HTTP ${res.status}`);
    }
    const payload = await res.json();
    const combinedScenes = Array.isArray(payload?.scenes) ? [...payload.scenes] : [];

    // Sokong pemuatan fail cerita modular mengikut chapter (Phase 07)
    if (Array.isArray(payload?.chapterFiles) && payload.chapterFiles.length > 0) {
      const chapterPayloads = await Promise.all(
        payload.chapterFiles.map(async (filePath) => {
          const chapterRes = await fetch(filePath, { cache: "no-store" });
          if (!chapterRes.ok) {
            throw new Error(`Gagal memuatkan fail cerita chapter (${filePath}): HTTP ${chapterRes.status}`);
          }
          return chapterRes.json();
        })
      );

      for (const chPayload of chapterPayloads) {
        if (chPayload && Array.isArray(chPayload.scenes)) {
          combinedScenes.push(...chPayload.scenes);
        }
      }
    }

    this._mainScenes = this._parseDialoguePack({ scenes: combinedScenes });
    this._scenes = new Map(this._mainScenes);
  }

  _parseDialoguePack(payload) {
    if (!payload || !Array.isArray(payload.scenes)) {
      throw new Error("Format pek dialog tidak sah: senarai 'scenes' diperlukan.");
    }

    const map = new Map();
    for (const scene of payload.scenes) {
      if (!scene?.id || !Array.isArray(scene.lines) || scene.lines.length === 0) {
        throw new Error(`Scene dialog '${scene?.id || "tanpa_id"}' mesti mempunyai 'id' dan sekurang-kurangnya satu baris.`);
      }
      if (map.has(scene.id)) {
        throw new Error(`ID scene dialog bertindih dikesan: '${scene.id}'.`);
      }
      map.set(scene.id, scene);
    }
    return map;
  }

  /**
   * Muatkan pek dialog ujian berasingan tanpa mencemarkan data cerita sebenar.
   * @param {object} pack
   */
  loadTestDialoguePack(pack) {
    const parsed = this._parseDialoguePack(pack);
    this.stopScene();
    this._scenes = parsed;
    return this._scenes.size;
  }

  /**
   * Pulihkan semula pek dialog cerita rasmi.
   */
  restoreMainDialoguePack() {
    this.stopScene();
    this._scenes = new Map(this._mainScenes);
    return this._scenes.size;
  }

  isLoaded() {
    return this._loaded;
  }

  getCharacter(characterId) {
    if (!characterId) return null;
    const base = this._characters.get(characterId);
    if (!base) return null;

    if (base.isProtagonist) {
      const playerName = this._stateManager.getSection("player").name || base.name;
      return { ...base, name: playerName };
    }
    return base;
  }

  getScene(sceneId) {
    return this._scenes.get(sceneId) ?? null;
  }

  getScenesForChapter(chapterId) {
    return Array.from(this._scenes.values()).filter((s) => s.chapterId === chapterId);
  }

  isActive() {
    return this._activeScene !== null;
  }

  getCurrentEntry() {
    return this._activeResolvedEntry;
  }

  getActiveSceneMeta() {
    if (!this._activeScene) return null;
    return {
      id: this._activeScene.id,
      chapterId: this._activeScene.chapterId || null,
      locationId: this._activeScene.locationId || null,
      title: this._activeScene.title || "",
      lineIndex: this._activeLineIndex,
      totalLines: this._activeScene.lines.length
    };
  }

  /**
   * Mulakan satu scene dialog dengan perlindungan anti-pertindihan dan anti-ulangan.
   * @param {string} sceneId
   * @param {{ allowReplay?: boolean, startIndex?: number }} [options]
   */
  startScene(sceneId, options = {}) {
    const { allowReplay = false, startIndex = 0 } = options;
    const scene = this._scenes.get(sceneId);

    if (!scene) {
      throw new Error(`Scene dialog '${sceneId}' tidak ditemui.`);
    }

    // Elakkan pertindihan jika scene yang sama sedang aktif
    if (this._activeScene && this._activeScene.id === sceneId && this._activeResolvedEntry) {
      return { ok: true, alreadyActive: true, entry: this._activeResolvedEntry };
    }

    // Elakkan ulangan bagi scene sekali main yang telah selesai
    if (scene.once !== false && !allowReplay && this._stateManager.isSceneCompleted(sceneId)) {
      return { ok: false, reason: "already_completed" };
    }

    // Semak syarat pembukaan scene jika ditetapkan
    if (scene.conditions && !this._checkConditions(scene.conditions)) {
      return { ok: false, reason: "conditions_not_met" };
    }

    this._activeScene = scene;
    this._activeLineIndex = -1;
    this._activeResolvedEntry = null;
    this._choiceLockedForLine = false;

    if (scene.locationId) {
      this._stateManager.setCurrentLocation(scene.locationId);
    }

    this._stateManager.updateStoryProgress({
      activeSceneId: scene.id,
      activeLineIndex: startIndex
    });

    this._eventBus.emit(EVENTS.DIALOGUE_STARTED, {
      sceneId: scene.id,
      chapterId: scene.chapterId || this._stateManager.getSection("currentChapter"),
      locationId: scene.locationId || this._stateManager.getSection("currentLocation"),
      title: scene.title || ""
    });

    const entry = this._moveToIndex(startIndex);
    return { ok: true, entry };
  }

  stopScene() {
    this._activeScene = null;
    this._activeLineIndex = -1;
    this._activeResolvedEntry = null;
    this._choiceLockedForLine = false;
  }

  /**
   * Teruskan ke baris dialog seterusnya (disekat jika menunggu pilihan pemain).
   */
  advance() {
    if (!this._activeScene || !this._activeResolvedEntry) {
      return { ok: false, reason: "no_active_scene" };
    }

    if (this._activeResolvedEntry.choices.length > 0) {
      return { ok: false, reason: "awaiting_choice", entry: this._activeResolvedEntry };
    }

    const currentRaw = this._activeScene.lines[this._activeLineIndex];
    const resolvedVariant = this._activeResolvedEntry._variant || null;
    const nextSceneId = resolvedVariant?.nextSceneId || currentRaw?.nextSceneId || null;
    const nextLineId = resolvedVariant?.nextLineId || currentRaw?.nextLineId || null;
    const endScene = Boolean(resolvedVariant?.endScene || currentRaw?.endScene);

    if (nextSceneId) {
      this._finishCurrentScene({ transitioningTo: nextSceneId });
      return this.startScene(nextSceneId);
    }

    if (endScene) {
      const summary = this._finishCurrentScene();
      return { ok: true, ended: true, summary };
    }

    if (nextLineId) {
      const targetIdx = this._findLineIndexById(nextLineId);
      if (targetIdx === -1) {
        throw new Error(`Baris sasaran '${nextLineId}' tidak ditemui dalam scene '${this._activeScene.id}'.`);
      }
      const entry = this._moveToIndex(targetIdx);
      return { ok: true, ended: entry === null, entry };
    }

    const entry = this._moveToIndex(this._activeLineIndex + 1);
    return { ok: true, ended: entry === null, entry };
  }

  /**
   * Pilih salah satu pilihan dialog, laksanakan kesannya sekali sahaja, dan teruskan cabang cerita.
   * @param {string} choiceId
   */
  selectChoice(choiceId) {
    if (!this._activeScene || !this._activeResolvedEntry) {
      return { ok: false, reason: "no_active_scene" };
    }

    if (this._choiceLockedForLine) {
      return { ok: false, reason: "choice_already_selected" };
    }

    const availableChoices = this._activeResolvedEntry.choices;
    const chosen = availableChoices.find((c) => c.id === choiceId);

    if (!chosen) {
      return { ok: false, reason: "invalid_choice" };
    }

    this._choiceLockedForLine = true;

    const sceneId = this._activeScene.id;
    const lineId = this._activeResolvedEntry.id;
    const decisionId = chosen.decisionId || chosen.id;
    const effectKey = `choice:${sceneId}:${lineId}:${chosen.id}`;

    this._stateManager.recordDecision(decisionId);
    const enrichedEffects = chosen.effects ? { ...chosen.effects } : null;
    if (enrichedEffects?.freedom?.majorChoice) {
      enrichedEffects.freedom = {
        ...enrichedEffects.freedom,
        majorChoice: {
          ...enrichedEffects.freedom.majorChoice,
          choiceId: chosen.id,
          choiceLabel: chosen.text,
          sceneId
        }
      };
    }

    const appliedFeedback = this._applyEffectsOnce(effectKey, enrichedEffects);

    this._eventBus.emit(EVENTS.CHOICE_SELECTED, {
      sceneId,
      lineId,
      choiceId: chosen.id,
      decisionId,
      label: chosen.text,
      feedback: appliedFeedback
    });

    if (chosen.nextSceneId) {
      this._finishCurrentScene({ transitioningTo: chosen.nextSceneId });
      return this.startScene(chosen.nextSceneId);
    }

    if (chosen.endScene) {
      const summary = this._finishCurrentScene();
      return { ok: true, ended: true, summary, feedback: appliedFeedback };
    }

    if (chosen.nextLineId) {
      const targetIdx = this._findLineIndexById(chosen.nextLineId);
      if (targetIdx === -1) {
        throw new Error(`Baris cabang '${chosen.nextLineId}' tidak ditemui dalam scene '${sceneId}'.`);
      }
      const entry = this._moveToIndex(targetIdx);
      return { ok: true, ended: entry === null, entry, feedback: appliedFeedback };
    }

    const entry = this._moveToIndex(this._activeLineIndex + 1);
    return { ok: true, ended: entry === null, entry, feedback: appliedFeedback };
  }

  _moveToIndex(startIndex) {
    if (!this._activeScene) return null;

    let idx = startIndex;
    while (idx < this._activeScene.lines.length) {
      const rawLine = this._activeScene.lines[idx];

      if (rawLine.conditions && !this._checkConditions(rawLine.conditions)) {
        idx += 1;
        continue;
      }

      const resolved = this._resolveLine(rawLine, idx);
      if (!resolved) {
        idx += 1;
        continue;
      }

      this._activeLineIndex = idx;
      this._activeResolvedEntry = resolved;
      this._choiceLockedForLine = false;

      this._stateManager.updateStoryProgress({
        activeSceneId: this._activeScene.id,
        activeLineIndex: idx
      });

      const lineEffects = resolved._variant?.effects || rawLine.effects;
      if (lineEffects) {
        const effectKey = `line:${this._activeScene.id}:${resolved.id}`;
        resolved.appliedFeedback = this._applyEffectsOnce(effectKey, lineEffects);
      }

      this._eventBus.emit(EVENTS.DIALOGUE_LINE, this._publicEntry(resolved));

      if (resolved.choices.length > 0) {
        this._eventBus.emit(EVENTS.DIALOGUE_CHOICES, {
          sceneId: this._activeScene.id,
          lineId: resolved.id,
          choices: resolved.choices
        });
      }

      return this._publicEntry(resolved);
    }

    this._finishCurrentScene();
    return null;
  }

  _resolveLine(rawLine, idx) {
    const state = this._stateManager.getState();
    let chosenVariant = null;

    if (Array.isArray(rawLine.variants) && rawLine.variants.length > 0) {
      chosenVariant = rawLine.variants.find((v) => !v.conditions || this._checkConditions(v.conditions)) || null;
      if (!chosenVariant) {
        return null;
      }
    }

    const source = chosenVariant ? { ...rawLine, ...chosenVariant } : rawLine;
    const isNarrative = source.type === "narrative" || !source.speaker;
    const character = isNarrative ? null : this.getCharacter(source.speaker);

    const rawChoices = Array.isArray(source.choices) ? source.choices : [];
    const eligibleChoices = rawChoices
      .filter((choice) => !choice.conditions || this._checkConditions(choice.conditions))
      .map((choice) => ({
        ...choice,
        text: interpolateText(choice.text, state),
        hint: choice.hint ? interpolateText(choice.hint, state) : ""
      }));

    return {
      id: rawLine.id || `line_${idx}`,
      index: idx,
      sceneId: this._activeScene.id,
      type: isNarrative ? "narrative" : "dialogue",
      speakerId: isNarrative ? null : source.speaker,
      speakerName: isNarrative ? null : (character?.name || source.speakerName || source.speaker),
      speakerRole: isNarrative ? null : (character?.roleLabel || ""),
      speakerTone: isNarrative ? "narrative" : (character?.tone || "neutral"),
      speakerPortrait: isNarrative ? null : (character?.portraitRef || null),
      mood: source.mood || "normal",
      textEffect: source.textEffect || null,
      text: interpolateText(source.text, state),
      choices: eligibleChoices,
      explorationContext: source.explorationContext || null,
      appliedFeedback: [],
      _variant: chosenVariant
    };
  }

  _publicEntry(entry) {
    if (!entry) return null;
    const { _variant, ...rest } = entry;
    return rest;
  }

  _applyEffectsOnce(effectKey, effects) {
    if (this._consequenceSystem) {
      return this._consequenceSystem.applyImmediateEffects(effectKey, effects);
    }

    const feedback = [];
    if (!effects || typeof effects !== "object") {
      return feedback;
    }

    if (this._stateManager.hasEffectApplied(effectKey)) {
      return feedback;
    }

    this._stateManager.markEffectApplied(effectKey);

    if (effects.setFlags && typeof effects.setFlags === "object") {
      this._storyFlags.setMany(effects.setFlags);
    }

    if (Number.isFinite(effects.trustDelta) && effects.trustDelta !== 0) {
      this._relationship.adjustTrust(effects.trustDelta, effects.trustReason || "");
      feedback.push(
        effects.trustDelta > 0
          ? "Kepercayaan Farid meningkat."
          : "Kepercayaan Farid berkurang."
      );
    }

    if (Number.isFinite(effects.safetyDelta) && effects.safetyDelta !== 0) {
      this._relationship.adjustSafety(effects.safetyDelta, effects.safetyReason || "");
      feedback.push(
        effects.safetyDelta > 0
          ? "Keadaan keselamatan Farid lebih terkawal."
          : "Risiko keselamatan Farid meningkat."
      );
    }

    if (effects.addFriendClue && typeof effects.addFriendClue === "object") {
      const added = this._relationship.addClue(effects.addFriendClue.id, effects.addFriendClue.summary);
      if (added) {
        feedback.push(`Petunjuk dicatat: ${effects.addFriendClue.summary}`);
      }
    }

    if (effects.setFriendFlags && typeof effects.setFriendFlags === "object") {
      for (const [k, v] of Object.entries(effects.setFriendFlags)) {
        this._relationship.setFriendFlag(k, Boolean(v));
      }
    }

    if (effects.recordInfo) {
      const infos = Array.isArray(effects.recordInfo) ? effects.recordInfo : [effects.recordInfo];
      for (const infoId of infos) {
        this._stateManager.recordKnownInfo(infoId);
      }
    }

    if (effects.paranormalCue && typeof effects.paranormalCue === "object") {
      const cue = {
        ...effects.paranormalCue,
        timestamp: new Date().toISOString()
      };
      this._stateManager.recordParanormalCue(cue);
      this._eventBus.emit(EVENTS.PARANORMAL_CUE, cue);
      if (cue.notice) {
        feedback.push(cue.notice);
      }
    }

    if (effects.setLocation && typeof effects.setLocation === "string") {
      this._stateManager.setCurrentLocation(effects.setLocation);
    }

    if (this._playerFreedom && effects.freedom && typeof effects.freedom === "object") {
      const f = effects.freedom;

      if (f.majorChoice && typeof f.majorChoice === "object") {
        this._playerFreedom.recordMajorChoice(f.majorChoice);
      }

      if (f.action && typeof f.action === "object") {
        this._playerFreedom.recordAction(f.action);
      }

      if (typeof f.setRoute === "string") {
        this._playerFreedom.setRoute(f.setRoute, f.routeReason || "");
      }

      if (f.unlockBranch) {
        const branches = Array.isArray(f.unlockBranch) ? f.unlockBranch : [f.unlockBranch];
        for (const b of branches) {
          this._playerFreedom.unlockBranch(b);
        }
      }

      if (f.traitDelta && typeof f.traitDelta === "object") {
        this._playerFreedom.adjustTraits(f.traitDelta);
      }

      if (f.optionalObjective && typeof f.optionalObjective === "object") {
        this._playerFreedom.setOptionalObjective(f.optionalObjective);
      }

      if (f.endingWeight && typeof f.endingWeight === "object") {
        this._playerFreedom.adjustEndingWeights(f.endingWeight);
      }
    }

    return feedback;
  }

  _finishCurrentScene(extra = {}) {
    const finished = this._activeScene;
    if (!finished) return null;

    this._stateManager.markSceneCompleted(finished.id);

    const onCompleteFeedback = finished.onComplete?.effects
      ? this._applyEffectsOnce(`sceneComplete:${finished.id}`, finished.onComplete.effects)
      : [];

    const summary = {
      sceneId: finished.id,
      chapterId: finished.chapterId || this._stateManager.getSection("currentChapter"),
      completesChapter: Boolean(finished.onComplete?.completesChapter),
      nextSceneId: extra.transitioningTo || null,
      feedback: onCompleteFeedback
    };

    this._activeScene = null;
    this._activeLineIndex = -1;
    this._activeResolvedEntry = null;
    this._choiceLockedForLine = false;

    this._stateManager.updateStoryProgress({
      activeSceneId: null,
      activeLineIndex: 0
    });

    this._eventBus.emit(EVENTS.DIALOGUE_ENDED, summary);
    return summary;
  }

  _findLineIndexById(lineId) {
    if (!this._activeScene) return -1;
    return this._activeScene.lines.findIndex((line) => line.id === lineId);
  }

  _checkConditions(conditions) {
    return evaluateConditions(conditions, {
      state: this._stateManager.getState(),
      chapters: this._storyFoundation.getAllChapters()
    });
  }
}
