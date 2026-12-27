# BLOK C

> *"Some doors should remain closed."*

**BLOK C** ialah permainan seram supernatural Malaysia berasaskan penerokaan dan penceritaan (*story-driven horror exploration*) yang berlatarkan sebuah asrama sekolah lama di Malaysia.

- **Tajuk Rasmi:** BLOK C
- **Pembangun:** Starless Studio
- **Pencipta:** Contz
- **Versi:** `v1.0.4` (Story-Based Exploration & Controlled Random Encounters)
- **Genre:** Malaysian Supernatural Horror / Story-Driven Horror Exploration
- **Platform:** Pelayar Web — Desktop & Mudah Alih (susun atur *portrait text-adventure*)
- **Teknologi:** HTML5, CSS3, Vanilla JavaScript (ES Modules), JSON, LocalStorage *(100% teknologi percuma, tanpa pelayan belakang atau API berbayar)*
- **Bahasa Utama:** Bahasa Melayu Malaysia (standard DBP / PRPM)
- **Main Secara Langsung (GitHub Pages):** [https://contz104.github.io/blok-c/](https://contz104.github.io/blok-c/)
- **Repositori GitHub:** [https://github.com/Contz104/blok-c](https://github.com/Contz104/blok-c)

---

## Ringkasan Cerita

Seorang pelajar tingkatan enam berusia 18 tahun yang tinggal di asrama lama **BLOK C** mula mendengar keluhan sahabat baiknya, **Farid**, tentang gangguan aneh — suara memanggil nama di luar pintu, kelibat di hujung koridor, dan barang di dalam bilik yang berubah kedudukan sendiri.

Sama ada kau memilih untuk membantu Farid menyiasat, berwaspada dari jauh, atau cuba menjauhkan diri sepenuhnya, sesuatu yang terpendam sejak tahun **2009** di dalam bangunan asrama itu tetap mula mendekati diri kau sendiri.

---

## Ciri-Ciri Utama (v1.0.4)

- **7 Chapter Cerita Penuh:** Dari *Chapter 01: The Disturbance* hingga kemuncak *Chapter 07: BLOK C*, lengkap dengan adegan alternatif yang berubah mengikut pilihan terdahulu.
- **Prinsip Kebebasan Pemain (*Player Freedom*):** Protagonis tidak dipaksa menjadi hero. Kau bebas membantu, menolak bantuan, mengabaikan gangguan, menipu, menyembunyikan bukti, melangkau objektif pilihan, atau meneroka segala rahsia — setiap keputusan membawa akibat munasabah tanpa *Game Over* rawak.
- **Penerokaan Berasaskan Cerita & Interaksi Kontekstual:** Tiada menu penerokaan bebas yang terasing — pilihan memeriksa objek, menyiasat petunjuk, membaca dokumen, atau melangkah ke bilik bersebelahan hanya muncul secara semula jadi apabila situasi cerita dan lokasi semasa membenarkannya merentasi 7 lokasi asrama Malaysia (19 objek interaktif, 8 jenis tindakan).
- **Kejadian Paranormal Rawak Terkawal:** Setiap interaksi yang layak boleh menghasilkan keadaan biasa atau mencetuskan kejadian rawak terkawal (bunyi ganjil, reaksi watak, salah sangka asrama, gangguan paranormal, atau kehadiran entiti) yang mematuhi lokasi, chapter, *Story Flags*, tahap ketakutan, dan peraturan ulangan — serta disimpan merentas *Save & Load*.
- **Inventori & Jurnal Penyiasatan:** 6 item kontekstual dan 10 bahan bukti merentasi 5 kategori (Dokumen, Gambar, Rakaman Audio, Barang Peribadi, Bukti Paranormal) serta nota penyiasatan yang hanya merekodkan penemuan sebenar.
- **Sistem Status, Ketakutan & Peristiwa Paranormal:** Pemantauan Keadaan, Ketakutan (*Tenang, Gelisah, Gementar, Cemas*), dan Fokus, serta peristiwa paranormal interaktif yang boleh disiasat atau diabaikan.
- **Pelbagai Pengakhiran & Koleksi Pengakhiran:** 4 Pengakhiran Utama (*Together Again*, *The Forgotten*, *The Truth*, *Last Night*) serta pengakhiran tersembunyi bagi penyiasat yang benar-benar teliti — semuanya direkodkan dalam *Koleksi Pengakhiran*.
- **Sistem Simpanan Lengkap (LocalStorage):** Autosave automatik pada titik semak penting, 3 slot simpanan manual dengan pengesahan tindih & padam, `Sambung Permainan`, dan pemulihan selamat jika data rosak.
- **Audio & Visual Suasana Seram Malaysia:** 20 ilustrasi latar, potret watak, dan item foto-realistik (bersama sandaran SVG), 20 fail audio (muzik latar asli, suasana lokasi, SFX interaksi & seram), kesan teks seram terkawal, serta tetapan penuh *Tahap Seram: Dikurangkan / Biasa*, *Kesan Skrin*, *Gegaran Skrin*, dan sokongan `prefers-reduced-motion`.

---

## Gambaran Keseluruhan Permainan

1. **Mulakan Sesi:** Klik **Masuk ke BLOK C** pada Skrin Selamat Datang, pilih **Permainan Baharu** dan masukkan nama watak pilihan kau.
2. **Buat Keputusan Bebas:** Baca naratif serta dialog dan pilih respons protagonis menggunakan tetikus, skrin sentuh, atau papan kekunci (`Anak Panah`, kekunci nombor `1–9`, `Enter`).
3. **Periksa Persekitaran Dalam Cerita:** Apabila protagonis memasuki sesuatu ruang dan situasi cerita membenarkannya, panel interaksi kontekstual muncul terus di dalam cerita — periksa objek yang kau mahu, hadapi kejadian rawak terkawal, atau abaikan dan teruskan cerita. Gunakan bar bawah (**Beg**, **Jurnal**, **Kemajuan**) untuk menyemak item, bukti, dan kemajuan.
4. **Urus Ketakutan & Simpanan:** Gunakan butang **Tarik Nafas** apabila tahap ketakutan meningkat, dan klik **Simpan** pada bar atas untuk menyimpan kemajuan ke mana-mana slot manual pada bila-bila masa.

---

## Cara Menjalankan Secara Tempatan

BLOK C dibina sepenuhnya sebagai aplikasi web statik berasaskan ES Modules (`type="module"`) dan `fetch()` untuk fail data JSON. Untuk menjalankan secara tempatan:

1. Klon atau muat turun repositori ini:
   ```bash
   git clone https://github.com/Contz104/blok-c.git
   cd blok-c
   ```
2. Jalankan pelayan HTTP statik tempatan (contohnya menggunakan Python, Node, atau sambungan *Live Server*):
   ```bash
   # Menggunakan Python 3
   python -m http.server 8000
   ```
3. Buka `http://localhost:8000` dalam pelayar web moden (Google Chrome, Microsoft Edge, Firefox, atau Safari).

---

## Penerbitan GitHub Pages

Projek ini diterbitkan secara statik melalui **GitHub Pages** menggunakan aliran kerja `.github/workflows/static.yml` pada cabang `main`:

- **URL Rasmi:** [https://contz104.github.io/blok-c/](https://contz104.github.io/blok-c/)
- Semua laluan fail (`./css/...`, `./js/...`, `./assets/...`) adalah relatif dan peka huruf besar/kecil (*case-sensitive*), tanpa sebarang kebergantungan pelayan belakang atau perkhidmatan berbayar.
- Kemajuan permainan, koleksi pengakhiran, dan tetapan disimpan secara setempat di pelayar pengguna melalui `LocalStorage`.

---

## Struktur Projek (v1.0.4)

```text
blok-c/
├── index.html
├── README.md
├── .github/workflows/static.yml
├── assets/
│   ├── images/
│   │   ├── backgrounds/ (main_menu.jpg, main_menu.svg)
│   │   ├── locations/ (7 latar lokasi .jpg + .svg fallback)
│   │   ├── characters/ (5 potret watak & visual jumpscare .jpg + .svg fallback)
│   │   └── items/ (6 ikon & pratonton item .jpg + .svg fallback)
│   ├── audio/
│   │   ├── music/ (3 trek muzik latar asli .wav)
│   │   ├── ambient/ (5 fail suasana lokasi .mp3)
│   │   └── sfx/ (12 fail SFX seram, interaksi & jumpscare .mp3)
│   └── fonts/ (menggunakan fon sistem pelayar — tiada fon luaran berbayar)
├── css/
│   ├── main.css
│   ├── menu.css
│   ├── gameplay.css
│   └── responsive.css
├── js/
│   ├── main.js
│   ├── core/ (config, event-bus, error-handler, module-registry, state-manager, settings-manager, save-inspector)
│   ├── engine/ (game-engine, location-foundation, story-foundation, condition-evaluator, dialogue-engine, story-engine, exploration-engine, interaction-engine)
│   ├── systems/ (story-flags, relationship, player-freedom, consequence-system, inventory, evidence, player-status, fear-system, horror-atmosphere, inspection-rng, event-system, save-system, ending-system)
│   ├── ui/ (navigation-controller, menu-ui, settings-ui, dialogue-ui, exploration-ui, inventory-ui, journal-ui, horror-ui, save-ui, ending-ui)
│   └── data/ (chapters, characters, clues, dialogues, endings, events, random-encounters, items, locations, test-dialogues, story/chapter-01..07.json)
└── docs/
    ├── MASTER-GDD.md
    ├── DEVELOPMENT-ROADMAP.md
    └── CHANGELOG.md
```

---

## Dokumentasi Pembangunan

- [Master Game Design Document (GDD) & Standard Bahasa Melayu](docs/MASTER-GDD.md)
- [Development Roadmap (10 Phases / 50 Milestones — Selesai)](docs/DEVELOPMENT-ROADMAP.md)
- [Changelog (v0.1.0 – v1.0.0)](docs/CHANGELOG.md)

---

## Kredit & Atribusi Aset

- **Pembangun:** Starless Studio
- **Pencipta:** Contz
- **Kod Sumber, Cerita, Reka Bentuk Permainan & Aset Vektor SVG Sandaran:** Karya asli oleh Starless Studio (Contz).
- **Aset Visual Foto-Realistik (20 Imej `.jpg` — Menu Utama, 7 Lokasi, 5 Watak, 1 Jumpscare, 6 Item):** Karya visual janaan AI khusus yang diarahkan, disunting, dan dioptimumkan untuk web oleh Starless Studio.
- **Muzik Latar Asli (3 Trek `.wav`):** Digubah dan disintesis secara asli oleh Starless Studio (`main_menu.wav`, `climax_rooftop.wav`, `ending_melancholy.wav`).
- **Audio Suara & Tawa Seram (`ghost_laugh_malay.mp3`):** `sweety's thoughts..` — *Ghost laughing sound horror sounds (Copyright-Free)*.
- **Audio Violin Stinger & Hit (`stinger.mp3`):** `Proxima NT` — *Horror/Dramatic Hit then Violin Stinger/Screech*.
- **Kesan Bunyi (SFX) & Suasana Lokasi Tambahan (15 Fail `.mp3`):** Pencipta audio bebas hak cipta (*Royalty-Free / CC0* — Pixabay, Freesound & Mixkit).
- **Tipografi / Fon:** Menggunakan susunan fon sistem piawai pelayar (`Georgia`, `Palatino Linotype`, `Segoe UI`, `system-ui`) tanpa bergantung pada fon pihak ketiga atau CDN luaran.

---

## Maklumat Versi

- **Versi Semasa:** `v1.0.4` (Story-Based Exploration & Controlled Random Encounters)
- **Tarikh Penerbitan:** 27 Disember 2026
- **Status:** Stabil & Sedia Dimainkan
