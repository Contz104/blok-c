# CHANGELOG — BLOK C

Semua perubahan penting bagi projek **BLOK C** oleh **Starless Studio (Contz)** direkodkan dalam fail ini mengikut fasa dan milestone.

---

## [1.0.4] — Story-Based Exploration & Contextual Interaction (2026-12-27)

- **Pembuangan Butang Umum `Teroka` (`index.html`, `js/ui/exploration-ui.js`, `css/gameplay.css`):** Mengeluarkan butang `Teroka` dari bar bawah gameplay (kini 3 butang kemas: `Beg`, `Jurnal`, `Kemajuan`) dan butang `Teroka Asrama` dari panel tamat chapter sambil mengekalkan serta menggunakan semula sepenuhnya `ExplorationEngine`, `LocationFoundation`, `InteractionEngine`, dan skrin `Kemajuan Penerokaan`.
- **Penerokaan Kontekstual Berasaskan Cerita (`js/data/story/chapter-01..07.json`, `js/engine/dialogue-engine.js`, `js/ui/exploration-ui.js`):** Menambah `explorationContext` pada kesemua 12 adegan merentasi 7 chapter supaya pilihan interaksi hanya muncul pada detik cerita yang sesuai (mengikut bilik, situasi, dan kehadiran watak seperti mengecualikan `dorm_farid` pada `ch01_refused_night` & `ch04_isolated_night`), termasuk lawatan bilik bersebelahan kontekstual (`Tandas Asrama` pada Chapter 02–03 dan `Bilik Lama Terkunci` pada Chapter 06) dengan butang keluar kembali ke bilik cerita utama.
- **Sekatan Lokasi Belum Dilawati (`js/engine/interaction-engine.js`):** Menambah pengesahan `visitedLocations` supaya pemain tidak boleh berinteraksi dengan objek di lokasi yang belum pernah dimasuki.
- **Sistem Kejadian Paranormal Rawak Terkawal (`js/data/random-encounters.json`, `js/systems/inspection-rng.js`, `js/core/state-manager.js`):** Menaik taraf sistem RNG kepada seni bina berasaskan data penuh dengan 15 kejadian terkawal yang menyokong `eligibleLocations`, `eligibleChapters`, `eligibleInteractions`, `eligibleObjects`, `requiredFlags`, `excludedFlags`, `minFear`, `chance`, `normalOutcomeChance` (`0.35` supaya tidak setiap interaksi mencetuskan kejadian paranormal), `repeatable`/`cooldownMs`, `consequences`, `narrativeResponse`, dan `dialogueResponse`, serta disimpan dalam `StateManager.horror.randomEncounters` merentas **Save & Load**.
- **Pengesahan v1.0.4:** `38/38` ujian Chrome Headless lulus (`0` ralat, `0px` *overflow* mudah alih & desktop, pengesahan penuh Save/Load & 7 chapter, `BM_AUDIT_CLEAN`), beserta penambahbaikan *cache-busting* `?v=1.0.4` dan pengemaskinian `README.md`, `docs/MASTER-GDD.md`, serta `docs/CHANGELOG.md`.

---

## [1.0.3] — Audit Langsung, Anti-Cache GitHub Pages & Kemasan UI (2026-12-27)

- **Perlindungan Cache-Busting (`?v=1.0.3`):** Menambah parameter versi pada pautan CSS dan import modul JS utama (`index.html`, `js/main.js`) supaya pelayar tidak memuatkan JS lama daripada cache 10 minit GitHub Pages (menyelesaikan punca Skrin Selamat Datang terkelip lalu melompat ke Menu Utama selepas penerbitan baharu).
- **Kemasan Susun Atur Menu Utama & Kredit:** Merapatkan jarak menegak Menu Utama supaya kesemua 7 butang muat kemas di skrin komputer riba tanpa perlu skrol, menyusun baris panjang `Kredit Visual & Audio` secara menegak (`.dossier-list--stacked`), mengemas kini nota bahasa dalam `Tetapan`, dan membetulkan `aria-label` butang `Kembali` pada skrin `Tetapan`.

---

## [1.0.2] — Skrin Selamat Datang & Aliran Keluar (2026-12-27)

- **Skrin Selamat Datang (`welcome-screen`):** Menambah skrin pintu masuk khusus sebelum Menu Utama dengan ucapan selamat datang ke **BLOK C** serta butang utama **`Masuk ke BLOK C`** yang membuka audio pelayar secara semula jadi (bunyi engsel pintu & muzik latar Menu Utama) dan membawa pemain ke Menu Utama.
- **Aliran Butang `Keluar`:** Menekan butang `Keluar` pada Menu Utama kini mengembalikan pemain secara lancar ke Skrin Selamat Datang (sambil menghentikan muzik menu) dan bukannya kembali ke Menu Utama semula.

---

## [1.0.1] — In-Story Room Inspection & Fun Paranormal RNG (2026-12-27)

- **Periksa & Siasat Terus Dalam Cerita (`#story-room-panel`):** Pilihan *Periksa / Siasat / Baca / Ambil / Buka* bagi bilik yang sedang dimasuki protagonis kini muncul terus di dalam aliran cerita (`#dialogue-stage`) tanpa menghentikan dialog semasa. Menekan butang `Teroka` di bar bawah semasa cerita aktif kini membuka laci bilik terus di dalam cerita, manakala mod penerokaan bebas penuh tetap tersedia antara babak.
- **Sistem Kejadian Rawak / RNG (`js/systems/inspection-rng.js`):** Setiap tindakan `Periksa`, `Siasat`, atau `Buka` kini melancarkan kejadian rawak asrama Malaysia merentasi 6 kategori (18 kejadian unik dengan anti-ulangan): *Salah Sangka / Kelakar Asrama* (lipas terbang, cicak jatuh dari siling, mi segera lama, minyak angin cap kapak, plastik ditiup angin), *Tenang*, *Gangguan Halus*, *Paranormal* (bisikan nama & tawa seram Melayu), *Pemerhatian Rawak*, dan *Kejutan Seram!* jarang berlaku (mematuhi sepenuhnya *Tahap Seram: Dikurangkan* dan tidak pernah menyekat item/bukti sebenar cerita).

---

## [1.0.0] — Final Release (2026-12-27)

Keluaran rasmi pertama **BLOK C** oleh **Starless Studio (Contz)** — menandakan penyiapan penuh kesemua **10 Fasa / 50 Milestone** bagi permainan seram supernatural Malaysia untuk pelayar web desktop dan mudah alih.

### Ringkasan Sistem Utama Terbina (v1.0.0)
- **Asas Modular & UI Responsif:** 21 modul teras ES Modules di bawah `GameEngine` dengan reka bentuk *portrait text-adventure* gelap yang dioptimumkan untuk desktop, tablet, dan mudah alih (portrait & landscape, `0px` *horizontal overflow*).
- **Kandungan Cerita Penuh (7 Chapter):** `CHAPTER 01 — THE DISTURBANCE` hingga `CHAPTER 07 — BLOK C` dalam Bahasa Melayu Malaysia semula jadi dengan 12 adegan termasuk 4 adegan laluan alternatif (`ch01_refused_night`, `ch02_solo_unease`, `ch04_isolated_night`, `ch07_blok_c_alone`).
- **Kebebasan Pemain (*Player Freedom*):** Pilihan bebas membantu, menolak, mengabaikan gangguan, menipu, menyembunyikan bukti, meninggalkan watak, atau melangkau objektif pilihan — lengkap dengan sejarah keputusan, akibat tertunda, dan tanpa *Game Over* rawak.
- **Penerokaan, Inventori & Jurnal Bukti:** 7 lokasi asrama Malaysia (termasuk 1 lokasi tersembunyi), 19 objek interaktif dengan 8 jenis tindakan, 6 item kontekstual, 10 bukti merentasi 5 kategori, dan Jurnal Penyiasatan tanpa spoiler.
- **Sistem Status, Ketakutan & Seram:** Status Pemain (`Keadaan`, `Ketakutan`, `Fokus`, `Tarik Nafas`), 4 tahap ketakutan, 7 kategori peristiwa paranormal, kesan teks seram berdarah, jumpscare terkawal, serta tetapan *Tahap Seram: Dikurangkan / Biasa* dan sokongan `prefers-reduced-motion`.
- **Sistem Simpanan & Pengakhiran:** Autosave pada titik semak stabil, 3 slot simpanan manual dengan pengesahan tindih & padam, perlindungan fail rosak/tidak serasi, serta **4 Pengakhiran Utama** (`Together Again`, `The Forgotten`, `The Truth`, `Last Night`) + **1 Pengakhiran Rahsia Pilihan** (`Surat Yang Tiba`) bersama *Koleksi Pengakhiran* kekal dalam `LocalStorage`.
- **Aset Visual & Audio Lengkap:** 20 imej foto-realistik (bersama sandaran SVG), 3 trek muzik latar asli `.wav`, 5 fail suasana lokasi `.mp3`, dan 12 fail SFX seram/interaksi `.mp3` dengan atribusi penuh.

### Pembaikan Pepijat & Pengoptimuman Prestasi (Phase 10)
- **Pembersihan Jumpscare & Cooldown (`js/systems/horror-atmosphere.js`, `js/ui/horror-ui.js`):** Menetapkan semula `_lastJumpscareAt` semasa `Permainan Baharu` dan `Muatkan Simpanan` serta menyembunyikan `#jumpscare-overlay` secara automatik apabila menukar skrin keluar dari `gameplay` supaya lapisan jumpscare tidak pernah tertinggal.
- **Pengurusan Memori & Anti-Ganda Audio (`js/systems/horror-atmosphere.js`):** Menambah pengawal `released` pada `playAudioCue()` bagi mengelakkan pengurangan ganda pembilang SFX dan sintesis *fallback* berganda, melepaskan sumber media (`removeAttribute("src")` + `load()`) apabila menukar muzik/suasana, menggunakan `preload="metadata"` bagi audio berterusan, serta memelihara muzik `climax` Chapter 07 apabila pemain kembali ke gameplay dari Tetapan/Inventori/Simpanan.
- **Pembersihan Kod Tidak Digunakan (`js/ui/menu-ui.js`):** Membuang kaedah legasi Phase 02 yang tidak lagi digunakan (`formatSaveTimestamp`, `_bindLoadScreenActions`, `renderLoadGameList`, rujukan `_locations`) selepas `SaveUI` mengambil alih skrin Muatkan Permainan.
- **Pengoptimuman Imej Menu Utama (`assets/images/backgrounds/main_menu.jpg`):** Mengoptimumkan saiz latar Menu Utama daripada `699.9 KB` (`1344×756`) kepada `132.1 KB` (`1280×720`, kualiti 82 — penjimatan **81%** untuk muatan awal yang jauh lebih pantas di GitHub Pages dan mudah alih).
- **Penyelarasan Identiti & Sandaran (`index.html`, `js/core/config.js`):** Menetapkan versi rasmi produksi `1.0.0` (`mode: "production"`, `currentPhase: 10`, `debugLogging: false`, `exposeDebugInterface: false`), menaik taraf teks statik versi dalam `index.html`, menambah sandaran `.svg` pada `#jumpscare-image`, dan melengkapkan atribusi visual, audio, serta fon pada skrin Kredit.

### Pengesahan & Penerbitan (Phase 10)
- Lulus **93/93** ujian fungsi, cerita 7 chapter, kebebasan pemain, kesemua 5 pengakhiran, simpanan/muat semula dalam Google Chrome Headless serta **4/4** ujian pengekalan data selepas tutup & buka semula pelayar (`0` ralat konsol/halaman).
- Lulus **24/24** semakan responsif 4 saiz skrin (`1280×900`, `768×1024`, `375×812`, `812×375` — `0px` *horizontal overflow*), **20/20** penyahkodan imej foto-realistik, ujian Microsoft Edge Headless, audit laluan relatif (`0` fail hilang, `0` ketidakpadanan huruf besar/kecil), audit Bahasa Melayu Malaysia (`BM_AUDIT_CLEAN`), serta pengesahan laman langsung GitHub Pages.

---

## [0.9.0-development] — Phase 09: Audio & Visual Polish (2026-12-27)

### Milestone 01 & 02 — Background Art, Character Portraits & Item Icons
- Mengintegrasikan **20/20 aset visual foto-realistik lengkap** yang dioptimumkan web bersama *fallback* vektor SVG:
  - Menu Utama: `assets/images/backgrounds/main_menu.jpg`
  - 7 Lokasi Asrama Malaysia: `dormitory.jpg`, `corridor.jpg`, `bathroom.jpg`, `warden_office.jpg`, `old_storeroom.jpg`, `rooftop.jpg`, `locked_room.jpg`
  - 5 Potret Watak & 1 Visual Jumpscare: `protagonist.jpg`, `friend.jpg`, `warden.jpg`, `unknown_student.jpg`, `entity.jpg`, `entity_jumpscare.jpg`
  - 6 Item Inventori (termasuk pratonton besar pada panel butiran item): `old_key.jpg`, `flashlight.jpg`, `notebook.jpg`, `old_photograph.jpg`, `cassette_recording.jpg`, `student_id.jpg`

### Milestone 03 & 04 — Audio 5 Kategori, Kesan Teks Berdarah & Jumpscare Terkawal
- Menaik taraf `js/systems/horror-atmosphere.js` dengan **20 fail audio sebenar** (3 trek muzik latar asli `.wav`, 5 fail suasana lokasi `.mp3`, 12 fail SFX seram, interaksi item termasuk `flashlight_click.mp3` & `cassette_play.mp3`, dan jumpscare `.mp3` termasuk suara Melayu seram oleh `sweety's thoughts..` dan violin stinger oleh `Proxima NT`) serta menambah seksyen rasmi **Kredit Audio & Kesan Bunyi** pada skrin Kredit dan `README.md`.
- Menambah sistem kesan teks seram mengikut huruf (`tremble`, `blood`, `blood_drip` dengan titisan darah animasi) dalam `DialogueEngine`, `DialogueUI`, dan `css/gameplay.css` bagi momen tegang/entiti terpilih dalam Chapter 01, 03, 04, 06, dan 07.
- Menambah lapisan kemunculan mengejut terkawal (`#jumpscare-overlay` dalam `index.html` & `HorrorUI`) yang tercetus pada tindakan berisiko tertentu serta mematuhi sepenuhnya `Tahap Seram: Dikurangkan`, `Kesan Skrin: Mati`, dan `prefers-reduced-motion`.

### Milestone 05 — Mobile, Accessibility & Verification
- Mengemas kini versi kepada `0.9.0-development` (Phase 09) dan menjalankan 4/4 kumpulan ujian Chrome Headless (`passed: true`, 0 ralat, 21 aset HTTP 200, jumlah aset ~736 KB, `0` *horizontal overflow* merentas Desktop `1280x900`, Tablet `768x1024`, Portrait `375x812`, Landscape `812x375`), semakan visual tangkapan skrin, Microsoft Edge (`EDGE_BOOT_OK=True`), serta audit Bahasa Melayu (`BM_AUDIT_CLEAN`).

---

## [0.8.0-development] — Phase 08: Ending & Save Systems (2026-12-27)

### Milestone 01–03 — Save Architecture, Autosave, Manual Save, Load & Continue
- Membina `js/systems/save-system.js` (`SaveSystem`) berasaskan `LocalStorage` dengan sokongan penuh pengesahan data (`parseAndValidateRaw`), versi simpanan (`saveVersion: 1`), migrasi selamat (`migrateSavePayload`), pengendalian fail rosak/tidak serasi tanpa memadam data pemain, dan penjejakan masa bermain sebenar (`playtimeSeconds`).
- Melaksanakan **Autosave** terkawal pada checkpoint stabil (permulaan sesi, tamat chapter, pilihan penting, bukti ditemui, lokasi dibuka, peralihan lokasi ber-*cooldown*, dan pembukaan ending) serta **3 Slot Simpanan Manual** dengan pengesahan tindih, pengesahan muatkan jika ada perubahan belum disimpan, dan pengesahan padam.
- Membina `js/ui/save-ui.js` (skrin `Simpan & Urus Permainan` dari HUD gameplay serta skrin `Muatkan Permainan`), menaik taraf `MenuUI` untuk `Sambung Permainan` melalui `SaveSystem.continueLatest()`, dan memastikan `Permainan Baharu` tidak memadam slot simpanan atau tetapan kekal.

### Milestone 04–05 — Main Endings, Secret Ending, Ending Collection & Testing
- Membina `js/systems/ending-system.js` (`EndingSystem`), `js/data/endings.json`, dan `js/ui/ending-ui.js` bagi kesemua **4 Pengakhiran Utama** (`Together Again`, `The Forgotten`, `The Truth`, `Last Night`) dan **1 Pengakhiran Rahsia** pilihan dengan penilaian berbilang faktor serta kesudahan dinamik watak utama (Protagonis, Farid, Cikgu Razak, Hafizuddin).
- Menambah skrin `Paparan Pengakhiran` (`ending-screen`) dan `Koleksi Pengakhiran` (`endings-gallery`) yang merekodkan pengakhiran dibuka ke dalam `LocalStorage` (`blok_c_endings`) tanpa mendedahkan spoiler bagi pengakhiran terkunci.
- Mendaftarkan `endingSystem` dan `saveSystem` dalam `GameEngine` (21 modul teras; versi `0.8.0-development`).
- **Pengesahan:** 5/5 kumpulan ujian Chrome Headless lulus (`passed: true`, 0 ralat), merangkumi ujian fail rosak/tidak serasi, muat semula halaman (`location.reload()`), pembukaan semula pelayar (profil Chrome berasingan), kesemua 5 pengakhiran melalui playthrough penuh 7 chapter, semakan Microsoft Edge (`EDGE_BOOT_OK=True`), 0 *horizontal overflow* desktop & mudah alih, tangkapan skrin UI, dan audit Bahasa Melayu (`BM_AUDIT_CLEAN`).

---

## [0.7.0-development] — Phase 07: Main Story Content (2026-12-26)

### Milestone 01–05 — Kandungan Cerita Utama 7 Chapter Penuh & Integrasi Sistem
- Membina tujuh fail cerita modular dalam Bahasa Melayu Malaysia semula jadi: `js/data/story/chapter-01.json` hingga `js/data/story/chapter-07.json` (jumlah 12 scene rasmi termasuk laluan alternatif `ch01_refused_night`, `ch02_solo_unease`, `ch04_isolated_night`, dan `ch07_blok_c_alone`), dimuatkan secara selari melalui manifest `js/data/dialogues.json` dan `DialogueEngine._loadMainDialogues()`.
- Menaik taraf `js/data/chapters.json` (schemaVersion 4) supaya kesemua 7 chapter berstatus `playable` dengan `startingSceneId`, `alternativeScenes`, dan syarat pembukaan bebas jalan buntu bagi semua gaya permainan (heroik, berhati-hati, skeptikal, merahsiakan bukti, atau mementingkan diri sendiri).
- Melengkapkan pautan `ConsequenceSystem.bindStoryServices()` kepada `FearSystem`, `PlayerStatusSystem`, `EvidenceSystem`, `InventorySystem`, dan `HorrorAtmosphereSystem` supaya dialog & pilihan cerita utama mengemas kini ketakutan, fokus, bukti, nota jurnal, serta kesan seram secara langsung.
- Memperluas `js/systems/story-flags.js` kepada 28 Story Flags berdokumentasi (termasuk flag konfrontasi Warden, perkongsian kebenaran dengan Farid, dan keputusan akhir Chapter 07 untuk Persediaan Ending Phase 08).
- Menambah butang peralihan chapter lancar pada panel tamat chapter (`#btn-complete-next-chapter` + ringkasan Persediaan Ending selepas Chapter 07), butang teruskan cerita dalam mod penerokaan (`#btn-explore-continue-story`), dan butang `Mainkan CHAPTER XX` pada skrin Status 7 Chapter.
- **Pembaikan Isu Dikesan Semasa Pengujian:**
  - Menambah `flex-shrink: 0` pada `.choice-btn` dalam `css/gameplay.css` supaya senarai 5 pilihan pada kemuncak Chapter 07 tidak mengecil atau memotong teks petunjuk.
  - Menambah kelegaan terkawal tahap Fear semasa peralihan chapter dalam `js/systems/fear-system.js` (memetakan payload tepat `{ previousChapter, currentChapter }` daripada `EVENTS.CHAPTER_CHANGED`) supaya ketakutan kekal seimbang sepanjang 7 chapter.
- **Pengesahan:** 4/4 kumpulan ujian automatik Chrome Headless lulus (`passed: true`, 0 ralat konsol/halaman) merangkumi 2 laluan lengkap Ch01–Ch07 (Laluan Sekutu + Penerokaan & Laluan Bukan Hero/Abaikan Bukti dengan akibat tertunda `dc_farid_hostile_ch04`), semakan Microsoft Edge (`EDGE_BOOT_OK=True`), 0 *horizontal overflow* (Desktop `1280x900`, Portrait `375x812`, Landscape `812x375`), semakan visual tangkapan skrin, dan audit Bahasa Melayu (`BM_AUDIT_CLEAN`).

---

## [0.6.0-development] — Phase 06: Player & Horror Systems (2026-12-26)

### Milestone 04 & 05 — Horror Atmosphere, UI & Verification
- Membina `js/systems/horror-atmosphere.js` dan `js/ui/horror-ui.js` bersama jalur Status Pemain (`Keadaan`, `Ketakutan`, `Fokus`, `Tarik Nafas`), kad peristiwa paranormal (`Siasat Gangguan` / `Abaikan`), dan kesan visual terkawal (`fx-flicker`, `fx-vignette-pulse`, `fx-distortion`, `fx-shake`, `fx-fade-dim`) bersepadu dengan Tetapan `Reduced`/`Normal`, `Screen Effects`, `Screen Shake`, Volume & Mute.
- Menyediakan sistem audio suasana & SFX mesra dasar *autoplay* pelayar (hanya aktif selepas interaksi pengguna) dengan sintesis prosedural Web Audio API bebas hak cipta serta pengendalian selamat jika fail aset audio hilang.
- Menjalankan 5/5 kumpulan ujian Phase 06 dalam Chrome Headless (19 modul teras), semakan Microsoft Edge, tangkapan skrin desktop & mudah alih (`0` *horizontal overflow*), dan audit Bahasa Melayu (`BM_AUDIT_CLEAN`).

### Milestone 01, 02 & 03 — Player Status, Fear & Paranormal Events
- Membina `js/systems/player-status.js`, `js/systems/fear-system.js` (4 tahap: `Tenang`, `Gelisah`, `Gementar`, `Cemas`), dan `js/systems/event-system.js` bersama `js/data/events.json` (7 peristiwa merangkumi kesemua 7 kategori rasmi).
- Memperluas `ConditionEvaluator` (`fear`, `condition`, `focus`, `completedEvents`, `ignoredEvents`), `StateManager.horror`, `config.js` (`0.6.0-development`), dan mendaftarkan 19 modul teras dalam `GameEngine`.

---

## [0.5.0-development] — Phase 05: Inventory & Evidence (2026-12-26)

### Milestone 04 & 05 — Investigation Journal, Progression & Verification
- Membina `js/ui/inventory-ui.js` (`Beg & Barang`) dan `js/ui/journal-ui.js` (`Jurnal Penyiasatan`) dengan 6 bahagian (Dokumen, Gambar, Rakaman Audio, Barang Peribadi, Bukti Paranormal, Nota Penyiasatan), bar akses bawah 4 butang (`Teroka`, `Beg`, `Jurnal`, `Kemajuan`), dan ringkasan kemajuan **Utama / Pilihan / Rahsia**.
- Menjalankan kesemua 15 skop ujian Phase 05 dalam Chrome Headless (6/6 kumpulan ujian lulus, 15 modul teras, 0 ralat konsol), semakan Edge, tangkapan skrin desktop & mudah alih (`0` *horizontal overflow*), dan audit Bahasa Melayu (`BM_AUDIT_CLEAN`).

### Milestone 01, 02 & 03 — Inventory System, Item Usage & Evidence Collection
- Membina `js/systems/inventory.js` & `js/data/items.json` (6 item rasmi: `old_key`, `flashlight`, `notebook`, `old_photograph`, `cassette_recording`, `student_id`) dengan pencegahan duplikasi item unik, kawalan buang item dibenarkan, dan penggunaan kontekstual tanpa menghabiskan item bukan *consumable*.
- Membina `js/systems/evidence.js` & `js/data/clues.json` (10 bukti merentasi 5 kategori rasmi) dengan pencegahan duplikasi, nota penyiasatan berasaskan penemuan sebenar sahaja, dan sokongan `markOptionalMissed()` selaras prinsip Player Freedom.
- Mengintegrasikan `InventorySystem` & `EvidenceSystem` ke dalam `InteractionEngine`, `PlayerFreedomSystem` (persediaan Ending), dan `GameEngine` (15 modul teras; versi `0.5.0-development`).

---

## [0.4.0-development] — Phase 04: Exploration System (2026-12-26)

### Milestone 05 — Exploration Progress, UI & Verification
- Membina `js/ui/exploration-ui.js` dengan mod penerokaan dalam skrin `gameplay`, pembaca dokumen rasmi, kad objek & laluan, bar akses bawah (`Teroka`, `Kemajuan`, `7 Chapter`), serta skrin `Kemajuan Penerokaan` yang memisahkan **Cerita Utama**, **Penerokaan Pilihan** dan **Penemuan Rahsia**.
- Menjalankan kesemua 15 skop ujian Phase 04 dalam Chrome Headless (7/7 kumpulan ujian lulus, 13 modul teras, 0 ralat konsol), semakan Microsoft Edge, tangkapan skrin desktop & mudah alih (`0` *horizontal overflow*), dan audit Bahasa Melayu Malaysia (`BM_AUDIT_CLEAN`).

### Milestone 03 & 04 — Object Interaction & Locked Area Conditions
- Membina `js/engine/interaction-engine.js` yang menyokong 8 tindakan (`inspect`, `read`, `take`, `use`, `open`, `unlock`, `investigate`, `talk`), pengesahan item sah/tidak sah, state objek, pencegahan duplikasi item/bukti melalui `StateManager.addInventoryItem()` dan `addEvidence()`, serta kesan melalui `ConsequenceSystem`.
- Melengkapkan penilaian `LOCATION_ACCESS` (`AVAILABLE`, `UNLOCKABLE_WITH_ITEM`, `LOCKED`, `TEMPORARILY_INACCESSIBLE`) dalam `js/engine/exploration-engine.js` bagi sokongan kunci, syarat chapter/flag, laluan alternatif, lokasi rahsia tersembunyi, dan penutupan sementara.

### Milestone 01 & 02 — Location System & Location Navigation
- Menaik taraf `js/data/locations.json` (schemaVersion 2) dengan 6 lokasi utama + 1 lokasi rahsia dan 19 objek persekitaran bernilai gameplay (termasuk dokumen rasmi asrama Malaysia, item, bukti, dan petunjuk rahsia).
- Membina `js/engine/exploration-engine.js` bagi navigasi lokasi bersambung, sejarah kembali tanpa gelung, sekatan laluan tidak sah, dan hak pemain menolak/mengabaikan kawasan (`refuseLocation`) selaras prinsip Player Freedom.
- Menaik taraf versi konfigurasi kepada `0.4.0-development` dalam `js/core/config.js` dan mendaftarkan 13 modul teras dalam `js/engine/game-engine.js`.

---

## [0.3.0-development] — Phase 03: Core Story Engine (2026-12-26)

### Phase 03 Expansion — Consequence System, Decision History, Closed Branches & Ending Preparation
- Membina `js/systems/consequence-system.js` (`ConsequenceSystem`) yang menyokong akibat serta-merta, **akibat tertunda (*delayed consequences*)** merentasi chapter atau lokasi (`pendingConsequences` -> `triggeredConsequences`), dan perubahan akses lokasi alternatif (`locationAccessOverrides`).
- Melengkapkan `js/systems/player-freedom.js` dengan `decisionHistory` terperinci (`flagImpacts`, `relationshipImpacts`, `branchesOpened`, `branchesClosed`, `choiceLabel`), penutupan cabang (`closeBranch`/`closedBranches`), dan `getEndingPreparationSnapshot()` (7 dimensi persediaan Ending untuk Phase 08).
- Menambah Story Flags `abandonedFriend`, `liedToFriend`, `withheldEvidence`, dan `avoidedInvestigation` (jumlah 15 flag teras berdokumentasi dalam `js/systems/story-flags.js`).
- Mengemas kini `js/data/chapters.json` (schemaVersion 3) dengan syarat pembukaan alternatif (`anyOf`) pada semua 7 chapter dan `alternativeScenes`, serta menambah pilihan meninggalkan watak (`c2_leave_farid`) dan akibat tertunda Chapter 04 dalam `js/data/dialogues.json`.
- Memperluas pek ujian terasing `js/data/test-dialogues.json` dan mengesahkan 5/5 ujian integrasi penuh dalam Chrome Headless & Edge (11 modul, 0 ralat konsol, 0 perkataan Indonesia).

### Phase 02 Additional Requirement — Player Freedom UI Support
- Menaik taraf `js/ui/dialogue-ui.js`, `index.html`, `css/gameplay.css`, dan `css/responsive.css` bagi menyokong bilangan pilihan dialog yang berbeza, teks pendek dan panjang tanpa pertindihan (`overflow-wrap: break-word`, `flex: 1`, `min-width: 0`), serta skrol terkawal pada senarai pilihan panjang.
- Menambah navigasi papan kekunci penuh bagi pilihan dialog (`ArrowUp`, `ArrowDown`, `Home`, `End`, kekunci nombor `1–9` beserta lencana nombor pada desktop) dan penambahbaikan skrin sentuh (`touch-action: manipulation`, ketinggian sentuhan minimum `54px`).
- Mengekalkan pemisahan tanggungjawab penuh (tiada keputusan cerita dalam UI; pilihan tidak tersedia disembunyikan sebelum dipaparkan) tanpa mengubah Menu Utama sedia ada.
- Disahkan melalui 4/4 ujian Chrome Headless (2 vs 5 pilihan, teks pendek/panjang, desktop/portrait/landscape, papan kekunci/tetikus/sentuh, 0 ralat konsol, 0 istilah Indonesia).

### Phase 01 Additional Requirement — Player Freedom Foundation
- Menambah domain `playerFreedom` ke dalam `js/core/state-manager.js` (beserta sokongan `hydrateFromSave`) bagi menyimpan `majorChoices`, `actions`, `personalityTraits`, `activeRoute`, `routeHistory`, `unlockedBranches`, `optionalObjectives`, dan `endingTrack`.
- Membina `js/systems/player-freedom.js` (`PlayerFreedomSystem`) dan mendaftarkannya sebagai modul `freedom` dalam `js/engine/game-engine.js`.
- Memperluas `js/engine/condition-evaluator.js` dan `js/engine/dialogue-engine.js` supaya syarat dan kesan `route`, `branches`, `actions`, `traits`, `optionalObjectives`, serta pemberat `endingWeight` boleh digunakan terus merentas Dialogue Engine, Chapter Progression dan Ending System.
- Menambah sokongan laluan bukan hero (flag `refusedFriend`, pilihan menolak permintaan Farid menuju scene alternatif `ch01_refused_night`, *optional objective* `opt_check_corridor_ch01`, serta syarat pembukaan `anyOf` pada Chapter 02 dan Chapter 03 dalam `chapters.json`).
- Disahkan melalui 4/4 ujian automatik Chrome Headless (0 ralat konsol, 0 perkataan Indonesia, tiada regresi pada Phase 01–03).

### Milestone 05 — Chapter Progression & Integration Testing
- Membina `js/engine/story-engine.js` bagi mengurus 7 chapter rasmi (`LOCKED`, `ACTIVE`, `COMPLETED`), syarat pembukaan berurutan, sekatan melangkau chapter, sokongan pelbagai scene, dan kesediaan serialisasi `storyProgress` untuk Save System Phase 08.
- Melengkapkan `js/data/chapters.json` (schemaVersion 2) dengan `startingSceneId`, `sceneIds`, `requiredFlags`, dan `unlockConditions` bagi kesemua 7 chapter.
- Menjalankan 8 ujian integrasi hujung ke hujung dalam Chrome Headless (8/8 lulus), semakan konsol Chrome & Edge (0 ralat), tangkapan skrin desktop & mudah alih (`0` *horizontal overflow*), dan audit Bahasa Melayu Malaysia.

### Milestone 04 — Conditional Dialogue
- Membina `js/engine/condition-evaluator.js` yang menilai syarat Story Flags, chapter semasa, status chapter, inventori, bukti (termasuk `missingEvidence` sebagai dialog alternatif), `friendTrust`, `friendSafety`, keputusan terdahulu, petunjuk kawan, lokasi, serta gabungan logik `allOf`/`anyOf`/`not`.
- Menyediakan pek ujian terasing `js/data/test-dialogues.json` supaya data ujian tidak bercampur dengan cerita sebenar.

### Milestone 03 — Story Flags & Friend Relationship System
- Membina `js/systems/story-flags.js` dengan 10 definisi flag teras berdokumentasi dan perlindungan ID bertindih.
- Membina `js/systems/relationship.js` bagi mengurus `friend_trust`, `friend_safety` (had 0–100), `friend_clues`, `friend_story_flags`, dan tahap status hubungan.

### Milestone 01 & 02 — Dialogue Engine, Dialogue Choices & Portrait Gameplay UI
- Membina `js/engine/dialogue-engine.js`, `js/ui/dialogue-ui.js`, dan `css/gameplay.css` gaya *portrait text-adventure* gelap asrama Malaysia (HUD atas, jalur kemajuan, teks berperingkat mengikut `Kelajuan Teks`, naratif tanpa watak, pilihan bercabang dengan perlindungan anti-ulangan kesan).
- Menyediakan `js/data/characters.json` dan babak permulaan rasmi Chapter 01 dalam `js/data/dialogues.json` dengan Bahasa Melayu Malaysia semula jadi.
- Menaik taraf versi konfigurasi kepada `0.3.0-development` dalam `js/core/config.js` dan mendaftarkan 9 modul teras dalam `js/engine/game-engine.js`.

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
