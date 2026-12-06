# Usulan: angka PIVOT 2 diselaraskan dengan aturan sekarang

Untuk: Lead (sebelum Kontrak 3). Dari: Level. Basis: `main` 3243f09 (setelah PR #22).
Status: bagian 0 **sudah diperbaiki** (PR #27). Bagian 1-5 **dipakai Kontrak 3** (6 Des): angkanya ada di
`config.delivery.abilities|run|enemies`, dan keempat keputusan di bagian 3 memakai usulan di bawah. Gameplay
kemampuan, scar, dan musuh dikerjakan lewat prompt 12-17 di `PROMPT_TEAM.md`.

Angka bertanda "terukur" diukur dengan fisika game asli (`stepPlatformer` + `DEFAULT_TUNING`,
`DeliveryScene` dijalankan per frame di browser dev), bukan perkiraan. Cara mengulang ada di bagian 6.

## 0. Sudah diperbaiki: dua jembatan bisa dilewati tanpa soket

Temuan di layout lama:

| Level | Jembatan | Cara melewati tanpa soket | Hasil terukur |
|---|---|---|---|
| L1 Altar Stone | 7 tile (kolom 9-15) | 2 banting, turun pelan ke cekungan, naik ke kolom 6-7, tahan Shift+D, lompat di tepi | clear, damage 50, 2 kepingan, terbuang 0 |
| L2 Thin Margin | 6 tile (kolom 15-20) | dari pilar kolom 13-14, tahan D, lompat biasa | clear, damage 50, 2 kepingan, terbuang 0 (PERFECT FRACTURE) |
| L3 The Way Down | 8 tile (kolom 17-24) | tidak bisa (jalan maupun sprint) | - |

Jangkauan lompat terukur (celah datar, kedua tepi sama tinggi, kurir 18x22):

| Gerak | Celah maksimum | Catatan |
|---|---|---|
| Lompat jalan (260 px/s) | 6 tile | cukup ancang-ancang 1 tile |
| Lompat sprint (416 px/s) | 7 tile | cukup ancang-ancang 2 tile; di udara kecepatan turun ke 260 dengan `airAccel` 2000 (~0,08 dtk), cukup untuk +1 tile |
| Celah 8 tile | tidak terseberangi | walau ancang-ancang sprint 10 tile |

Komentar di `sprint.ts` bermaksud "di udara kembali ke kecepatan biasa supaya lompatan sprint tidak melewati
celah jembatan", tetapi momentum sprint tetap terbawa di awal lompatan.

**Perbaikan yang dipakai (Opsi A, data level saja):** aturan AGENTS "Jembatan minimal 6 tile" jadi
**minimal 8 tile**, dan kedua jembatan dilebarkan ke kiri, karena bagian kanan terkunci oleh zona bingkai altar
di `spacing.ts`.

| Level | Sebelum | Sesudah |
|---|---|---|
| L1 | soket kolom 7, jembatan 9-15 (7 tile) | soket kolom 6, jembatan 8-15 (8 tile); ancang-ancang 2 tile; lubang dan `^` ikut melebar, pijakan pindah ke kolom 8 |
| L2 | cekungan 2-4, soket 5, segel 7, pilar 9-10 dan 13-14 (soket 13), jembatan 15-20 (6 tile) | cekungan 2-3, soket 4, segel 6, pilar 8-9 dan 12-13 (soket 12), jembatan 14-21 (8 tile); celah dan pilar tetap 2 tile; pijakan pindah ke kolom 14 |

Diuji dengan bot pada layout baru:

- `spacingIssues` kosong untuk kedua level.
- Lompatan pintas (jalan dan sprint, 6 waktu lompat x 2 titik ancang-ancang): 0 dari 24 menyeberang, per level.
- Rute penuh: L1 dan L2 clear, damage 75, terbuang 0, relik diterima.
- Jatuh ke lubang jembatan: kurir naik lagi lewat pijakan, cukup +10.
- Di L2, jarak soket 12 dan soket 23 ke jembatan sama (2,24). `seals.ts` memberi jembatan ke soket yang terbaca
  lebih dulu (soket 12); terbukti, soket 12 membuka seluruh jembatan 8 tile.

Opsi yang tidak dipakai, **Opsi B (kode, pemilik `sprint.ts`)**: potong |vx| ke kecepatan jalan saat lepas tanah.
Kekurangannya: damage tabrak dinding (`wallSpeed` 280 > jalan 260) hampir hanya datang dari momentum sprint, jadi
damage itu ikut hilang.

## 1. Angka di PIVOT 2 yang sudah tidak cocok

| PIVOT 2 tertulis | Kode sekarang | Usulan |
|---|---|---|
| `shardCost` 20, ambang 20/40/60 = kepingan 1/2/3 | `shardCost` 25 | ambang **25/50/75** (bagian 2) |
| "tanpa mengubah aturan altar 50-79"; batas scar `79 - par - 10` | altar menerima < 100 (`receiver.ts` hanya mengecek shattered) | `scarMax = 99 - par - minMargin` |
| `par` 60 per level | L1-L3 par 75 (3 soket x 25) | `par` = jumlah soket x `shardCost`, dihitung otomatis dari peta |
| "Celah > 2,6 tile butuh double jump" | 2,6 tile adalah tinggi lompat saat *membawa* artefak (x0,85, RENCANA bagian 2, sebelum pivot). Sekarang relik di tas: lompat 3,6 tile ke atas, 6 tile ke samping, sprint 7 (terukur) | gerbang double jump = celah 8-10 tile atau tebing 4-5 tile |
| Dash = SHIFT | SHIFT = sprint, hanya di tanah | Dash = **SHIFT ditekan saat di udara** (tidak bentrok dengan sprint) |
| L1-3 tutorial, L4 Altar Stone, L5 Thin Margin | tutorial sudah dibuang; Altar Stone dan Thin Margin = L1 dan L2 | tabel level baru di bagian 5 |
| Margin pemain hemat "sekitar 19-25" | margin = 99 - par = 24 (par 75) | 24 untuk par 75, 49 untuk par 50 |
| DoD: "Rentang 50-79 terlihat jelas di meter" | tidak ada rentang | "Batas 100 dan sisa margin terlihat jelas di meter" |

## 2. Kemampuan

**Ambang 25/50/75**, sama dengan banting 1, 2, dan 3.

- Tanda di meter jatuh tepat di tiap banting.
- Dash terbuka bersamaan dengan CRACKED (50), saat dunia mulai glitch (PR #22).
- Damage terbuang saja butuh 25 penuh untuk membuka double jump.
- Ambang 20/40/60 tetap jalan (terbuka di banting yang sama), tetapi tandanya jatuh di antara langkah banting.

Tuning awal yang diusulkan, dengan jangkauan terukur:

| Kemampuan | Usulan | Celah maksimum (terukur) |
|---|---|---|
| Double jump | sekali per lompatan, vy = 0,85 x `jumpSpeed` (544 px/s) | 10 tile; naik tebing 5 tile, tidak 6 (lompat biasa: 3 tile, tidak 4) |
| Dash | SHIFT di udara, 420 px/s selama 0,15 dtk, gravitasi mati, sekali per lompatan | lompat + dash: 8 tile (implementasi prompt 12 terukur 9) |
| Double jump + dash | - | 13 tile |

Variasi lain yang diukur:
- double jump 0,7x: 9 tile; 1,0x: 11 tile;
- dash 520 px/s x 0,15 dtk: 9 tile; 600 px/s x 0,18 dtk: 10 tile.

Konsekuensinya:

- **Kemampuan wajib mati di L1-L3.** Dengan double jump atau dash, semua jembatan L1-L3 (6-8 tile) bisa
  dilompati tanpa soket. Usul: flag `abilities: true` per level, mulai L4.
- Gerbang double jump: celah 8-10 tile, atau tebing 4-5 tile.
- Gerbang dash: celah 11-13 tile (butuh double jump + dash), koridor rendah yang tidak muat untuk melompat,
  atau musuh. Dash sendiri tidak menjangkau lebih jauh dari double jump (9 vs 10 tile, terukur di implementasi prompt 12).
- Setelah kemampuan terbuka, jembatan harus lebih lebar dari jangkauan pemain di titik itu: 11 tile setelah
  double jump, 14 tile setelah dash. Di peta 32 kolom ini sulit, jadi di level berkemampuan lebih aman
  memakai segel `|` yang menyentuh langit-langit (atau setinggi minimal 7 tile; double jump terukur tidak naik ke tebing 6 tile) dan trapdoor.

## 3. Scar, waste, dan ending (rumus eksplisit)

Per level:

- `scarStart` = damage awal level (scar dari level sebelumnya).
- `waste = max(0, damageAkhir - scarStart - par)`: damage baru di atas par, yaitu retak ceroboh ditambah
  banting berlebih. `relic.wasted` sekarang tidak menghitung banting berlebih. Pakai rumus ini untuk ending;
  `wasted` tetap dipakai untuk rank per level.
- `scarNext = clamp(floor(0,5 x (damageAkhir - par)), 0, scarMax(level berikutnya))`. Karena `damageAkhir`
  sudah memuat `scarStart`, level yang bersih memotong scar jadi setengah (luka sembuh pelan).
- `scarMax = 99 - par - minMargin`, dengan `minMargin` 10, atau 25 untuk level bermusuh (aturan musuh PIVOT 2).
- Ending dari total `waste` satu run: Mended <= 15, Scarred <= 60, Dust > 60. Ini angka awal; disetel saat playtest.

Contoh: L3 selesai di 89 (par 75, terbuang 14), jadi scar = floor(0,5 x 14) = 7 dan L4 mulai di 7.
Bila L4 (par 50) bersih, damage akhirnya 57, jadi scar L5 = floor(0,5 x 7) = 3.

| par | Margin pemain hemat | `scarMax` (minMargin 10) | `scarMax` bermusuh (minMargin 25) |
|---|---|---|---|
| 75 (3 soket) | 24 | 14 | -1: tidak boleh ada musuh |
| 50 (2 soket) | 49 | 39 | 24 |
| 25 (1 soket) | 74 | 64 | 49 |

Akibatnya:

- **Level bermusuh maksimal 2 soket.**
- **Jalur "rakus" hanya ada bila par <= 50.** Di level 3 soket, banting ke-4 = 100 = pecah. L4 sebaiknya
  2 soket supaya uji tiga jalur (hemat, normal, rakus) bermakna. Banting berlebih juga harus memberi
  sesuatu, misalnya jalan pintas opsional yang butuh kemampuan berikutnya.
- Interaksi dengan PR #22: `scarMax` + par = 89, jadi pemain dengan scar maksimum memainkan akhir level di
  CRITICAL (kontrol tertunda 0,12 dtk). Ini sesuai "retak sia-sia menagih", tetapi perlu dirasakan saat playtest.

Keputusan untuk Lead (usul dalam kurung; dipakai Kontrak 3):

1. Main dari Level Select: scar 0 dan tidak dihitung untuk ending? (Ya, kecuali memilih L1: run yang dimulai dari
   L1, lewat PLAY atau Level Select, membawa scar dan dihitung untuk ending. Mulai dari level lain = latihan.)
2. Tekan R: level diulang dari `scarStart` yang sama, bukan dari 0? (Ya.)
3. Scar >= 25 membuka double jump sejak awal level? (Biarkan. Rakus dapat kekuatan lebih cepat, sesuai "retak
   memberimu kekuatan". Kemampuan tidak pernah hilang dalam satu level, jadi tidak ada softlock.)
4. Echo: satu Drifter tiap `relic.wasted` level itu melewati kelipatan 10, maksimal 3. (Ya. "Di atas par" sama
   dengan `wasted` karena banting tidak dihitung terbuang.)

## 4. Bentuk config untuk Kontrak 3

```ts
// config.delivery (tambahan)
abilities: {
  doubleJump: { at: 25, speedMul: 0.85 },
  dash: { at: 50, speed: 420, time: 0.15 },
  wallCling: { at: 75 }, // P2
},
run: {
  scarRate: 0.5,
  minMargin: 10,
  enemyMinMargin: 25,
  endings: [
    { id: 'mended', maxWaste: 15 },
    { id: 'scarred', maxWaste: 60 },
    { id: 'dust', maxWaste: 999 },
  ],
},
enemies: { touchAdd: 6, echoEvery: 10, echoMax: 3 },
// per level: abilities?: boolean (default false), enemies?: boolean.
// par tidak ditulis tangan: jumlah soket x shardCost (bisa ditimpa bila ada gerbang yang menagih damage).
```

Event dan `DeliveryView` tetap seperti PIVOT 2 bagian 6.

## 5. Tabel level baru

| # | Nama | Soket (par) | Kemampuan | Gerbang | Prioritas |
|---|---|---|---|---|---|
| 1 | Altar Stone | 3 (75) | mati | soket | ada; jembatan sudah 8 tile (bagian 0) |
| 2 | Thin Margin | 3 (75) | mati | soket | ada; jembatan sudah 8 tile (bagian 0) |
| 3 | The Way Down | 3 (75) | mati | soket, trapdoor | ada |
| 4 | baru | 2 (50) | double jump | celah 8-10 tile setelah banting pertama | P0 |
| 5 | baru | 2 (50) | + dash | celah 11-13 atau koridor rendah; platform satu arah + pegas | P1 |
| 6 | Echo Hall | <= 2 (<= 50) | yang sudah terbuka | Patroller + Drifter, platform rapuh | P1 |
| 7-8 | Shaft, Last Altar | - | wall cling | poros vertikal, platform bergerak | P2 |

Ending dihitung setelah level terakhir yang ada. Sekarang ending masih satu ("THE WORLD HOLDS") setelah L3.

## 6. Cara mengulang pengukuran

Jalankan `npm run dev`, lalu di konsol browser:

1. Impor `DeliveryScene` dari URL yang tercantum di `performance.getEntriesByType('resource')` (bukan path
   baru), supaya modulnya sama dengan yang dipakai game.
2. Buat `s = new DeliveryScene(i)`, set `s.phase = 'play'`.
3. Tiap frame: isi `__dev.input.keys` / `__dev.input.pressed`, lalu panggil `s.update(1/60)`.

Scene terpisah ini tidak mengganggu layar dan progres tersimpan. Pola yang sama bisa jadi dasar pemeriksa
solvabilitas otomatis (P3).
