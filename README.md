# BLOK C

> *"Some doors should remain closed."*

**BLOK C** ialah permainan seram supernatural Malaysia berasaskan penerokaan dan penceritaan (*story-driven horror exploration*) yang berlatarkan sebuah asrama sekolah lama di Malaysia.

- **Developer:** Starless Studio
- **Creator:** Contz
- **Versi Semasa:** `0.9.0-development`
- **Genre:** Malaysian Supernatural Horror / Horror Exploration
- **Platform:** Pelayar Web (Desktop & Mudah Alih — gaya susun atur *portrait text-adventure*)
- **Teknologi:** HTML5, CSS3, Vanilla JavaScript (ES Modules), JSON, LocalStorage
- **Hosting:** GitHub Pages — [https://contz104.github.io/blok-c/](https://contz104.github.io/blok-c/)
- **Bahasa Utama:** Bahasa Melayu Malaysia (merujuk standard DBP / PRPM)
- **GitHub:** [https://github.com/Contz104/blok-c](https://github.com/Contz104/blok-c)
- **Status Semasa:** Phase 09 — Audio & Visual Polish (**Selesai: Milestone 01–05 — Seni Latar, Watak, Item, Audio & Kesan Seram**)

---

## Ringkasan Cerita

Seorang pelajar yang tinggal di asrama lama **BLOK C** cuba membantu sahabat baiknya yang mula mengalami gangguan pelik — suara yang memanggil nama, kelibat di hujung koridor, dan barang di dalam bilik yang berubah kedudukan sendiri. Selepas bersetuju untuk menyiasat kejadian itu, gangguan yang sama mula mengekori dirinya pula.

Terokai kawasan asrama, kumpulkan petunjuk serta barang kesan, bongkar sejarah silam seorang bekas pelajar, dan buat keputusan yang menentukan nasib diri sendiri serta sahabat baik kau.

---

## Struktur Projek Semasa (Phase 09)

```text
blok-c/
├── index.html
├── README.md
├── .gitignore
├── assets/
│   ├── images/
│   │   ├── backgrounds/ (main_menu.jpg, main_menu.svg)
│   │   ├── locations/ (7 latar lokasi asrama Malaysia)
│   │   ├── characters/ (5 potret watak/entiti & visual jumpscare)
│   │   └── items/ (6 ikon item inventori)
│   ├── audio/
│   │   ├── music/ (main_menu.wav, climax_rooftop.wav, ending_melancholy.wav)
│   │   ├── ambient/ (5 fail suasana lokasi .mp3)
│   │   └── sfx/ (12 fail SFX seram, interaksi item & jumpscare .mp3)
│   └── fonts/
├── css/
│   ├── main.css
│   ├── menu.css
│   ├── gameplay.css
│   └── responsive.css
├── js/
│   ├── main.js
│   ├── core/
│   │   ├── config.js
│   │   ├── event-bus.js
│   │   ├── error-handler.js
│   │   ├── module-registry.js
│   │   ├── state-manager.js
│   │   ├── settings-manager.js
│   │   └── save-inspector.js
│   ├── engine/
│   │   ├── game-engine.js
│   │   ├── location-foundation.js
│   │   ├── story-foundation.js
│   │   ├── condition-evaluator.js
│   │   ├── dialogue-engine.js
│   │   ├── story-engine.js
│   │   ├── exploration-engine.js
│   │   └── interaction-engine.js
│   ├── systems/
│   │   ├── story-flags.js
│   │   ├── relationship.js
│   │   ├── player-freedom.js
│   │   ├── consequence-system.js
│   │   ├── inventory.js
│   │   ├── evidence.js
│   │   ├── player-status.js
│   │   ├── fear-system.js
│   │   ├── horror-atmosphere.js
│   │   ├── event-system.js
│   │   ├── save-system.js
│   │   └── ending-system.js
│   ├── ui/
│   │   ├── navigation-controller.js
│   │   ├── menu-ui.js
│   │   ├── settings-ui.js
│   │   ├── dialogue-ui.js
│   │   ├── exploration-ui.js
│   │   ├── inventory-ui.js
│   │   ├── journal-ui.js
│   │   ├── horror-ui.js
│   │   ├── save-ui.js
│   │   └── ending-ui.js
│   └── data/
│       ├── chapters.json
│       ├── characters.json
│       ├── clues.json
│       ├── dialogues.json
│       ├── endings.json
│       ├── events.json
│       ├── items.json
│       ├── locations.json
│       ├── test-dialogues.json
│       └── story/
│           ├── chapter-01.json
│           ├── chapter-02.json
│           ├── chapter-03.json
│           ├── chapter-04.json
│           ├── chapter-05.json
│           ├── chapter-06.json
│           └── chapter-07.json
└── docs/
    ├── MASTER-GDD.md
    ├── DEVELOPMENT-ROADMAP.md
    └── CHANGELOG.md
```

---

## Cara Menjalankan Secara Tempatan

Projek ini menggunakan ES Modules (`type="module"`) dan `fetch()` bagi fail data JSON, jadi jalankan melalui pelayan HTTP tempatan atau terus melalui GitHub Pages:

```powershell
# Contoh menggunakan Python (jika dipasang)
python -m http.server 8000
```

Kemudian buka `http://localhost:8000` di pelayar web anda.

---

## Dokumentasi Pembangunan

- [Master Game Design Document (GDD) & Standard Bahasa Melayu](docs/MASTER-GDD.md)
- [Development Roadmap (10 Phases / 50 Milestones)](docs/DEVELOPMENT-ROADMAP.md)
- [Changelog](docs/CHANGELOG.md)

---

## Kredit

- **Studio:** Starless Studio
- **Pencipta:** Contz
- **Muzik Latar Asli:** Starless Studio (`main_menu.wav`, `climax_rooftop.wav`, `ending_melancholy.wav`)
- **Audio Suara & Tawa Seram:** `sweety's thoughts..` (*Ghost laughing sound horror sounds — Copyright-Free*)
- **Audio Violin Stinger & Hit:** `Proxima NT` (*Horror/Dramatic Hit then Violin Stinger/Screech*)
- **SFX & Suasana Lokasi Tambahan:** Pencipta audio bebas hak cipta (Royalty-Free / CC0 — Pixabay, Freesound & Mixkit)
