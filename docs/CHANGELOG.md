# CHANGELOG — BLOK C

Semua perubahan penting bagi projek **BLOK C** oleh **Starless Studio (Contz)** direkodkan dalam fail ini mengikut fasa dan milestone.

---

## [0.2.0-development] — Phase 02: Main Menu & UI (2026-12-26)

### Milestone 05 — Responsive UI & Final Testing
- Menjalankan 8 ujian fungsi & ketekalan hujung ke hujung dalam Chrome Headless (8/8 lulus) termasuk muat semula halaman (*page refresh*), pemulihan tetapan/simpanan rosak, navigasi papan kekunci (`Escape`), dan pengesahan 0 *horizontal overflow* merentasi Desktop (`1280x800`), Mudah Alih Portrait (`375x812`) dan Landscape (`812x375`).
- Mengesahkan pemuatan sifar ralat konsol pada Google Chrome dan Microsoft Edge.
- Mengemas kini muatan segera skrin Menu Utama, bar skrol gelap, dan penyelarasan fokus tajuk untuk aksesibiliti.
- Menjalankan audit Bahasa Melayu Malaysia ke atas semua fail (0 istilah Bahasa Indonesia).

### Milestone 04 — Settings Interface
- Membina `js/core/settings-manager.js` dan `js/ui/settings-ui.js` bagi Kelantangan Utama/Muzik/SFX, Bisukan Semua Audio, Kelajuan Teks (`Perlahan`/`Sederhana`/`Pantas`), Kesan Skrin, Gegaran Skrin, Tahap Seram (`Dikurangkan`/`Biasa`), paparan bahasa rasmi `Bahasa Melayu (Malaysia)`, dan butang `Tetapan Asal`.
- Menyimpan dan memuatkan tetapan melalui `LocalStorage` dengan pengesahan nilai dan pemulihan selamat jika data rosak, serta menerapkan kesan visual (`data-screen-effects`, `data-horror-intensity`) secara langsung ke DOM.

### Milestone 03 — Navigation System
- Membina `js/ui/navigation-controller.js` bagi mengurus peralihan antara 7 skrin (`main-menu`, `new-game`, `session-ready`, `load-game`, `settings`, `credits`, `exit-screen`), sejarah butang Kembali, sekatan sasaran tidak sah, dan kekunci `Escape`.

### Milestone 02 — Main Menu Visual Design
- Membangunkan identiti visual seram asrama lama Malaysia berasaskan CSS tulen (koridor gelap, cahaya lampu pendarfluor malap terkawal, sempadan merah gelap, bingkai *portrait text-adventure*) dalam `css/main.css`, `css/menu.css`, dan `css/responsive.css`.

### Milestone 01 — Main Menu Structure
- Membina `js/core/save-inspector.js` dan `js/ui/menu-ui.js` bagi Permainan Baharu (borang nama protagonis & permulaan `StateManager`), Sambung Permainan (semakan simpanan sah dalam `LocalStorage`), Muatkan Permainan (tanpa slot palsu), Tetapan, Kredit rasmi, dan skrin Keluar mesra pelayar.
- Menaik taraf versi konfigurasi kepada `0.2.0-development` dalam `js/core/config.js` dan mendaftarkan modul `settings` serta `saves` dalam `js/engine/game-engine.js`.

---

## [0.1.0-development] — Phase 01: Project Foundation (2026-12-26)

### Milestone 05 — Foundation Testing
- Menjalankan 7 ujian automatik ES Modules dalam Chrome Headless meliputi konfigurasi, `EventBus`, `ErrorHandler`, `ModuleRegistry`, `StateManager`, `LocationFoundation`, `StoryFoundation` dan `GameEngine` (7/7 lulus).
- Mengesahkan pemuatan `index.html`, CSS, JS dan JSON pada Google Chrome dan Microsoft Edge dengan 0 ralat konsol.
- Mengesahkan susun atur responsif desktop (`1280x800`) dan mudah alih (`375x812`, `scrollWidth === innerWidth`, tiada *horizontal overflow*).
- Membaiki penyelarasan teks ringkasan selepas status `READY` dan jarak huruf tajuk pada skrin `<= 480px`.

### Milestone 04 — Initial Game Engine
- Membina `js/core/state-manager.js` bagi struktur asas state (status aplikasi, chapter, lokasi, pemain, inventori, bukti, story flags, hubungan sahabat, status pemain dan tetapan).
- Membina `js/engine/location-foundation.js` dan `js/data/locations.json` (6 lokasi utama + 1 lokasi rahsia).
- Membina `js/engine/story-foundation.js` dan `js/data/chapters.json` (7 chapter utama).
- Membina `js/engine/game-engine.js` bagi menyelaraskan pemulaan enjin, pendaftaran modul dan pengesahan kesediaan.

### Milestone 03 — Game Configuration
- Membina `js/core/config.js` sebagai sumber konfigurasi tunggal (`GAME_CONFIG` yang dibekukan secara mendalam, `validateConfig`, dan `getDefaultSettings`).
- Menetapkan versi `0.1.0-development`, bahasa `Bahasa Melayu (ms-MY)`, platform Desktop & Mobile Web, kaedah simpanan `LocalStorage`, dan token susun atur *portrait text-adventure*.

### Milestone 02 — Core Architecture
- Membina seni bina JavaScript modular terpisah di bawah `js/core/` dan `js/engine/`.
- Membina `js/core/event-bus.js` untuk komunikasi pub/sub terpisah antara modul dengan pengasingan ralat pendengar.
- Membina `js/core/error-handler.js` untuk pengendalian ralat berpusat dan pelindung rekursi.
- Membina `js/core/module-registry.js` untuk pendaftaran modul, susunan kebergantungan dan pengesanan kitaran.
- Memurnikan `js/main.js` sebagai *entry point* tipis tanpa logik monolitik.

### Milestone 01 — Project Initialization & Dokumentasi
- Menyediakan struktur folder modular (`assets/`, `css/`, `js/`, `docs/`), `index.html`, `README.md`, `.gitignore`, dan fail CSS permulaan.
- Menyimpan `docs/MASTER-GDD.md` (termasuk arah reka bentuk GUI *portrait text-adventure* dan Standard Penulisan Bahasa Melayu Malaysia DBP/PRPM), `docs/DEVELOPMENT-ROADMAP.md`, dan `docs/CHANGELOG.md`.
- Mencipta repositori GitHub `Contz104/blok-c` dan mengesahkan GitHub Pages di `https://contz104.github.io/blok-c/`.
