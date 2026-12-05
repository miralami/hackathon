# Prompt lanjutan tim (setelah MVP masuk ke main)

Semua orang pakai Claude, jadi pembagiannya **per file**, bukan per keahlian. Satu file = satu pemilik.
Satu orang (Lead) yang merge PR. Jadwal dan keputusan lengkap ada di `RENCANA.md`.

**Urutan wajib:**
1. Merge MVP (PR #3) ke `main`.
2. **Lead menjalankan prompt 0 (kontrak)** dan merge. Prompt 1-5 belum boleh dimulai sebelum ini masuk,
   karena kontrak ini yang memisahkan file supaya kerja paralel tidak bentrok.
3. Semua `git pull`, buat branch sendiri, tempel prompt bagiannya ke sesi Claude Code masing-masing.

Awali setiap prompt 1-5 dengan kalimat ini:

```
Baca AGENTS.md, PROMPT_MVP.md, dan RENCANA.md dulu. MVP Fragile Delivery dan kontrak Lead sudah
ada di src/scenes/delivery/. Hanya ubah file milikmu yang disebut di bawah; butuh perubahan di file
orang lain = minta pemiliknya. Semua teks yang tampil di game berbahasa Inggris dan disimpan di
config.ts (sub-bagian milikmu). npm run check dan npm run build harus bersih. Uji di preview,
commit, push ke branch-mu, buka PR ke main.
```

---

## 0. Lead: kontrak (SUDAH DIKERJAKAN, branch `lead/contract`)
File: `src/core/events.ts`, `src/config.ts` (bagian `delivery`), semua file di `src/scenes/delivery/`

Hasilnya (peta pemilik file):

| File | Pemilik | Isi |
|---|---|---|
| `index.ts` | Lead | Scene: phase intro/play/shatter/clear/fail/ending, input, memancarkan event |
| `types.ts` | Lead | `DeliveryView` (snapshot read-only untuk render/hud/screens), `Phase`, `ArtifactState` |
| `artifact.ts` | Lead | Fisika, damage, `getArtifactState`, pegang/lepas |
| `receiver.ts` | Lead | Scan, hasil, teks hasil, `drawReceiver` |
| `level.ts` | Level | `loadLevel(index)`, `drawLevel` (tile) |
| `surfaces.ts` | Level | `surfaceAt` -> `{mul, bonus}` |
| `render.ts` | Low-spec | Offscreen per tier, `drawCourier`, `drawArtifact` |
| `hud.ts` | Low-spec | `drawHud`, `drawDamageMeter` |
| `effects.ts` | Low-spec | `bindEffects()`: partikel/shake/glitch dari event |
| `screens.ts` | Audio+layar | `drawScreen`: overlay intro/clear/fail/ending |
| `sounds.ts` | Audio+layar | `bindSounds()`: semua SFX dari event |

Prompt asli (untuk referensi):
```
Siapkan kontrak supaya 5 orang bisa kerja paralel tanpa bentrok. Jangan tambah fitur gameplay.
1. Event di core/events.ts (tipe GameEvents):
   'artifact:impact' {speed, add, damage, x, y}, 'artifact:state' {from, to},
   'receiver:result' {result: 'intact'|'accepted'|'damaged'|'shattered'},
   'level:start' {index, name}, 'level:clear' {index}, 'level:fail' {index, reason}.
   Pancarkan semuanya dari kode yang sudah ada.
2. getArtifactState(damage) di artifact.ts: PRISTINE <25, CHIPPED <50, CRACKED <80, CRITICAL <100,
   SHATTERED 100.
3. config.delivery.levels: [{ name, hint, rows }] menggantikan level tunggal. Isi 3 entri
   (Training Bay, Cushion Route, Precision Drop); level 2-3 boleh salinan level 1 dulu.
   index.ts memuat level per indeks.
4. Kerangka file yang langsung dipanggil index.ts (isi awal = kode yang sudah ada, dipindah):
   render.ts (gambar dunia ke offscreen), hud.ts (HUD; pindahkan drawDamageMeter dari artifact.ts),
   screens.ts (overlay intro/clear/fail/ending; awalnya overlay menang/gagal yang sekarang),
   surfaces.ts (surfaceAt(map, x, y) -> pengali damage, default 1; stepArtifact memakainya).
5. Kunci angka yang memengaruhi desain level di config.delivery: tinggi lompat saat membawa,
   batas kecepatan artefak, porsi vx kurir yang diwariskan saat dilepas.
6. Pindahkan semua teks tampil ke config.delivery.texts dalam bahasa Inggris
   (hint: "A/D move · SPACE jump · E pick up/drop · R restart", "Press Enter to retry").
Perilaku game tidak boleh berubah selain angka di poin 5. Uji ulang menang/ditolak/pecah/R.
```

## 1. Lead: fisika + receiver + alur level (SUDAH DIKERJAKAN, PR #5)
File: `artifact.ts`, `receiver.ts`, `index.ts`, `types.ts`, `src/core/events.ts`
```
Rapikan fisika artefak: damage dari kecepatan sepanjang normal tumbukan (juga dinding),
batas kecepatan, reset ke spawn bila keluar layar, lompat lebih lemah saat membawa, artefak
mewarisi sebagian vx kurir saat dilepas. Pecah di 100: freeze singkat lalu gagal.
(Sudah ada dari kontrak: receiver.ts, alur level clear/fail/ending, freeze saat pecah, lompat
lebih lemah saat membawa, pewarisan vx, batas vx.)
```

## 2. Level (SUDAH DIKERJAKAN, PR #7)
File: `level.ts`, `surfaces.ts`, `config.delivery.levels` (+ konstanta level di atas `config`)
```
Isi surfaceAt: '=' impact plate (damage +bonus kecil), '~' foam (damage x0.5),
'^' hazard (x1.5, bukan instant kill). Buat 3 level sesuai GDD bagian 7 (Training Bay,
Cushion Route, Precision Drop), masing-masing dengan hint satu kalimat bahasa Inggris.
Pakai angka lompat dari config (lompat saat membawa lebih rendah). Pastikan setiap level bisa
diselesaikan, tidak ada softlock (cek semua tempat artefak bisa jatuh), selesai 45-90 detik,
dan tetap terbaca di resolusi 320x180.
```

## 3. Low-spec + HUD
File: `render.ts`, `corruption.ts` (baru), `hud.ts`, `effects.ts`, `config.delivery.colors`
```
Tambah efek per state: CHIPPED noise tepi, CRACKED warna dibatasi + retakan layar ringan,
CRITICAL channel offset + jitter kecil. Semua kosmetik, HUD tetap tajam, tanpa flicker cepat.
HUD: label state (PRISTINE..CRITICAL), "Level 1/3". Retakan prosedural pada artefak per state.
Tujuan selalu terlihat (minimal di level 1, misalnya di bawah meter damage): "Crack it to 50-79,
then leave it in the receiver." Intro hanya 2 detik, jadi tujuan tidak boleh hanya ada di sana.
Partikel serpihan dan shake per impact di effects.ts (dengarkan 'artifact:impact'; add = 0
berarti benturan ringan).
```

## 4. Art (DITUNDA)
**Jangan dijalankan dulu.** Panitia melarang AI generatif untuk aset visual final, dan AGENTS.md
melarang file gambar. Pemegang peran Art memutuskan jalurnya paling lambat Minggu 09.00
(lihat `RENCANA.md` bagian 1 nomor 2). Sampai itu, visual tetap prosedural seperti sekarang.
Sementara itu peran Art bisa membantu playtest level dan menyusun palet di `config.delivery.colors`
(koordinasi dengan #3).

Arah gaya (dari GDD): gudang kurir rapi, bentuk geometris, outline tebal; palet charcoal/navy,
off-white, teal, oranye (plate), merah lembut (bahaya), artefak kaca kebiruan. Yang dibutuhkan:
kurir (idle, jalan 2 frame, membawa), artefak 5 state retak, receiver (idle, scan, accept, reject),
tile lantai/plate/foam/hazard, latar gudang.

## 5. Audio + layar + rilis
File: `src/systems/audio.ts` (tambah suara saja), `screens.ts`, `sounds.ts`, `src/scenes/menu.ts`, `index.html`
```
Tambah SFX sintetis: 'crack' (pitch turun sesuai besar impact), 'accept', 'reject',
'shatter', 'glitch' (saat state berubah). Pasang di sounds.ts lewat event (lihat GameEvents di
core/events.ts).
Layar (bahasa Inggris): judul "FRAGILE DELIVERY" + hook "The receiver only accepts a cracked
artifact." + "Click to start", intro level 2 detik (nama + hint), Level Clear, Fail dengan alasan
spesifik, Ending setelah level 3. Esc = kembali ke menu.
Bersihkan sisa Death Bank: judul/subtitle menu, tombol DEMO PLATFORMER, tombol P, hint bank,
<title> di index.html. Cegah scroll halaman saat menekan panah/Space di iframe itch.
Rilis: buat halaman itch.io (HTML, played in browser, 960x540, fullscreen), upload build uji
paling lambat Minggu 09.00, lalu build final setelah freeze (npm run build, zip isi dist/).
```

---

**Sinkron:** Minggu 01.30, 09.00, 11.30: Lead merge, semua `git pull`, cek game masih jalan.
**Feature complete:** Minggu 13.00. **Freeze:** 16.00. **Submit:** 18.00 (deadline dianggap 20.30).
