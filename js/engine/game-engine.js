/**
 * BLOK C — Enjin Permulaan Permainan (Phase 01 / Milestone 02 & 04A)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Menyelaras pemuatan konfigurasi, komunikasi event, pengendalian ralat,
 * pendaftaran modul teras, state manager serta asas lokasi dan cerita.
 */

import { GAME_CONFIG, validateConfig } from "../core/config.js";
import { EventBus, EVENTS } from "../core/event-bus.js";
import { ErrorHandler, ERROR_SEVERITY } from "../core/error-handler.js";
import { ModuleRegistry } from "../core/module-registry.js";
import { StateManager, GAME_STATES } from "../core/state-manager.js";
import { SettingsManager } from "../core/settings-manager.js";
import { SaveInspector } from "../core/save-inspector.js";
import { StoryFlagsSystem } from "../systems/story-flags.js";
import { RelationshipSystem } from "../systems/relationship.js";
import { PlayerFreedomSystem } from "../systems/player-freedom.js";
import { ConsequenceSystem } from "../systems/consequence-system.js";
import { InventorySystem } from "../systems/inventory.js";
import { EvidenceSystem } from "../systems/evidence.js";
import { PlayerStatusSystem } from "../systems/player-status.js";
import { FearSystem } from "../systems/fear-system.js";
import { HorrorAtmosphereSystem } from "../systems/horror-atmosphere.js";
import { InspectionRngSystem } from "../systems/inspection-rng.js";
import { EventSystem } from "../systems/event-system.js";
import { SaveSystem } from "../systems/save-system.js";
import { EndingSystem } from "../systems/ending-system.js";
import { LocationFoundation } from "./location-foundation.js";
import { StoryFoundation } from "./story-foundation.js";
import { DialogueEngine } from "./dialogue-engine.js";
import { StoryEngine } from "./story-engine.js";
import { ExplorationEngine } from "./exploration-engine.js";
import { InteractionEngine } from "./interaction-engine.js";

export class GameEngine {
  /**
   * @param {{ config?: object }} [options]
   */
  constructor(options = {}) {
    this._config = options.config ?? GAME_CONFIG;
    this._eventBus = new EventBus();
    this._errorHandler = new ErrorHandler({
      eventBus: this._eventBus,
      debugLogging: this._config?.environment?.debugLogging ?? true
    });

    this._eventBus.setErrorCallback((error, meta) => {
      this._errorHandler.handle(error, {
        source: `EventBus:${meta?.eventName || "unknown"}`,
        severity: ERROR_SEVERITY.ERROR,
        code: "EVENT_LISTENER_FAILURE",
        details: { eventName: meta?.eventName }
      });
    });

    this._registry = new ModuleRegistry({ eventBus: this._eventBus });
    this._ready = false;
    this._initializedModules = [];
  }

  async initialize() {
    if (this._ready) {
      return { ok: true, summary: this.getReadinessSummary() };
    }

    this._errorHandler.registerGlobalHandlers();
    this._eventBus.emit(EVENTS.APP_BOOT_START, {
      timestamp: new Date().toISOString()
    });

    try {
      // 1. Sahkan konfigurasi global
      const validation = validateConfig(this._config);
      if (!validation.valid) {
        throw new Error(`Konfigurasi tidak sah: ${validation.errors.join(" ")}`);
      }
      this._eventBus.emit(EVENTS.CONFIG_LOADED, {
        name: this._config.identity.name,
        version: this._config.identity.version
      });

      // 2. Daftarkan modul teras dengan kebergantungan yang jelas
      const stateManager = new StateManager({
        config: this._config,
        eventBus: this._eventBus
      });

      const settingsManager = new SettingsManager({
        config: this._config,
        eventBus: this._eventBus,
        errorHandler: this._errorHandler,
        stateManager
      });

      const saveInspector = new SaveInspector({
        config: this._config,
        errorHandler: this._errorHandler
      });

      const locationFoundation = new LocationFoundation({
        config: this._config,
        stateManager
      });

      const storyFoundation = new StoryFoundation({
        config: this._config,
        stateManager
      });

      const storyFlags = new StoryFlagsSystem({
        stateManager
      });

      const relationship = new RelationshipSystem({
        config: this._config,
        stateManager,
        eventBus: this._eventBus
      });

      const playerFreedom = new PlayerFreedomSystem({
        stateManager,
        eventBus: this._eventBus
      });

      const consequenceSystem = new ConsequenceSystem({
        eventBus: this._eventBus,
        stateManager,
        storyFlags,
        relationship,
        playerFreedom,
        storyFoundation
      });

      const dialogueEngine = new DialogueEngine({
        config: this._config,
        eventBus: this._eventBus,
        stateManager,
        storyFlags,
        relationship,
        storyFoundation,
        playerFreedom,
        consequenceSystem
      });

      const storyEngine = new StoryEngine({
        config: this._config,
        eventBus: this._eventBus,
        stateManager,
        storyFoundation,
        locationFoundation,
        dialogueEngine,
        storyFlags,
        playerFreedom
      });

      const inventorySystem = new InventorySystem({
        config: this._config,
        eventBus: this._eventBus,
        stateManager,
        locationFoundation,
        storyFoundation
      });

      const evidenceSystem = new EvidenceSystem({
        config: this._config,
        eventBus: this._eventBus,
        stateManager,
        locationFoundation,
        storyFoundation
      });

      const explorationEngine = new ExplorationEngine({
        eventBus: this._eventBus,
        stateManager,
        locationFoundation,
        storyFoundation,
        playerFreedom,
        consequenceSystem
      });

      const interactionEngine = new InteractionEngine({
        eventBus: this._eventBus,
        stateManager,
        locationFoundation,
        storyFoundation,
        explorationEngine,
        consequenceSystem,
        inventorySystem,
        evidenceSystem
      });

      inventorySystem.bindServices({
        exploration: explorationEngine,
        interaction: interactionEngine,
        evidence: evidenceSystem,
        storyFlags
      });

      const playerStatusSystem = new PlayerStatusSystem({
        config: this._config,
        eventBus: this._eventBus,
        stateManager
      });

      const fearSystem = new FearSystem({
        config: this._config,
        eventBus: this._eventBus,
        stateManager,
        settingsManager,
        playerStatus: playerStatusSystem
      });

      playerStatusSystem.bindFearSystem(fearSystem);

      const horrorAtmosphere = new HorrorAtmosphereSystem({
        config: this._config,
        eventBus: this._eventBus,
        settingsManager,
        fearSystem,
        locationFoundation
      });

      const inspectionRng = new InspectionRngSystem({
        config: this._config,
        stateManager,
        storyFoundation,
        fearSystem,
        playerStatus: playerStatusSystem,
        atmosphere: horrorAtmosphere,
        evidenceSystem,
        consequenceSystem
      });
      interactionEngine.bindInspectionRng(inspectionRng);

      consequenceSystem.bindStoryServices({
        fearSystem,
        playerStatus: playerStatusSystem,
        evidenceSystem,
        inventorySystem,
        horrorAtmosphere
      });

      const paranormalEventSystem = new EventSystem({
        config: this._config,
        eventBus: this._eventBus,
        stateManager,
        storyFoundation,
        fearSystem,
        playerStatus: playerStatusSystem,
        atmosphere: horrorAtmosphere,
        consequenceSystem,
        evidenceSystem,
        playerFreedom
      });

      const endingSystem = new EndingSystem({
        config: this._config,
        eventBus: this._eventBus,
        errorHandler: this._errorHandler,
        stateManager,
        storyEngine,
        evidenceSystem,
        relationship,
        playerFreedom
      });

      const saveSystem = new SaveSystem({
        config: this._config,
        eventBus: this._eventBus,
        errorHandler: this._errorHandler,
        stateManager,
        settingsManager,
        storyFoundation,
        locationFoundation
      });

      saveSystem.bindServices({
        storyEngine,
        fearSystem,
        horrorAtmosphere,
        endingSystem
      });

      this._registry.register("state", stateManager);
      this._registry.register("settings", settingsManager, { dependencies: ["state"] });
      this._registry.register("saves", saveInspector, { dependencies: ["state"] });
      this._registry.register("flags", storyFlags, { dependencies: ["state"] });
      this._registry.register("relationship", relationship, { dependencies: ["state"] });
      this._registry.register("freedom", playerFreedom, { dependencies: ["state"] });
      this._registry.register("locations", locationFoundation, { dependencies: ["state"] });
      this._registry.register("story", storyFoundation, { dependencies: ["state"] });
      this._registry.register("inventory", inventorySystem, {
        dependencies: ["state", "locations", "story"]
      });
      this._registry.register("evidence", evidenceSystem, {
        dependencies: ["state", "locations", "story"]
      });
      this._registry.register("consequences", consequenceSystem, {
        dependencies: ["state", "flags", "relationship", "freedom", "story"]
      });
      this._registry.register("playerStatus", playerStatusSystem, { dependencies: ["state"] });
      this._registry.register("fear", fearSystem, {
        dependencies: ["state", "settings", "playerStatus"]
      });
      this._registry.register("atmosphere", horrorAtmosphere, {
        dependencies: ["state", "settings", "locations", "fear"]
      });
      this._registry.register("inspectionRng", inspectionRng, {
        dependencies: ["state", "story", "fear", "playerStatus", "atmosphere", "evidence", "consequences"]
      });
      this._registry.register("paranormalEvents", paranormalEventSystem, {
        dependencies: ["state", "story", "fear", "playerStatus", "atmosphere", "consequences", "evidence", "freedom"]
      });
      this._registry.register("dialogue", dialogueEngine, {
        dependencies: ["state", "flags", "relationship", "freedom", "consequences", "story"]
      });
      this._registry.register("storyEngine", storyEngine, {
        dependencies: ["state", "flags", "freedom", "consequences", "locations", "story", "dialogue"]
      });
      this._registry.register("exploration", explorationEngine, {
        dependencies: ["state", "locations", "story", "freedom", "consequences", "inventory", "evidence"]
      });
      this._registry.register("interaction", interactionEngine, {
        dependencies: ["state", "locations", "story", "consequences", "inventory", "evidence", "exploration"]
      });
      this._registry.register("endingSystem", endingSystem, {
        dependencies: ["state", "storyEngine", "evidence", "relationship", "freedom"]
      });
      this._registry.register("saveSystem", saveSystem, {
        dependencies: ["state", "settings", "story", "locations", "storyEngine", "fear", "atmosphere", "endingSystem"]
      });

      // 3. Mulakan semua modul mengikut urutan kebergantungan
      this._initializedModules = await this._registry.initializeAll({
        config: this._config,
        eventBus: this._eventBus,
        errorHandler: this._errorHandler,
        registry: this._registry
      });

      // 4. Sahkan enjin sedia
      stateManager.setGameState(GAME_STATES.READY);
      this._ready = true;

      const summary = this.getReadinessSummary();
      this._eventBus.emit(EVENTS.ENGINE_READY, summary);

      if (this._config.environment.debugLogging) {
        console.info(
          `[${summary.name} v${summary.version}] Enjin asas sedia — ${summary.modules.length} modul, ${summary.chapterCount} chapter, ${summary.locationCount} lokasi.`
        );
      }

      return { ok: true, summary };
    } catch (error) {
      this._ready = false;

      if (this._registry.has("state")) {
        try {
          this._registry.get("state").setGameState(GAME_STATES.ERROR);
        } catch {
          // Elak ralat berganda semasa pemulihan
        }
      }

      const record = this._errorHandler.handle(error, {
        source: "GameEngine.initialize",
        severity: ERROR_SEVERITY.CRITICAL,
        code: "ENGINE_INIT_FAILED",
        userMessage: "Gagal memulakan asas sistem BLOK C. Sila semak konsol pelayar untuk butiran."
      });

      return { ok: false, error: record };
    }
  }

  isReady() {
    return this._ready;
  }

  getConfig() {
    return this._config;
  }

  getEventBus() {
    return this._eventBus;
  }

  getErrorHandler() {
    return this._errorHandler;
  }

  getRegistry() {
    return this._registry;
  }

  getModule(name) {
    return this._registry.get(name);
  }

  getReadinessSummary() {
    const locations = this._registry.has("locations")
      ? this._registry.get("locations").getAllLocations()
      : [];
    const chapters = this._registry.has("story")
      ? this._registry.get("story").getAllChapters()
      : [];
    const state = this._registry.has("state")
      ? this._registry.get("state").getState()
      : null;

    return Object.freeze({
      ready: this._ready,
      name: this._config.identity.name,
      developer: this._config.identity.developer,
      creator: this._config.identity.creator,
      version: this._config.identity.version,
      phase: this._config.environment.currentPhase,
      language: this._config.language.label,
      modules: Object.freeze([...this._initializedModules]),
      locationCount: locations.length,
      chapterCount: chapters.length,
      gameState: state?.gameState ?? GAME_STATES.BOOTING,
      initialLocation: state?.currentLocation ?? null,
      initialChapter: state?.currentChapter ?? null
    });
  }
}
