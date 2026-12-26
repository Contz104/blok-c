/**
 * BLOK C — Entry Point Aplikasi Utama (Phase 01 / Milestone 02–04)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Hanya menguruskan bootstrap aplikasi, menyambungkan status permulaan ke DOM,
 * dan menyerahkan semua logik enjin kepada modul teras.
 */

import { GAME_CONFIG } from "./core/config.js";
import { GameEngine } from "./engine/game-engine.js";

function renderIdentityFromConfig(config) {
  const titleEl = document.getElementById("game-title");
  const studioEl = document.getElementById("studio-label");
  const taglineEl = document.getElementById("game-tagline");
  const footerEl = document.getElementById("footer-credits");

  document.title = `${config.identity.name} — ${config.identity.developer}`;

  if (titleEl) titleEl.textContent = config.identity.name;
  if (studioEl) studioEl.textContent = `${config.identity.developer.toUpperCase()} MEMPERSEMBAHKAN`;
  if (taglineEl) taglineEl.textContent = `\u201C${config.identity.tagline}\u201D`;
  if (footerEl) {
    footerEl.textContent = `${config.identity.name} \u2022 ${config.identity.developer} \u2022 Dicipta oleh ${config.identity.creator}`;
  }
}

function renderFoundationReady(summary) {
  const summaryEl = document.getElementById("foundation-summary");
  const statusEl = document.getElementById("init-status");
  const metaEl = document.getElementById("foundation-meta");
  const versionEl = document.getElementById("meta-version");
  const phaseEl = document.getElementById("meta-phase");
  const modulesEl = document.getElementById("meta-modules");
  const dataEl = document.getElementById("meta-data");

  if (summaryEl) {
    summaryEl.textContent = "Sebuah asrama sekolah lama. Satu gangguan yang tidak pernah reda. Asas teknikal permainan telah siap sedia.";
  }

  if (statusEl) {
    statusEl.textContent = `Asas sistem sedia (${summary.gameState})`;
    statusEl.classList.remove("init-status--error");
    statusEl.classList.add("init-status--ready");
  }

  if (versionEl) versionEl.textContent = `v${summary.version}`;
  if (phaseEl) phaseEl.textContent = `Phase 0${summary.phase} (Asas Projek)`;
  if (modulesEl) modulesEl.textContent = summary.modules.join(", ");
  if (dataEl) dataEl.textContent = `${summary.chapterCount} chapter • ${summary.locationCount} lokasi`;

  if (metaEl) {
    metaEl.hidden = false;
  }
}

function renderFoundationError(errorRecord) {
  const statusEl = document.getElementById("init-status");
  if (statusEl) {
    statusEl.textContent = errorRecord?.userMessage || "Gagal memulakan asas sistem BLOK C.";
    statusEl.classList.remove("init-status--ready");
    statusEl.classList.add("init-status--error");
  }
}

async function bootstrap() {
  renderIdentityFromConfig(GAME_CONFIG);

  const engine = new GameEngine({ config: GAME_CONFIG });
  engine.getErrorHandler().setCriticalCallback(renderFoundationError);

  const result = await engine.initialize();

  if (result.ok) {
    renderFoundationReady(result.summary);
  } else {
    renderFoundationError(result.error);
  }

  if (GAME_CONFIG.environment.exposeDebugInterface) {
    window.__BLOK_C__ = Object.freeze({
      engine,
      config: GAME_CONFIG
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
