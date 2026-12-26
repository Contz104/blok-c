/**
 * BLOK C — Entry Point Permulaan (Phase 01 / Milestone 01)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengesahkan pemuatan dokumen dan modul JavaScript asas tanpa ralat.
 * Seni bina modul teras akan dibangunkan pada Milestone 02.
 */

const PROJECT_META = Object.freeze({
  name: "BLOK C",
  studio: "Starless Studio",
  creator: "Contz",
  phase: "Phase 01 — Project Foundation",
  milestone: "Milestone 01 — Project Initialization"
});

function initProjectFoundation() {
  const statusElement = document.getElementById("init-status");

  if (statusElement) {
    statusElement.textContent = "Asas projek sedia • Phase 01 / Milestone 01";
    statusElement.classList.add("init-status--ready");
  }

  console.info(
    `[${PROJECT_META.name}] ${PROJECT_META.phase} (${PROJECT_META.milestone}) dimuatkan dengan jayanya.`
  );
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initProjectFoundation, { once: true });
} else {
  initProjectFoundation();
}
