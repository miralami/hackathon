# Rencana menyeluruh: Fragile Delivery sampai submit

Dibuat Sabtu, 5 Des 2026, pukul 22.00. Sumber: `JAM_NOTES.md`, GDD, `PROMPT_MVP.md`, `PROMPT_TEAM.md`,
dan hasil MVP (PR #3).

## PIVOT Minggu 00.00: relik di tas + kepingan (disetujui tim)

Masalah desain lama: tujuan terasa seperti "jatuhkan kaca sampai angka 50-79". Lose to win hanya ada
di angka target, dan efek low-spec hanya kosmetik (risiko yang sudah dicatat GDD bagian 11).

### Konsep baru (satu kalimat)

**"Untuk menyelamatkan relik, kamu harus mematahkannya sedikit demi sedikit."**

- **Relik (pusaka)** adalah jangkar dunia dan selalu ada di **tas kurir**. Kurir harus bergerak
  **hati-hati**: mendarat keras, menabrak dinding saat lari, atau menyentuh hazard membuat relik retak.
  Retak tidak sengaja adalah **kerusakan yang terbuang**.
- Jalan menuju altar (receiver) **tersegel**. Segel hanya terbuka oleh **kepingan relik itu sendiri**.
- Kepingan didapat dengan **sengaja** membanting tas: mendarat keras di **batu altar** (tile `=`, impact
  plate yang sudah ada). Hasilnya +1 kepingan dan damage tetap (`shardCost`). Mendarat keras di lantai biasa
  hanya menambah damage tanpa kepingan.
- Kepingan dipasang di **soket** tetap (tile `o`, tekan E di dekatnya). Soket membuka glitch di sekitarnya:
  **jembatan glitch** (`%`, padat setelah aktif) dan **dinding segel** (`|`, hilang setelah aktif).
- **Altar tetap hanya menerima relik retak 50-79** (lore: altar membaca relik lewat retakannya). Di bawah 50
  ditolak, 80-99 ditolak, 100 = relik hancur dan **dunia runtuh** (gagal).
- Low-spec tetap: makin retak relik, makin rusak dunia. Sekarang ada alasannya: dunia bocor lewat retakan relik.

### Kenapa ini lose to win (bukan sekadar biaya)

- Relik utuh **tidak bisa** menang: segel tidak terbuka dan altar menolak. Kalah (rusak) itu wajib.
- Kerusakan yang direncanakan = maju (kepingan). Kerusakan ceroboh = terbuang dan mendorong ke 80+.
- Keputusan pemain: kapan membanting, berapa kepingan, dan bagaimana sampai altar tanpa retak tambahan.
- **Aturan desain level:** `soket wajib x shardCost` + jatuhan wajib harus **>= 50** dan menyisakan ruang
  salah sekitar 15-25 sebelum 79. Contoh: shardCost 20, 3 soket = 60, ruang salah 19.
- **Jarak antar-aset: minimal 1 tile kosong antara dua objek berbeda (segel, soket, jembatan, batu altar, hazard, foam, altar/finish beserta bingkainya). Tidak boleh menempel atau tumpang tindih.** Dicek otomatis oleh `spacingIssues()` di `src/scenes/delivery/spacing.ts` (peringatan konsol saat dev).
- **Struktur 5 level:** L1-3 tutorial tanpa kepingan/soket (First Crack: jatuh di batu; Soft Landing: foam;
  Orange Stone: batu altar + hazard). L4-5 memperkenalkan kepingan dan soket (Altar Stone, Thin Margin).
  Setiap jembatan `%` harus punya hazard `^` di bawahnya, bukan lantai padat.

### Yang tetap, berubah, dibuang

| Status | Hal |
|---|---|
| **Tetap** | Tier low-spec (`render.ts`), efek, suara, layar, permukaan (`=`, `~`, `^`), receiver + rentang 50-79, label state, alur phase, event lama |
| **Berubah** | Relik selalu di tas (sumber damage = kecepatan mendarat/menabrak **kurir**); `=` jadi batu altar penghasil kepingan; HUD menampilkan jumlah kepingan; teks dan lore; ketiga level didesain ulang |
| **Baru** | Soket `o`, jembatan glitch `%`, dinding segel `\|`, event kepingan, peringatan "relik tidak cukup" |
| **Dibuang** | Ambil/letakkan artefak dengan E dan fisika artefak lepas (kecuali dipakai sebagai cadangan, lihat potong) |
| **Usang** | `Fragile_Delivery_Low_Spec_GDD.md` bagian 3-7 dan `PROMPT_MVP.md` (dipertahankan sebagai arsip) |

### Aturan anti-softlock

- Kepingan hanya bisa dipasang di soket tetap, jadi tidak ada kepingan yang "salah tempat".
- Bila `damage + (soket wajib tersisa x shardCost) > 79`, tampilkan **"Not enough relic left. Press R."**
- Kurir jatuh keluar layar: kembali ke spawn, damage dan soket yang sudah terpasang tetap.
- Setiap level wajib bisa diselesaikan dengan sisa ruang salah minimal 15.

### Urutan kerja pivot

| Jam | Siapa | Hasil |
|---|---|---|
| 00.00-01.30 | Lead | **Kontrak 2** (prompt 6): event, config, tile, `DeliveryView`, kerangka `seals.ts`. Merge dulu, yang lain menunggu |
| 01.30-05.00 | Lead | Relik di tas + kepingan dari batu altar (prompt 7) |
| 01.30-05.00 | Level | Soket/segel di `seals.ts` + 3 level baru (prompt 8) |
| 01.30-05.00 | Low-spec + HUD | HUD kepingan, gambar soket/jembatan/segel, relik di tas (prompt 9) |
| 01.30-05.00 | Audio + layar | Lore, teks, suara kepingan dan segel (prompt 10) |
| 09.00 | Semua | Sinkron: game pivot bisa dimainkan dari awal sampai ending |
| 13.00 | Semua | Feature complete (tidak berubah) |

### Potong bila mepet

1. Bila relik di tas belum jalan pukul 04.00: **pertahankan ambil/letakkan**, banting = jatuhkan artefak ke
   batu altar (fisika lama), tambah kepingan + soket saja.
2. Dinding segel `|` dipotong dulu; jembatan glitch `%` saja sudah cukup.
3. Level 3 diganti 2 level yang matang.

### Masih terbuka (belum diputuskan)

- [ ] Latar: tetap **gudang kurir** (cukup ganti teks) atau **kuil pusaka** (perlu kerja Art).
- [ ] Judul tetap "Fragile Delivery"? Usulan hook: "To save the relic, you must break it."
- [ ] Angka `shardCost` (usulan 20) dan kecepatan minimum banting (usulan sama dengan ambang +25).

## 0. Posisi sekarang (diperbarui Sabtu malam, setelah PR #7)

| Hal | Status |
|---|---|
| MVP satu ruangan | **Di `main`** (PR #3) |
| Kontrak Lead (prompt 0) | **Di `main`** (PR #4): event, 3 level di config, file per pemilik, alur intro/clear/fail/ending, teks Inggris |
| Fisika Lead (prompt 1) | **Di `main`** (PR #5): benturan arah normal (lantai, langit-langit, dinding), reset keluar layar |
| Poles Fase A | **Di `main`** (PR #6): artefak/kurir muncul menempel lantai (tanpa benturan awal), artefak dipegang tidak menembus dinding |
| Level (prompt 2) | **Di `main`** (PR #7): plate/foam/hazard dari config, Training Bay, Cushion Route, Precision Drop, tile berpola; perbaikan tombol hilang di layar >60 Hz |
| Diuji | Ketiga level sampai ending, ditolak, pecah + freeze, R, Esc, event, tier resolusi (lewat simulasi input) |
| Belum diuji | Durasi 45-90 detik per level dan level 1 oleh orang baru (butuh playtest manusia) |
| Berikutnya | **Pivot** (lihat bagian di atas): Lead menjalankan prompt 6 (kontrak 2), lalu prompt 7-10 paralel. Prompt 3 dan 5 lama diganti prompt 9 dan 10 |
| Sisa waktu | Sekitar 19,5 jam sampai Minggu 18.00 (target submit internal), termasuk tidur |

## 1. Celah yang ditemukan (harus diputuskan dulu)

1. **Deadline belum pasti.** TM menyebut 20.30, lalu "diperpanjang ke 24.00". Jadwal di bawah memakai
   **20.30 sebagai batas aman**. Cek pengumuman resmi atau guidebook.
2. **Aturan aset AI vs prompt Art (#4).** *(Ditunda ke peran #4, lihat bagian 2.)* Panitia melarang AI untuk aset visual final. Prompt #4 menyuruh
   Claude membuat SVG mentahan lalu tim mengedit. Itu area abu-abu. Prompt #4 juga bertentangan dengan
   AGENTS.md ("tanpa file gambar"). Pilih salah satu:
   - **A (disarankan):** visual tetap prosedural di kode, tapi tim yang menentukan bentuk, warna, dan
     proporsinya. Paling aman dan tidak perlu pipeline gambar.
   - **B:** tim menggambar sendiri dari nol di Inkscape (bukan dari mentahan AI), simpan file kerja sebagai bukti.
   - Hindari: mentahan dari AI yang hanya diedit sedikit.
3. **Bentrok file antar-prompt.** *(Selesai lewat PR #4.)* Prompt tim mengklaim file berbeda, tapi kenyataannya beberapa saling tumpang tindih:
   - #3 diminta "pisahkan render dari `index.ts`", padahal `index.ts` milik Lead (#1).
   - #2 butuh "transisi antar level", dan #5 butuh layar intro/clear/fail/ending. Keduanya harus disambung di `index.ts`.
   - `drawDamageMeter` sekarang ada di `artifact.ts` (file Lead), padahal HUD milik #3.
   - #3 dan #5 bergantung pada event dari Lead (`artifact:impact`, dll.).
   - **Solusi:** Lead membuat **PR kontrak** dulu (bagian 3, Fase A) sebelum yang lain mulai.
4. **Desain level bergantung pada tuning Lead.** *(Selesai: lompat saat membawa x0.85, sekitar 78 px.)* "Lompat lebih lemah saat membawa" mengubah tinggi yang bisa
   dicapai. Angka lompat saat membawa harus ditetapkan di `config.ts` **sebelum** #2 mendesain level.
5. **Starter dibuat sebelum jam.** Aturan melarang "proyek lama". Engine buatan sendiri yang disiapkan sebelum
   tema biasanya setara dengan memakai engine, tapi cek guidebook. Bila ragu, sebut terus terang di halaman itch.
6. **Sisa Death Bank masih terlihat.** Judul menu "DEATH BANK", tombol DEMO PLATFORMER, tombol P, hint bank,
   dan `<title>` di `index.html`. Harus dibersihkan sebelum submit.
7. **Belum ada yang ditugasi untuk:** halaman itch.io, uji di beberapa browser, label "Level 1/3", Esc kembali
   ke menu atau pause, retakan pada artefak bila art tidak jadi, dan playtest oleh orang luar.
8. **Masalah kecil di itch:** tombol panah tidak di-`preventDefault`, sehingga halaman bisa ikut ter-scroll di iframe itch.
   Game juga butuh klik dulu agar keyboard fokus, jadi beri tahu di layar judul ("klik untuk mulai").
9. **Tujuan hanya tampil 2 detik.** "Receiver hanya menerima artefak retak" cuma ada di intro, padahal risiko
   terbesar di GDD adalah pemain tidak paham harus merusak paket. *(Ditambahkan ke prompt #3: tujuan selalu
   terlihat di HUD level 1.)*

## 2. Keputusan (5 Des, 22.30)

| Celah | Keputusan |
|---|---|
| 1. Deadline | Belum pasti, jadi **pakai 20.30**. Freeze Minggu 16.00, submit 18.00. Tetap cek pengumuman resmi |
| 2. Aset/art | **Ditunda, diserahkan ke pemegang peran Art (#4).** Dia yang memutuskan jalur A/B sebelum Minggu 09.00. Sementara itu semua visual tetap prosedural (yang sudah ada), jadi tidak ada yang terhambat |
| 3. Bentrok file | PR kontrak Lead dulu (Fase A langkah 3); pemilik file tertulis di `PROMPT_TEAM.md`. **Selesai (PR #4)** |
| 4. Tuning lompat | Dikunci di PR kontrak, sebelum #2 mendesain level. **Selesai**: lompat saat membawa x0.85 (sekitar 78 px = 2,6 tile; tanpa bawa sekitar 108 px), artefak mewarisi 0.5 vx, batas vx 500 |
| 5. Starter pra-jam | Lead mengecek guidebook; bila ragu, ditulis terus terang di halaman itch |
| 6. Sisa Death Bank | Tugas #5 |
| 7. Tugas tanpa pemilik | itch.io: #5. Esc ke menu: **sudah ada** (PR #4). Label "Level 1/3" dan retakan artefak: #3. Playtest orang luar: semua, dikoordinasi Lead |
| 8. Masalah iframe itch | Tugas #5 (`preventDefault` panah, "click to start" di judul) |
| 9. Tujuan hanya di intro | Tugas #3: tujuan selalu terlihat di HUD level 1 |
| Tim | **5 orang**, 5 peran sesuai `PROMPT_TEAM.md` |
| Bahasa | **Inggris semua**, termasuk hint kontrol dan layar |

Masih terbuka:
- [ ] Siapa Lead (pemilik merge dan build)? Isi nama: ______
- [ ] Jalur art (diputuskan #4 paling lambat Minggu 09.00).
- [ ] Cek deadline resmi (20.30/24.00) dan aturan engine starter pra-jam di guidebook (butuh orang).
- [ ] Atribusi: commit/PR berikutnya **tanpa** baris co-author Claude (keputusan 5 Des).

## 3. Urutan kerja

### Fase A: Sabtu 22.00-23.30 (berurutan, 1-2 orang)

1. [ ] *(Sedang dicoba)* **Mainkan MVP 10 menit** (manusia, keyboard). Pertanyaan: seru atau tidak? Damage terasa terkendali?
   Bila tidak seru, tuning dulu (`config.delivery.impacts`, tinggi platform) sebelum menambah konten
   (aturan "First Playable Milestone" di GDD).
2. [x] Review dan **merge PR #3** ke `main`.
3. [x] **PR kontrak oleh Lead** (PR #4; plus fisika prompt 1 di PR #5, keduanya di `main`) (kecil, sekitar 45 menit), supaya Fase B bisa paralel tanpa bentrok:
   - Event di `core/events.ts`: `artifact:impact {speed, add, damage, x, y}`, `artifact:state {from, to}`,
     `receiver:result {result: 'intact'|'accepted'|'damaged'|'shattered'}`, `level:start {index, name}`,
     `level:clear`, `level:fail {reason}`.
   - `config.delivery.levels: [{ name, hint, rows }]` menggantikan `level` tunggal. Isinya 3 level; level 2-3
     boleh salinan level 1 dulu.
   - Kerangka file kosong yang langsung dipanggil `index.ts`: `render.ts` (dunia), `hud.ts` (HUD,
     pindahkan `drawDamageMeter` ke sini), `screens.ts` (overlay intro/clear/fail/ending), `surfaces.ts`
     (`surfaceAt` mengembalikan pengali damage, default 1).
   - Angka tuning final yang memengaruhi level: lompat saat membawa, batas kecepatan, pewarisan vx.
   - Fungsi `getArtifactState(damage)` (PRISTINE..SHATTERED) di `artifact.ts`.
4. [ ] Semua anggota `git pull`, lalu buat branch masing-masing. **Bisa dimulai sekarang.**

### Fase B: Sabtu 23.30 sampai Minggu 13.00 (paralel; tidur di tengahnya)

Pemilik file setelah PR kontrak (satu file = satu pemilik):

| Peran | File miliknya | Tugas |
|---|---|---|
| 1. Lead | `artifact.ts`, `receiver.ts`, `index.ts`, `types.ts`, `core/events.ts` | ~~Fisika, freeze saat pecah, alur level, event~~ (selesai, PR #4-#5). Sisa: **merge dan build** tiap sinkron, perbaikan bug, bantu playtest |
| 2. Level | `level.ts`, `surfaces.ts`, `config.delivery.levels` | `=` plate, `~` foam, `^` hazard; Training Bay, Cushion Route, Precision Drop; hint per level; **uji setiap level bisa selesai dan tanpa softlock** (selesai, PR #7) |
| 3. Low-spec + HUD | `render.ts`, `corruption.ts`, `hud.ts`, `effects.ts` | Efek per state (noise, warna terbatas, channel offset, jitter kecil), label state, **"Level 1/3"**, **tujuan selalu terlihat di level 1**, retakan prosedural pada artefak, partikel serpihan dan shake dari `artifact:impact` |
| 4. Art | Jalur A: konstanta bentuk/warna di `config.delivery.colors` + fungsi gambar di `render.ts` atas koordinasi dengan #3. Jalur B: `art/`, `art.ts` | Kurir, artefak 5 state, receiver (idle/scan/accept/reject), tile plate/foam/hazard, latar gudang |
| 5. Audio + layar + rilis | `systems/audio.ts`, `screens.ts`, `sounds.ts`, `menu.ts`, `index.html` | SFX `crack accept reject shatter glitch`; judul "FRAGILE DELIVERY" + hook; poles intro/clear/fail/ending (versi dasar sudah ada); **hapus sisa Death Bank**; **halaman itch.io** |

Titik sinkron (Lead merge, semua `git pull`, game dicek masih jalan):
- [x] Minggu 01.30: surfaces terisi (event + level array **sudah masuk**).
- [ ] Minggu 09.00: 3 level kasar, efek low-spec, layar dasar.
- [ ] Minggu 11.30: art + audio terpasang.
- [ ] **Minggu 13.00: feature complete.** Setelah ini tidak ada fitur baru.

### Fase C: Minggu 13.00-16.00, playtest + perbaikan

- [ ] Playtest oleh 2-3 orang yang **belum tahu konsepnya**. Developer diam saja dan mencatat. Pakai
  pertanyaan playtest di GDD bagian 12.
- [ ] Tuning: target 2-3 benturan per level, 45-90 detik per level, sesi total 5-8 menit, retry di bawah 2 detik.
- [ ] Bug list di satu tempat (issue GitHub atau satu file). Lead memprioritaskan, perbaiki yang kritis dulu.
- [ ] Cek checklist "Definition of Done" (bagian 4).

### Fase D: Minggu 16.00-18.00, freeze dan rilis

- [ ] **16.00 freeze.** Hanya perbaikan kritis.
- [ ] `npm run check`, `npm run build`, `npm run preview`; mainkan build dari awal sampai ending.
- [ ] Zip isi `dist/` (bukan foldernya), upload ke itch sebagai HTML, aktifkan "played in the browser",
  viewport 960x540, tombol fullscreen.
- [ ] Uji di halaman itch: Chrome, Edge, Firefox; klik untuk fokus; suara menyala setelah klik; M untuk mute;
  tidak ada scroll saat menekan Space/panah.
- [ ] **18.00 submit** ke form panitia (link itch). Simpan bukti submit (screenshot).
- [ ] Setelah submit: game tidak boleh diubah; deskripsi itch masih boleh diedit sedikit.

## 4. Definition of Done (gabungan GDD + kriteria juri)

Gameplay (30%):
- [ ] Gerak, lompat, ambil, bawa, dan lepas terasa responsif; tidak ada bug yang diketahui.
- [ ] Damage konsisten per benturan; tidak terasa acak.
- [ ] Tidak ada softlock: artefak keluar layar direset, R selalu bisa dipakai.
- [ ] 3 level bisa diselesaikan; level 1 bisa selesai dalam 1-3 percobaan oleh orang baru.

Tema "Lose to Win" (25%) + kreativitas (25%):
- [ ] Dalam 30 detik pertama, pemain paham bahwa relik harus **dipatahkan** untuk membuka jalan (hook di judul + hint level 1).
- [ ] Pemain bisa membedakan retak sengaja (kepingan) dan retak ceroboh (terbuang).
- [ ] Rentang 50-79 terlihat jelas di meter; altar memberi alasan spesifik; jumlah kepingan terlihat.
- [ ] Dunia ikut rusak per state (minimal 3 tingkat), tapi platform, artefak, receiver, dan HUD tetap terbaca.

Visual/audio/polish (20%):
- [ ] Menu bersih: judul Fragile Delivery, tanpa sisa Death Bank/demo.
- [ ] Gaya visual konsisten (satu palet); label state PRISTINE..CRITICAL.
- [ ] SFX: ambil/lepas, crack sesuai besar benturan, accept, reject, shatter, glitch saat state berubah.
- [ ] Layar intro level, clear, fail (dengan alasan), ending.
- [ ] Mute tersedia (M + tombol di menu).

Kepatuhan aturan:
- [ ] Tidak ada aset visual/audio dari AI generatif (lihat keputusan jalur art).
- [ ] Kredit untuk aset publik bila ada (sebaiknya tidak ada).
- [ ] Halaman itch menulis: dibuat selama jam, visual dan audio prosedural/buatan tim.

## 5. Bila tim kurang dari 5 orang

| Orang | Gabungan peran |
|---|---|
| 4 | Gabungkan #4 Art ke #3 (pakai jalur A) |
| 3 | Lead + Level; Low-spec + HUD + Art; Audio + layar + rilis |
| 2 | Lead + Level + rilis; Low-spec + HUD + Art + Audio + layar |

Potong pertama bila waktu mepet (urutan): ending, intro level, efek channel offset/jitter, level 3
(ganti dengan 2 level yang matang), art jalur B. **Jangan potong:** 3 tier pixelation, label state,
alasan reject, judul bersih, playtest, dan upload awal ke itch.

## 6. Risiko dan antisipasi

| Risiko | Antisipasi |
|---|---|
| Merge bentrok di `index.ts`/`config.ts` | PR kontrak dulu; tiap orang hanya menambah sub-bagian config miliknya |
| Fitur tidak selesai sebelum 13.00 | Potong sesuai daftar di bagian 5; jangan menambah fitur sesudah 13.00 |
| Build itch gagal di menit terakhir | **Upload build uji ke itch paling lambat Minggu 09.00** (boleh draft/rahasia) |
| Deadline ternyata 20.30 | Target submit tetap 18.00 |
| Juri bingung harus merusak paket | Hook di judul, hint level 1, impact plate oranye yang mencolok |
| Visual terlalu rusak sampai level tidak terbaca | #3 menguji setiap level di tier 320x180 |
| Tuduhan aset AI | Jalur A atau B; simpan file kerja; tulis pernyataan di halaman itch |
