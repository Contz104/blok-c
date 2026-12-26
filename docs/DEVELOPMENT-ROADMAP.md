# BLOK C — DEVELOPMENT ROADMAP

**Developer:** Starless Studio  
**Creator:** Contz  
**Target Release:** v1.0.0  
**Structure:** 10 Phases × 5 Milestones = 50 Milestones  
**Source of Truth:** `docs/MASTER-GDD.md`

---

## Overall Progress Overview

| Phase | Name | Milestones Completed | Status |
| :--- | :--- | :---: | :--- |
| Phase 01 | Project Foundation | 5 / 5 | Completed |
| Phase 02 | Main Menu & UI | 5 / 5 | Completed |
| Phase 03 | Core Story Engine | 5 / 5 | Completed |
| Phase 04 | Exploration System | 5 / 5 | Completed |
| Phase 05 | Inventory & Evidence | 5 / 5 | Completed |
| Phase 06 | Player & Horror Systems | 5 / 5 | Completed |
| Phase 07 | Main Story Content | 5 / 5 | Completed |
| Phase 08 | Ending & Save Systems | 5 / 5 | Completed |
| Phase 09 | Audio & Visual Polish | 5 / 5 | Completed |
| Phase 10 | Testing & Release | 5 / 5 | Completed |

---

## PHASE 01 — PROJECT FOUNDATION

**Objective:** Membina asas projek dan struktur teknikal.

### MILESTONE 01 — Project Initialization `[COMPLETED]`
- **Objective:** Menyediakan struktur folder asas projek, halaman HTML utama, fail dokumentasi, serta fail permulaan CSS dan JavaScript supaya projek boleh dibuka dengan stabil dalam browser.
- **Detailed Requirements:**
  - Struktur folder modular (`assets/`, `css/`, `js/`, `docs/`).
  - Fail `index.html` dengan identiti rasmi BLOK C dan pautan relatif (mesra GitHub Pages).
  - Fail `README.md`, `docs/MASTER-GDD.md`, `docs/DEVELOPMENT-ROADMAP.md`, dan `docs/CHANGELOG.md`.
  - Fail permulaan `css/main.css`, `css/menu.css`, `css/gameplay.css`, `css/responsive.css`, dan `js/main.js`.
  - Tiada butang palsu atau fungsi yang belum dibangunkan.
- **Expected Results:** Projek dibuka dalam browser dengan suasana gelap BLOK C, susun atur responsif tanpa horizontal overflow, dan sifar ralat di console.
- **Acceptance Criteria:**
  - Semua folder dan fail asas wujud mengikut struktur modular.
  - `index.html` memaparkan tajuk rasmi BLOK C, identiti Starless Studio / Contz, dan tagline.
  - CSS dan ES Module `js/main.js` dimuatkan tanpa ralat (HTTP 200 & 0 console errors).
  - Paparan desktop dan mobile bebas daripada horizontal overflow.

### MILESTONE 02 — Core Architecture `[COMPLETED]`
- Sediakan struktur JavaScript modular (`js/core/` dan `js/engine/`).
- Wujudkan entry point tipis (`js/main.js`).
- Tetapkan cara modul berkomunikasi (`EventBus`, `ModuleRegistry`, `ErrorHandler`).
- Pastikan struktur mudah dikembangkan.

### MILESTONE 03 — Game Configuration `[COMPLETED]`
- Tetapkan konfigurasi permainan berpusat (`js/core/config.js` dengan `deepFreeze` & `validateConfig`).
- Tetapkan nama (`BLOK C`) dan versi (`0.1.0-development`).
- Tetapkan konfigurasi bahasa (`Bahasa Melayu`, `ms-MY`, standard DBP/PRPM).
- Tetapkan konfigurasi platform, paparan, audio, gameplay, simpanan (`LocalStorage`), dan persekitaran.

### MILESTONE 04 — Initial Game Engine `[COMPLETED]`
- Sediakan asas game initialization (`js/engine/game-engine.js`).
- Sediakan state permainan (`js/core/state-manager.js`).
- Sediakan asas lokasi (`js/engine/location-foundation.js` & `js/data/locations.json`).
- Sediakan asas cerita & chapter (`js/engine/story-foundation.js` & `js/data/chapters.json`).
- Sediakan asas event handling (`js/core/event-bus.js`).

### MILESTONE 05 — Foundation Testing `[COMPLETED]`
- Uji struktur projek dan integriti laluan fail.
- Uji pemuatan fail dan ES Modules dalam Chrome dan Microsoft Edge.
- Uji konfigurasi, state, event bus, registri modul dan pengendalian ralat (7/7 lulus).
- Uji paparan desktop (`1280x800`) dan mobile (`375x812`) dengan `overflowX: false`.
- Selesaikan isu teks status dan jarak huruf mudah alih.

### PHASE 01 ADDITIONAL REQUIREMENT — Player Freedom Foundation `[COMPLETED]`
- Tambah domain `playerFreedom` dalam `js/core/state-manager.js` (`majorChoices`, `actions`, `personalityTraits`, `activeRoute`, `routeHistory`, `unlockedBranches`, `optionalObjectives`, `endingTrack`).
- Bina `js/systems/player-freedom.js` dan sambungkan ke `ConditionEvaluator`, `DialogueEngine`, `StoryEngine` (Chapter Progression) serta `GameEngine`.
- Tambah sokongan laluan alternatif bukan hero (flag `refusedFriend`, pilihan menolak bantuan Farid -> scene `ch01_refused_night`, dan syarat `anyOf` pada pembukaan Chapter 02–03).
- Disahkan melalui 4/4 ujian automatik Chrome Headless tanpa regresi terhadap Phase 01–03.

---

## PHASE 02 — MAIN MENU & UI

**Objective:** Membina sistem menu dan antaramuka.

- [x] **MILESTONE 01 — Main Menu Structure:** Permainan Baharu (borang nama protagonis & pengesahan sesi), Sambung Permainan (semakan simpanan sah), Muatkan Permainan (tanpa slot palsu), Tetapan, Kredit, dan Keluar (mesra pelayar).
- [x] **MILESTONE 02 — Main Menu Visual Design:** Identiti visual seram asrama lama Malaysia (hitam, kelabu gelap, merah gelap), suasana koridor/pendarfluor CSS tulen, tipografi serif, hierarki jelas, dan maklum balas hover/aktif.
- [x] **MILESTONE 03 — Navigation System:** Pengawal navigasi (`js/ui/navigation-controller.js`) dengan sejarah kembali, transisi *fade* ringan, sokongan kekunci `Escape`, pengesahan sasaran tidak sah, dan fungsi sebenar pada setiap butang.
- [x] **MILESTONE 04 — Settings Interface:** Pengurus tetapan (`js/core/settings-manager.js`) & UI (`js/ui/settings-ui.js`) bagi kawalan audio, bisukan, kelajuan teks, kesan skrin, gegaran skrin, tahap seram, bahasa rasmi Bahasa Melayu, simpanan LocalStorage, pemulihan data rosak, dan Tetapan Asal.
- [x] **MILESTONE 05 — Responsive UI:** Pengoptimuman Desktop (`1280x800`), Mudah Alih Portrait (`375x812`) dan Landscape (`812x375`) dengan 0 *horizontal overflow*, 8/8 ujian fungsi lulus dalam Chrome, semakan Edge, dan audit Bahasa Melayu Malaysia (0 perkataan Indonesia).
- [x] **PHASE 02 ADDITIONAL REQUIREMENT — Player Freedom UI Support:** Menaik taraf paparan pilihan dialog (`dialogue-ui.js`, `gameplay.css`, `responsive.css`) supaya menyokong bilangan pilihan dinamik, teks pendek dan panjang tanpa bertindih, menyembunyikan pilihan tidak tersedia, serta sokongan penuh tetikus, papan kekunci (`ArrowUp`/`ArrowDown`/`Home`/`End`, nombor `1–9`, `Enter`/`Space`) dan skrin sentuh (`touch-action: manipulation`) tanpa logik cerita dalam UI (4/4 ujian Chrome Headless lulus).

---

## PHASE 03 — CORE STORY ENGINE

**Objective:** Membina enjin dialog, kebebasan pemain, naratif bercabang, sistem akibat dan perkembangan 7 chapter.

- [x] **MILESTONE 01 — Dialogue Engine:** `js/engine/dialogue-engine.js` & `js/ui/dialogue-ui.js` — nama watak, teks dialog, naratif tanpa watak, paparan teks berperingkat mengikut `Kelajuan Teks`, butang `Teruskan`, sokongan pelbagai baris/scene, dialog konsisten dengan pengetahuan watak, dan perlindungan anti-pertindihan.
- [x] **MILESTONE 02 — Dialogue Choices & Player Freedom:** Pilihan bercabang dengan kebebasan penuh (membantu, berhati-hati, menolak bantuan, meninggalkan watak, menipu/menyembunyikan maklumat), kesan sebenar pada hubungan/flags/cabang, penyimpanan keputusan dalam `StateManager`, dan perlindungan anti-ulangan kesan (`appliedEffects`).
- [x] **MILESTONE 03 — Story Flags, Player Decision History, Relationship & Optional Objectives:** `js/systems/story-flags.js` (15 flag teras berdokumentasi + sekatan ID bertindih), `js/systems/player-freedom.js` (`decisionHistory` terperinci, cabang dibuka/ditutup, `optionalObjectives`), & `js/systems/relationship.js` (`friend_trust`, `friend_safety`, `friend_clues`, `friend_story_flags`, had `0–100`).
- [x] **MILESTONE 04 — Conditional Dialogue, Branching Narrative & Consequence System:** `js/engine/condition-evaluator.js` (10+ jenis syarat & `closedBranches`) + `js/systems/consequence-system.js` (akibat serta-merta, akibat tertunda merentasi chapter, dan perubahan akses lokasi alternatif), disahkan menggunakan pek ujian terasing `js/data/test-dialogues.json`.
- [x] **MILESTONE 05 — Chapter Progression & Ending Preparation:** `js/engine/story-engine.js` & `js/data/chapters.json` (7 chapter dengan status `LOCKED`/`ACTIVE`/`COMPLETED`, syarat pembukaan alternatif tanpa jalan buntu, `alternativeScenes`, sekatan langkau chapter, serta 7 dimensi `getEndingPreparation()` untuk Phase 08).

---

## PHASE 04 — EXPLORATION SYSTEM

**Objective:** Membina sistem penerokaan lokasi yang menyokong prinsip Player Freedom.

- [x] **MILESTONE 01 — Location System:** `js/data/locations.json` (schemaVersion 2) dengan 6 lokasi utama + 1 lokasi rahsia lengkap (deskripsi suasana, `visualRef`, `connections`, `chapterAvailability`, `unlockRequirement`, `paranormalPool`, dan 19 objek interaktif).
- [x] **MILESTONE 02 — Location Navigation:** `js/engine/exploration-engine.js` menyokong pergerakan lokasi bersambung, sejarah kembali tanpa gelung, sekatan laluan tidak bersambung/terkunci, serta hak menolak atau mengabaikan kawasan (`refuseLocation`).
- [x] **MILESTONE 03 — Object Interaction:** `js/engine/interaction-engine.js` menyokong kesemua 8 tindakan (`inspect`, `read`, `take`, `use`, `open`, `unlock`, `investigate`, `talk`), pengesahan item sah/tidak sah, pembaca dokumen rasmi, dan pencegahan duplikasi item/bukti.
- [x] **MILESTONE 04 — Locked Areas & Exploration Conditions:** Sistem `LOCATION_ACCESS` menyokong kawasan tersedia, berkunci item, bersyarat cerita/chapter, laluan alternatif (`alternativeConditions`), lokasi rahsia tersembunyi, dan penutupan sementara melalui `ConsequenceSystem`.
- [x] **MILESTONE 05 — Exploration Progress & Testing:** Penjejakan kemajuan berasingan (**Cerita Utama**, **Penerokaan Pilihan**, **Penemuan Rahsia**) dalam `StateManager.exploration` & `js/ui/exploration-ui.js`, disahkan melalui kesemua 15 skop ujian Chrome Headless, semakan Edge, dan audit Bahasa Melayu.

---

## PHASE 05 — INVENTORY & EVIDENCE

**Objective:** Membina sistem item, penggunaan item, pengumpulan bukti dan jurnal penyiasatan selari prinsip Player Freedom.

- [x] **MILESTONE 01 — Inventory System:** `js/systems/inventory.js`, `js/data/items.json` (6 item rasmi) & `js/ui/inventory-ui.js` — tambah/buang item dibenarkan, pemilihan, pemeriksa butiran, metadata lokasi & chapter, pencegahan duplikasi item unik, dan paparan kosong.
- [x] **MILESTONE 02 — Item Usage:** Penggunaan kontekstual semua 6 item (`old_key`, `flashlight`, `notebook`, `old_photograph`, `cassette_recording`, `student_id`), pengesahan sasaran sah/tidak sah tanpa menghabiskan item bukan *consumable* atau merosakkan state.
- [x] **MILESTONE 03 — Evidence Collection:** `js/systems/evidence.js` & `js/data/clues.json` (10 bukti merentasi kesemua 5 kategori: Dokumen, Gambar, Rakaman Audio, Barang Peribadi, Bukti Paranormal) dengan pencegahan duplikasi dan rekod nota automatik hanya bagi penemuan sebenar.
- [x] **MILESTONE 04 — Investigation Journal:** `js/ui/journal-ui.js` memaparkan 6 bahagian (5 kategori bukti + Nota Penyiasatan), tab penapisan dengan bilangan langsung, mesej kosong tanpa mendedahkan bukti belum ditemui, serta akses terus dari bar bawah *portrait text-adventure*.
- [x] **MILESTONE 05 — Investigation Progression & Testing:** Penjejakan **Penyiasatan Utama**, **Pilihan**, dan **Penemuan Rahsia** bersepadu dengan `StoryEngine` & `EndingPreparation`, disahkan melalui kesemua 15 skop ujian Chrome Headless, semakan Edge, dan audit Bahasa Melayu.

---

## PHASE 06 — PLAYER & HORROR SYSTEMS

**Objective:** Membina sistem status pemain, ketakutan, peristiwa paranormal dan suasana seram dinamik selari prinsip Player Freedom.

- [x] **MILESTONE 01 — Player Status:** `js/systems/player-status.js` & jalur status UI (`Condition`, `Fear`, `Focus`, `Exploration Progress`, tindakan `Tarik Nafas` tanpa mekanik survival tidak berkaitan).
- [x] **MILESTONE 02 — Fear System:** `js/systems/fear-system.js` dengan 4 ambang boleh dikonfigurasi (`Tenang`/`Gelisah`/`Gementar`/`Cemas`), kesan naratif & suasana terkawal, pengurangan sah sahaja, dan jaminan tidak menyekat gameplay.
- [x] **MILESTONE 03 — Paranormal Events:** `js/systems/event-system.js` & `js/data/events.json` merangkumi kesemua 7 kategori peristiwa, pengesahan lokasi/chapter/flags/bukti, *cooldown* & anti-ulangan, serta pilihan Player Freedom (`Siasat Gangguan` atau `Abaikan`).
- [x] **MILESTONE 04 — Horror Atmosphere:** `js/systems/horror-atmosphere.js` mengawal kesan visual terkawal (`flicker`, `vignette_pulse`, `distortion`, `shake`, `fade_dim`) dan audio mesra *autoplay* (Web Audio prosedural bebas hak cipta + pengendalian selamat aset hilang) bersepadu penuh dengan Tetapan `Reduced`/`Normal`, `Screen Effects`, `Screen Shake`, Volume & Mute.
- [x] **MILESTONE 05 — Horror System Testing:** 5/5 kumpulan ujian menyeluruh dalam Chrome Headless lulus (19 modul teras, semakan Edge, 0 *overflow* desktop/portrait/landscape, dan audit Bahasa Melayu `BM_AUDIT_CLEAN`).

---

## PHASE 07 — MAIN STORY CONTENT

**Objective:** Memasukkan keseluruhan kandungan cerita utama bagi kesemua 7 chapter bersepadu dengan sistem Phase 01–06 serta prinsip Player Freedom.

- [x] **MILESTONE 01 — Chapter 01 & 02:** `js/data/story/chapter-01.json` (`ch01_dorm_disturbance`, `ch01_corridor_check`, `ch01_refused_night`) dan `js/data/story/chapter-02.json` (`ch02_corridor_watch`, `ch02_solo_unease`) dengan kebebasan penuh membantu/menolak/mengabaikan serta petunjuk awal koridor.
- [x] **MILESTONE 02 — Chapter 03 & 04:** `js/data/story/chapter-03.json` (`ch03_first_encounter` dengan 5 reaksi bebas & kenaikan Fear) dan `js/data/story/chapter-04.json` (`ch04_it_follows`, `ch04_isolated_night` dengan pengaktifan akibat tertunda `dc_farid_distant_ch04` / `dc_farid_hostile_ch04` serta pilihan kepercayaan & keselamatan Farid).
- [x] **MILESTONE 03 — Chapter 05:** `js/data/story/chapter-05.json` (`ch05_warden_office`) — penemuan rekod 2009 Hafizuddin bin Salleh, konfrontasi bersyarat bukti bersama Cikgu Razak, serta sokongan pemain yang terlepas bukti pilihan.
- [x] **MILESTONE 04 — Chapter 06:** `js/data/story/chapter-06.json` (`ch06_storeroom_truth`) — pendedahan sejarah sebenar & motif manusiawi Hafizuddin di Bilik Stor Lama dan Bilik Lama Terkunci dengan 4 pendirian bebas pemain.
- [x] **MILESTONE 05 — Chapter 07:** `js/data/story/chapter-07.json` (`ch07_blok_c_rooftop`, `ch07_blok_c_alone`) — kemuncak di Bumbung Asrama, nasib Farid berdasarkan kepercayaan & keselamatan, keputusan akhir penentu 7 dimensi Persediaan Ending (Phase 08), serta pengesahan penuh 2 laluan lengkap Ch01–Ch07 dalam Chrome & Edge (`0` ralat, `0` *overflow*, `BM_AUDIT_CLEAN`).

---

## PHASE 08 — ENDING & SAVE SYSTEMS

**Objective:** Melengkapkan sistem penyimpanan berpusat (LocalStorage) serta sistem 4 pengakhiran utama dan 1 pengakhiran rahsia selari prinsip Player Freedom.

- [x] **MILESTONE 01 — Save Architecture:** `js/systems/save-system.js` (`SaveSystem`) — struktur simpanan lengkap (pemain, cerita, hubungan, penerokaan, inventori, bukti, peristiwa seram, ending, tetapan, masa bermain sebenar), pengesahan JSON/versi/chapter/lokasi, `migrateSavePayload()`, pengendalian fail rosak/tidak serasi tanpa memadam data asal, dan sokongan ruang nama ujian terasing.
- [x] **MILESTONE 02 — Autosave & Manual Save:** Autosave terkawal pada checkpoint sah (`NEW_GAME_STARTED`, `CHAPTER_COMPLETED`, `MAJOR_CHOICE_RECORDED`, `EVIDENCE_DISCOVERED`, `LOCATION_UNLOCKED`, `LOCATION_ENTERED` ber-*cooldown*, `ENDING_UNLOCKED`), 3 slot simpanan manual dengan pengesahan tindih & padam melalui `js/ui/save-ui.js`, serta pengekalan tetapan merentas `Permainan Baharu`.
- [x] **MILESTONE 03 — Load & Continue:** Pengesanan automatik simpanan sah terkini untuk `Sambung Permainan`, pemulihan penuh semua sistem (StateManager, FearSystem, HorrorAtmosphere, StoryEngine, masa bermain), perlindungan perubahan belum disimpan, dan pengesahan ketekalan merentas `location.reload()` serta pembukaan semula pelayar.
- [x] **MILESTONE 04 — Main Ending System:** `js/systems/ending-system.js` & `js/data/endings.json` bagi kesemua 4 pengakhiran utama (`Together Again`, `The Forgotten`, `The Truth`, `Last Night`) berasaskan penilaian gabungan berbilang faktor, kesudahan dinamik 4 watak utama, dan paparan penuh dalam `js/ui/ending-ui.js`.
- [x] **MILESTONE 05 — Secret Ending & Save Testing:** Pengakhiran Rahsia tambahan (tanpa menggantikan 4 pengakhiran utama dan tersembunyi tanpa spoiler dalam UI), `Koleksi Pengakhiran` kekal dalam `LocalStorage`, serta pengesahan menyeluruh 5/5 kumpulan ujian Chrome Headless (kesemua 5 pengakhiran melalui playthrough penuh Ch01–Ch07, reload & restart pelayar, Edge boot, 0 *overflow*, `BM_AUDIT_CLEAN`).

---

## PHASE 09 — AUDIO & VISUAL POLISH

**Objective:** Menambah kandungan seni latar, watak, item, integrasi audio 5 kategori, animasi teks seram berdarah, jumpscare terkawal serta penggilapan mudah alih dan aksesibiliti.

- [x] **MILESTONE 01 — Background Art:** Latar pintu masuk asrama Malaysia asli `assets/images/backgrounds/main_menu.jpg` (+ `main_menu.svg` fallback) serta 7 ilustrasi latar lokasi SVG asli (`dormitory`, `corridor`, `bathroom`, `warden_office`, `old_storeroom`, `rooftop`, `locked_room`) dipautkan kepada `locations.json`, Menu Utama, Dialog dan Penerokaan.
- [x] **MILESTONE 02 — Character & Item Art:** 5 potret watak/entiti (`protagonist`, `friend`, `warden`, `unknown_student`, `entity`), visual kemunculan mengejut (`entity_jumpscare.svg`), dan 6 ikon item inventori (`old_key`, `flashlight`, `notebook`, `old_photograph`, `cassette_recording`, `student_id`) dipautkan terus kepada ID data sebenar dengan fallback selamat.
- [x] **MILESTONE 03 — Audio Integration:** Pengemaskinian penuh `js/systems/horror-atmosphere.js` bagi 5 kategori audio (muzik latar terhad, 7 profil suasana lokasi berterusan, SFX interaksi, SFX paranormal, dan SFX jumpscare + sokongan fail pilihan `assets/audio/sfx/jumpscare.mp3`) yang mematuhi *autoplay*, Master/Music/SFX/Mute dan pengendalian aset hilang.
- [x] **MILESTONE 04 — Animation & Atmosphere Polish:** Kesan teks seram mengikut huruf (`tremble`, `blood`, `blood_drip` dengan titisan darah animasi), lapisan jumpscare terkawal (`#jumpscare-overlay` auto-hilang tanpa menyekat interaksi), serta pematuhan penuh `Reduced`/`Normal`, `Screen Effects`, `Screen Shake`, dan `prefers-reduced-motion`.
- [x] **MILESTONE 05 — Mobile & Accessibility Polish:** Pengujian penuh Chrome Headless (4/4 kumpulan lulus, 21 URL aset HTTP 200, jumlah aset ~736 KB, 0 *horizontal overflow* merentas Desktop `1280x900`, Tablet `768x1024`, Portrait `375x812`, Landscape `812x375`), semakan visual tangkapan skrin, Microsoft Edge (`EDGE_BOOT_OK=True`), dan `BM_AUDIT_CLEAN`.

---

## PHASE 10 — TESTING & RELEASE

**Objective:** Memastikan BLOK C stabil, dioptimumkan, disahkan menyeluruh, dan diterbitkan secara rasmi sebagai v1.0.0.

- [x] **MILESTONE 01 — Functional Testing:** Pengujian menyeluruh semua 21 modul teras dan semua skrin UI (Menu Utama, New Game, Continue, Load Game, Save Game, Settings, Credits, Exit, Story Engine, Exploration, Inventory, Evidence, Journal, Player Status, Fear, Paranormal Events, Relationship, Save/Reload/Reopen) dalam Chrome Headless (`93/93` ujian + `4/4` ujian buka semula pelayar, `0` ralat konsol/halaman).
- [x] **MILESTONE 02 — Story & Ending Testing:** Pengesahan lengkap kesemua 7 chapter, kesemua 10 gaya tingkah laku *Player Freedom*, konsistensi struktur akhir (**4 Pengakhiran Utama + 1 Pengakhiran Rahsia Pilihan**), dan kebolehcapaian kesemua 5 pengakhiran serta ketekalan `Koleksi Pengakhiran`.
- [x] **MILESTONE 03 — Bug Fixing & Performance:** Pembaikan pepijat *jumpscare cooldown* & pembersihan overlay semasa tukar skrin/`Permainan Baharu`, perlindungan `release()` anti-ganda SFX & pelepasan memori buffer audio, pemeliharaan muzik `climax` Chapter 07 selepas kembali dari menu, pembuangan kod lama tidak digunakan dalam `menu-ui.js`, pembaikan sandaran SVG jumpscare & label versi statik `index.html`, serta pemampatan `main_menu.jpg` (`699.9 KB` → `132.1 KB`).
- [x] **MILESTONE 04 — Deployment:** Pengesahan laluan relatif peka huruf besar/kecil (`0` fail hilang, `0` ketidakpadanan huruf, `0` laluan tempatan/rahsia terdedah), penolakan ke cabang `main`, aliran kerja GitHub Actions Pages hijau, dan pengesahan langsung laman `https://contz104.github.io/blok-c/`.
- [x] **MILESTONE 05 — Final Release v1.0.0:** Penetapan konfigurasi rasmi produksi `v1.0.0` (`mode: "production"`, `debugLogging: false`, `exposeDebugInterface: false`), pengemaskinian penuh `README.md`, `docs/MASTER-GDD.md`, `docs/DEVELOPMENT-ROADMAP.md` (`50/50` milestone selesai), `docs/CHANGELOG.md`, kredit atribusi aset lengkap, dan semakan akhir Bahasa Melayu (`BM_AUDIT_CLEAN`).
