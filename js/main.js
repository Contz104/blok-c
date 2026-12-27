/**
 * BLOK C — Entry Point Aplikasi Utama (Phase 02 / Main Menu & UI)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Memulakan GameEngine, mendaftarkan pengawal navigasi dan modul antaramuka menu
 * serta tetapan tanpa menempatkan logik monolitik di sini.
 */

import { GAME_CONFIG } from "./core/config.js?v=1.0.4";
import { GameEngine } from "./engine/game-engine.js?v=1.0.4";
import { NavigationController } from "./ui/navigation-controller.js?v=1.0.4";
import { MenuUI } from "./ui/menu-ui.js?v=1.0.4";
import { SettingsUI } from "./ui/settings-ui.js?v=1.0.4";
import { DialogueUI } from "./ui/dialogue-ui.js?v=1.0.4";
import { ExplorationUI } from "./ui/exploration-ui.js?v=1.0.4";
import { InventoryUI } from "./ui/inventory-ui.js?v=1.0.4";
import { JournalUI } from "./ui/journal-ui.js?v=1.0.4";
import { HorrorUI } from "./ui/horror-ui.js?v=1.0.4";
import { SaveUI } from "./ui/save-ui.js?v=1.0.4";
import { EndingUI } from "./ui/ending-ui.js?v=1.0.4";

function showFatalError(errorRecord) {
  const banner = document.getElementById("app-boot-error");
  if (!banner) return;
  banner.textContent = errorRecord?.userMessage || "Gagal memulakan sistem BLOK C. Sila muat semula halaman.";
  banner.hidden = false;
}

async function bootstrap() {
  const engine = new GameEngine({ config: GAME_CONFIG });
  engine.getErrorHandler().setCriticalCallback(showFatalError);

  const result = await engine.initialize();
  if (!result.ok) {
    showFatalError(result.error);
    return result;
  }

  const navigation = new NavigationController({
    eventBus: engine.getEventBus(),
    errorHandler: engine.getErrorHandler(),
    defaultScreen: "main-menu",
    initialScreen: "welcome-screen"
  });
  navigation.init();

  const menuUI = new MenuUI({ engine, navigation });
  menuUI.init();

  const settingsUI = new SettingsUI({ engine });
  settingsUI.init();

  const dialogueUI = new DialogueUI({ engine, navigation });
  dialogueUI.init();

  const explorationUI = new ExplorationUI({ engine, navigation });
  explorationUI.init();

  const inventoryUI = new InventoryUI({ engine, navigation });
  inventoryUI.init();

  const journalUI = new JournalUI({ engine, navigation });
  journalUI.init();

  const horrorUI = new HorrorUI({ engine, navigation });
  horrorUI.init();

  const saveUI = new SaveUI({ engine, navigation });
  saveUI.init();

  const endingUI = new EndingUI({ engine, navigation });
  endingUI.init();

  document.body.dataset.appReady = "true";

  if (GAME_CONFIG.environment.exposeDebugInterface) {
    window.__BLOK_C__ = Object.freeze({
      engine,
      config: GAME_CONFIG,
      navigation,
      menuUI,
      settingsUI,
      dialogueUI,
      explorationUI,
      inventoryUI,
      journalUI,
      horrorUI,
      saveUI,
      endingUI
    });
  }

  return result;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    void bootstrap();
  }, { once: true });
} else {
  void bootstrap();
}
