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

> **Keputusan 6 Des (ikuti usulan "integritas = mata uang"):** aturan altar 50-79 dihapus. Altar menerima relik
> apa pun yang belum hancur (< 100); rute tersegel sudah memaksa berkorban. `shardCost` 20 -> 25 (3 soket = 75,
> ruang salah 24). Baru: Shift = sprint (1,6x, hanya di tanah), tiap 0,5 dtk sprint +2 retak terbuang (`sprint.ts`).
> Hitungan "79" di bawah ini sudah usang; batasnya sekarang 99.

### Kenapa ini lose to win (bukan sekadar biaya)

- Relik utuh **tidak bisa** menang: segel tidak terbuka dan altar menolak. Kalah (rusak) itu wajib.
- Kerusakan yang direncanakan = maju (kepingan). Kerusakan ceroboh = terbuang dan mendorong ke 80+.
- Keputusan pemain: kapan membanting, berapa kepingan, dan bagaimana sampai altar tanpa retak tambahan.
- **Aturan desain level:** `soket wajib x shardCost` + jatuhan wajib harus **>= 50** dan menyisakan ruang
  salah sekitar 15-25 sebelum 79. Contoh: shardCost 20, 3 soket = 60, ruang salah 19.
- **Jarak antar-aset: minimal 1 tile kosong antara dua objek berbeda (segel, soket, jembatan, batu altar, hazard, foam, altar/finish beserta bingkainya). Tidak boleh menempel atau tumpang tindih.** Dicek otomatis oleh `spacingIssues()` di `src/scenes/delivery/spacing.ts` (peringatan konsol saat dev).
- **Struktur 2 level** (diubah dari 5): L1 Altar Stone (kepingan pertama), L2 Thin Margin. Tutorial First Crack,
  Soft Landing, dan Orange Stone dibuang. Setiap jembatan `%` harus punya hazard `^` di bawahnya, bukan lantai padat.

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

## PIVOT 2 (Minggu): retak = kemampuan, kerusakan sia-sia = konsekuensi

> **Angka diselaraskan (6 Des):** beberapa angka di bawah ditulis sebelum `shardCost` 25 dan altar < 100.
> Angka yang dipakai Kontrak 3 ada di `USULAN_PIVOT2.md` (ambang 25/50/75, `scarMax = 99 - par - margin`,
> par = soket x 25, dash = SHIFT di udara, kemampuan mati di L1-L3). Tugas per pemilik: `PROMPT_TEAM.md` Fase 3.

Temuan setelah playtest L4: konsep mulai terasa (banting di batu altar membuka segel), tetapi
**merusak relik belum berdampak pada permainan**. Retak 60 terasa sama dengan retak 0 saat bergerak,
level berikutnya mulai dari nol lagi, dan tidak ada musuh. Platforming juga baru jalan + lompat.
Pivot 2 menambah tiga lapis, tanpa mengubah aturan altar 50-79.

### Satu kalimat

**"Retak memberimu kekuatan. Retak yang tidak perlu menagihnya kembali."**

### 1. Kemampuan dari retak (per level, tidak pernah hilang di level yang sama)

Damage hanya naik di dalam satu level, jadi kemampuan hanya terbuka, tidak pernah hilang (tanpa softlock).

| Damage | Kemampuan | Kontrol | Dipakai untuk |
|---|---|---|---|
| 20+ | Double jump | SPACE di udara | Celah yang tidak terjangkau satu lompatan (> 2,6 tile) |
| 40+ | Dash | SHIFT | Celah lebar, menerobos musuh (membunuhnya), menghindari pulse |
| 60+ | Wall cling + wall jump | tahan ke arah dinding | Poros vertikal |

- Ambang 20/40/60 sama dengan 1/2/3 kepingan (shardCost 20), jadi kemampuan datang berurutan lewat banting.
- Meter damage di HUD diberi tanda di 20, 40, 60 dengan ikon kemampuan, dan kemampuan yang aktif menyala.
- **Aturan desain:** setiap level punya `par` (damage wajib: soket x shardCost + kebutuhan gerbang).
  Gerbang kemampuan (celah, poros) ditaruh **setelah** banting yang membuka kemampuannya. Level L4 ke atas
  **tidak bisa** diselesaikan tanpa merusak relik.

### 2. Konsekuensi untuk pemain yang terlalu enteng (tiga lapis)

| Lapis | Kapan | Efek |
|---|---|---|
| Echo (di level) | Setiap damage sia-sia melewati kelipatan 10 di atas `par` | Satu **Drifter** muncul dari tepi dan memburu kurir (maks 3, hilang saat R) |
| Scar (antar level) | Saat level selesai | `scar = floor(0,5 x (damage akhir - par))`, **dibawa sebagai damage awal level berikutnya**. Dibatasi agar level tetap bisa diselesaikan: `scar <= 79 - par - 10` |
| Ending | Setelah level terakhir | Total `waste` (jumlah semua damage di atas `par`) menentukan akhir |

- Pemain hemat: scar 0, margin level penuh (sekitar 19-25), tanpa Drifter.
- Pemain rakus (memecah lebih banyak untuk membuka kemampuan lebih awal): kemampuan datang cepat, tetapi
  margin level berikutnya menyusut sampai 10, Drifter berdatangan, dan ending buruk.
- Ending: **Mended** (waste <= 15), **Scarred** (<= 60), **Dust** (> 60: relik jadi debu di altar).
  Layar ending menampilkan jumlah banting, damage terbuang, dan total scar.
- Ambang ending adalah angka awal, disetel saat playtest.

### 3. Sistem musuh (kecil, tapi bermakna)

| Musuh | Perilaku | Cara menghadapi |
|---|---|---|
| Patroller (`e`) | Jalan bolak-balik di platform, berbalik di tepi | Lompati, atau dash menembusnya (40+) |
| Drifter (spawn Echo, atau `f` di level) | Melayang bergelombang, perlahan mengejar | Dash menembus, atau masuk celah sempit |
| Sentinel (`s`, opsional) | Diam, menembak pulse lambat tiap 2 detik | Hitung waktu, double jump di atas pulse |

- Sentuhan musuh: **+6 damage terbuang** (wasted), terlempar, kebal 1 detik. Musuh tidak bisa diinjak
  (injakan = mendarat keras = damage tambahan). Dash membunuh (Patroller/Drifter), Sentinel tidak.
- Musuh tidak boleh membuat level tidak bisa diselesaikan: musuh sentuhan pertama saja sudah boleh
  menghabiskan margin, jadi level yang berisi musuh wajib memberi margin >= 25.

### 4. Platforming yang lebih kaya

Dasar (sudah ada): coyote, jump buffer, lompat variabel. Yang ditambah:

| Tile baru | Karakter | Perilaku |
|---|---|---|
| Platform satu arah | `-` | Bisa dilompati dari bawah, padat dari atas |
| Platform rapuh | `c` | Retak 0,5 detik setelah diinjak, jatuh, kembali 3 detik kemudian |
| Pegas | `u` | Melontarkan kurir ke atas; mendarat dari ketinggian tetap kena damage (jebakan lose-to-win) |
| Platform bergerak | `m` | Bergerak horizontal/vertikal, jalur dari konfigurasi (dibawa kurir) |

Karakter tile sekarang terpakai: `# . ^ = ~ o O % & | : P R`. Karakter baru tidak boleh bentrok.
`spacing.ts` ikut mengenali tile baru. Wajib: satu level baru tidak boleh memakai lebih dari tiga mekanik sekaligus.

### 5. Struktur level baru (maksimum 8, potong dari belakang)

| Level | Isi | Gerbang | par |
|---|---|---|---|
| 1-3 | Tutorial (tetap): batu, foam, hazard | Tanpa kepingan | 50-79 lewat jatuhan |
| 4 Altar Stone | Banting pertama membuka double jump; celah 4 tile menuju soket 2 | Double jump | 60 |
| 5 Thin Margin | Pilar di atas `^`, platform satu arah, pegas | Double jump | 60 |
| 6 Echo Hall | Patroller + Drifter, platform rapuh | Dash | 60 |
| 7 Shaft | Poros vertikal, pegas, platform bergerak | Wall cling | 60 |
| 8 Last Altar | Gabungan, ending dihitung di sini | Semua | 60 |

Setiap level 4+ wajib diuji tiga jalur: **hemat** (scar 0), **normal**, dan **rakus** (scar maksimum),
semuanya harus bisa selesai. Potong level 7 dan 8 bila waktu mepet; 6 level sudah cukup.

### 6. Kontrak 3 dan pembagian file (satu file = satu pemilik)

Kontrak 3 dikerjakan Lead lebih dulu, lalu yang lain paralel:

- `core/events.ts`: `ability:unlock {id}`, `ability:use {id}`, `enemy:hit`, `enemy:kill`, `run:scar {scar, waste}`.
- `config.delivery`: `abilities` (ambang + tuning), `enemies`, `run` (scarRate, minMargin, ending), `par` per level.
- `types.ts`: `abilities` (set aktif), `enemies` (read-only), `run` (scar, waste) di `DeliveryView`.

| Pemilik | File | Tugas |
|---|---|---|
| Lead | `abilities.ts` (baru), `run.ts` (baru: scar, waste, ending), `index.ts` | Double jump, dash, wall cling; scar dibawa antar level; hitung ending |
| Lead | `enemies.ts` (baru) | Patroller, Drifter, Echo, sentuhan dan dash-kill |
| Level | `level.ts`, `surfaces.ts`, `movers.ts` (baru), `config.delivery.levels` | Tile baru, level 4-8, `par`, uji tiga jalur |
| Low-spec + HUD | `hud.ts`, `render.ts` | Tanda 20/40/60 di meter, ikon kemampuan, gambar musuh, retakan lebih parah di scar tinggi |
| Audio + layar | `screens.ts`, `sounds.ts` | Tiga ending + layar statistik, suara kemampuan, dash, musuh |
| Art | `art.ts`, `art/` | Sprite musuh, ikon kemampuan, tile baru |

Aturan: file logika di bawah ~200 baris; `index.ts` sudah 206, jadi logika baru masuk `abilities.ts`,
`run.ts`, dan `enemies.ts`, bukan `index.ts`.

### 7. Prioritas dan batas potong

| Prioritas | Isi | Alasan |
|---|---|---|
| P0 | Kontrak 3, double jump + dash, scar antar level, 3 ending, L4 digerbang | Menutup celah "tidak ada konsekuensi" |
| P1 | Patroller + Drifter + Echo, platform satu arah + rapuh + pegas, L6 | Musuh dan platforming yang diminta |
| P2 | Wall cling, platform bergerak, Sentinel, L7-L8 | Variasi |
| P3 | Pemeriksa solvabilitas otomatis, ending rahasia | Hanya bila waktu sisa |

**Jadwal belum dihitung ulang.** Jam freeze dan submit di bagian lain dokumen ini dibuat sebelum pivot.
Tentukan sisa waktu dulu, lalu potong sesuai P0-P3. Bila hanya sempat P0, game tetap utuh dan
lose-to-win-nya sudah punya kemampuan, konsekuensi, dan ending.

### 8. Risiko

| Risiko | Antisipasi |
|---|---|
| Pemain membingungkan retak sengaja dan sia-sia | Meter menampilkan bagian `par` dan bagian terbuang dengan warna beda (sudah ada), tanda kemampuan, dan pesan Echo "The relic bleeds" |
| Scar membuat level tidak bisa selesai | Batas `79 - par - 10`; uji jalur rakus di setiap level |
| Terlalu banyak mekanik dalam waktu singkat | Kerjakan P0 dulu dan merge; P1 dan P2 hanya bila P0 stabil |
| Dash merusak desain celah lama | Gerbang diuji per kemampuan; L1-L3 tidak memakai kemampuan |
| `index.ts` melebihi 200 baris | Semua logika baru di file baru |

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
