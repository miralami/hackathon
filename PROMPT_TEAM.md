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

---

# Fase 2: PIVOT relik di tas + kepingan (mulai Minggu 00.00)

Desain lengkap: `RENCANA.md` bagian "PIVOT". Ringkasnya: relik selalu di tas kurir; retak ceroboh
terbuang; mendarat keras di batu altar `=` memberi +1 kepingan; kepingan dipasang di soket `o` untuk
membuka jembatan glitch `%` dan dinding segel `|`; altar tetap hanya menerima 50-79.

**Urutan wajib:** prompt 6 (Lead) merge dulu. Prompt 7-10 paralel setelahnya. Prompt 3 dan 5 lama
diganti prompt 9 dan 10 (bagian yang sudah dikerjakan di PR #8/#10 tetap dipakai).

Awali prompt 7-10 dengan kalimat pembuka di atas, ditambah: "Baca bagian PIVOT di RENCANA.md dulu."

## 6. Lead: kontrak 2 (WAJIB DULUAN)
File: `src/core/events.ts`, `config.delivery`, `types.ts`, `index.ts`, kerangka `seals.ts`
```
Baca bagian PIVOT di RENCANA.md. Siapkan kontrak supaya prompt 7-10 bisa paralel. Jangan isi
gameplay penuh; perilaku game lama boleh tetap jalan.
1. Event baru di GameEvents: 'shard:gain' {shards, damage, x, y}, 'shard:place' {socket, x, y},
   'seal:open' {socket}, 'relic:warning' {reason}.
2. config.delivery: shardCost (20), slamSpeed (ambang kecepatan mendarat di '=' untuk kepingan,
   awal 350), tiles { socket: 'o', bridge: '%', seal: '|' }, teks baru (Inggris) untuk HUD
   kepingan, "Not enough relic left. Press R.", hint E di soket. Jangan ubah sub-bagian milik orang lain.
3. DeliveryView: shards (jumlah di tas), sockets (array {x, y, filled}), wasted (damage tidak sengaja,
   untuk HUD/akhir level).
4. seals.ts (pemilik: Level) dengan tanda tangan saja: findSockets(map), openSocket(map, socket)
   -> tile yang berubah, socketNear(sockets, x, y). Isi awal boleh kosong/no-op.
5. index.ts memanggil seals.ts dan memancarkan event baru; tombol E di dekat soket memasang kepingan.
npm run check dan build bersih. Merge, lalu kabari tim untuk git pull.
```

## 7. Lead: relik di tas
File: `artifact.ts`, `index.ts`, `receiver.ts`, `types.ts`
```
Relik selalu di tas: hapus ambil/letakkan. Damage berasal dari kurir: kecepatan mendarat (vy saat
menyentuh lantai), menabrak dinding saat |vx| tinggi, dan menyentuh hazard '^'. Pakai tabel
config.delivery.impacts + surfaceAt yang sudah ada, cooldown tetap.
Mendarat di '=' dengan kecepatan >= slamSpeed: damage += shardCost (bukan tabel) dan +1 kepingan
(emit 'shard:gain'). Di '=' tapi lebih pelan: tidak ada apa-apa.
Retak bukan dari '=' dihitung ke 'wasted'.
Altar: kurir berdiri diam di zona R selama scanTime -> scan dengan rentang 50-79 yang lama.
Peringatan: bila damage + (soket kosong wajib x shardCost) > accept.max, emit 'relic:warning'.
Kurir keluar layar: kembali ke spawn, damage dan soket tetap.
Bila ini belum jalan pukul 04.00: pertahankan ambil/letakkan dan pakai jatuhan artefak ke '=' sebagai
banting (lihat "Potong bila mepet" di RENCANA.md).
```

## 8. Level: soket, segel, 3 level baru
File: `seals.ts`, `level.ts`, `surfaces.ts`, `config.delivery.levels`
```
Isi seals.ts: soket 'o' (padat sebagai pijakan kecil atau dekorasi, pilih yang mudah dibaca),
jembatan glitch '%' (tidak padat sampai soket terdekat dalam radius 4 tile terisi), dinding segel '|'
(padat sampai soket terdekat terisi). Satu soket membuka semua '%' dan '|' terdekat miliknya.
Desain ulang 3 level (nama boleh baru, hint satu kalimat Inggris):
- L1: ajarkan banting di '=' -> kepingan -> soket -> jembatan; jarak altar pendek.
- L2: rute hati-hati (foam, lompatan pendek) setelah membuat kepingan; jatuhan tinggi = boros.
- L3: anggaran ketat; urutan soket penting.
Aturan: soket wajib x shardCost + jatuhan wajib >= 50, sisa ruang salah 15-25 sebelum 79. Tidak ada
softlock (kepingan tidak bisa salah tempat, R selalu bisa). Setiap level 45-90 detik dan terbaca di 320x180.
Jarak antar-aset: minimal 1 tile kosong antara dua objek berbeda (segel, soket, jembatan, batu altar, hazard, foam, altar/finish beserta bingkainya). Tidak boleh menempel atau tumpang tindih.
Cek dengan spacingIssues() di src/scenes/delivery/spacing.ts (dev memberi peringatan konsol).
Struktur akhir 5 level: L1-3 tutorial tanpa kepingan/soket, L4-5 kepingan + soket. Di bawah setiap
jembatan '%' wajib hazard '^', bukan lantai padat.
Tulis hitungan anggaran tiap level di komentar di atas config.
```

## 9. Low-spec + HUD
File: `render.ts`, `corruption.ts`, `hud.ts`, `effects.ts`, `config.delivery.colors`
```
Kerjakan prompt 3 lama (efek per state, label state, Level 1/3, retakan prosedural), plus:
- HUD: jumlah kepingan (ikon), meter damage dengan zona 50-79, bagian "wasted" ditandai beda warna.
- Tujuan selalu terlihat di L1: "Break shards off the relic to open the way. Deliver it cracked (50-79)."
- Gambar relik di tas/punggung kurir (retak per state), batu altar '=', soket kosong/terisi,
  jembatan '%' (garis putus-putus saat tertutup, padat bergaya glitch saat aktif), segel '|'.
- effects.ts: dengarkan 'shard:gain' (serpihan + kilat), 'seal:open' (glitch singkat), 'relic:warning'.
Jembatan dan segel harus terbaca jelas di semua tier resolusi.
```

## 10. Audio + layar + lore
File: `systems/audio.ts`, `sounds.ts`, `screens.ts`, `menu.ts`, `config.delivery.texts`
```
Kerjakan sisa prompt 5 lama (SFX crack/accept/reject/shatter/glitch, iframe itch, halaman itch), plus:
- SFX: 'shard' (kepingan lepas), 'socket' (pasang), 'seal' (segel terbuka), peringatan.
- Lore di layar (Inggris, singkat): relik adalah jangkar dunia; segel hanya terbuka oleh kepingannya;
  altar membaca relik lewat retakan. Hook judul menunggu keputusan tim (usulan: "To save the relic,
  you must break it.").
- Fail karena hancur: "The relic shattered. The world collapsed." Ending: relik diterima dalam
  keadaan retak, dunia tetap sedikit low-spec.
Teks hint kontrol diganti: "A/D move · SPACE jump · E place shard · R restart · ESC menu".
```

---

# Fase 3: PIVOT 2, retak = kemampuan (mulai Minggu malam)

Desain: `RENCANA.md` bagian PIVOT 2. **Angka yang berlaku ada di `USULAN_PIVOT2.md`** (dipakai Kontrak 3).
Angka lama di RENCANA (`shardCost` 20, altar 50-79, `par` 60, celah 2,6 tile, dash di SHIFT) tidak berlaku lagi.

**Urutan:** prompt 11 (Kontrak 3) sudah masuk. Prompt 12-17 paralel, masing-masing di branch sendiri.
Prompt 14 (L4) butuh double jump dari prompt 12 untuk uji akhir; desain dan uji layout boleh mulai dulu
dengan angka jangkauan terukur di USULAN.

Awali prompt 12-17 dengan kalimat pembuka di atas, ditambah: "Baca bagian PIVOT 2 di RENCANA.md dan
USULAN_PIVOT2.md dulu. Kontrak 3 sudah ada: abilities.ts, run.ts, enemies.ts, DeliveryView.abilities|enemies|run."

## 11. Lead: Kontrak 3 (SUDAH DIKERJAKAN, branch `lead/contract-3`)

- Event baru:
  - `ability:unlock {id}`, `ability:use {id, x, y}`;
  - `enemy:hit {kind, add, x, y}`, `enemy:kill {kind, x, y}`;
  - `run:scar {scar, waste}`.
- `config.delivery` baru:
  - `abilities`: ambang 25/50/75 + tuning double jump dan dash;
  - `run`: `scarRate`, `minMargin`, `enemyMinMargin`, `endings`;
  - `enemies`: `touchAdd`, `invuln`, `echoEvery`, `echoMax`, `chars` e/f/s;
  - `tiles.oneWay|fragile|spring|mover` (`-` `c` `u` `m`);
  - per level `abilities` / `enemies` (false di L1-L3).
- Tipe dan input:
  - `DeliveryView.abilities|enemies|run`;
  - `MoveInput.dashPressed` (SHIFT ditekan; ikut tertunda saat CRITICAL).
- Sambungan di `index.ts`:
  - `stepAbilities` + `abilityTuning` sebelum fisika;
  - `unlockAbilities` dan `stepEnemies` setelah damage;
  - `enterLevel` saat level dimuat;
  - `clearLevel` + `run:scar` saat lanjut dari layar clear (R di layar clear tidak menghitung dua kali);
  - `run.ending` saat ending.
- Run dihitung untuk scar/ending bila dimulai dari L1 (PLAY, atau L1 di Level Select).
- Gameplay belum berubah: ketiga level clear di 75 seperti sebelumnya.

## 12. Lead: kemampuan + scar (P0)
File: `abilities.ts`, `run.ts`, `index.ts`
```
Isi abilities.ts sesuai komentar di file (angka di config.delivery.abilities):
- Double jump (damage >= 25): SPACE saat di udara dan coyote habis -> vy = -jumpSpeed x speedMul, sekali per
  lompatan; kembalikan jumpPressed false supaya tidak jadi jump buffer saat mendarat.
- Dash (damage >= 50): SHIFT ditekan saat di udara (dashPressed) -> dash.speed ke arah input/facing selama
  dash.time, gravitasi 0 lewat abilityTuning, sekali per lompatan. Di tanah SHIFT tetap sprint.
- Reset airJumps/dashUsed saat mendarat. Wall cling (75) = P2, biarkan.
Scar: simpan hasil clearLevel di next() dan kirim sebagai `carried` ke enterLevel level berikutnya. Damage awal
relik = run.scarStart, bukan terbuang. R mengulang level dengan scarStart yang sama.
Uji di level percobaan abilities: true: jangkauan harus cocok dengan USULAN (double jump 10 tile, tebing 5 tile;
lompat + dash 8 tile). Tambahan di index.ts hanya sambungan; logika di abilities.ts/run.ts (< ~200 baris).
```

## 13. Lead: musuh (P1)
File: `enemies.ts`
```
Isi enemies.ts sesuai komentar di file:
- Spawn dari map.spawns (karakter config.delivery.enemies.chars).
- Patroller bolak-balik dan berbalik di tepi; Drifter melayang bergelombang, mengejar pelan; Sentinel (opsional)
  menembak pulse lambat tiap 2 dtk.
- Sentuhan: hurt() +touchAdd terbuang, kurir terlempar, kebal invuln dtk. Musuh tidak bisa diinjak.
- Dash membunuh Patroller/Drifter (Sentinel tidak).
- Echo: satu Drifter dari tepi layar tiap relic.wasted melewati kelipatan echoEvery (maks echoMax).
Kembalikan EnemyEvent; index.ts sudah memancarkan 'enemy:hit' / 'enemy:kill'.
Level bermusuh: enemies: true dan maksimal 2 soket (margin >= 25, lihat USULAN bagian 3).
```

## 14. Level: tile baru + L4 (P0) dan L5 (P1)
File: `level.ts`, `surfaces.ts`, `movers.ts` (baru), `spacing.ts`, `seals.ts`, `config.delivery.levels`
```
Tile baru (karakter di config.delivery.tiles), logika di movers.ts:
- '-' satu arah (padat hanya dari atas), 'c' rapuh (runtuh 0,5 dtk setelah diinjak, kembali 3 dtk),
  'u' pegas, 'm' bergerak.
- Satu arah butuh kait di systems/platformer.ts (milik Lead): minta lewat Lead, jangan ubah sendiri.
- spacing.ts mengenali tile baru.
L4 (P0): abilities: true, 2 soket (par 50).
- Banting pertama membuka double jump. Gerbang double jump sesudahnya: celah 8-10 tile atau tebing 4-5 tile
  (terukur: lompat biasa 6 tile ke samping, 3 tile ke atas).
- Setelah kemampuan terbuka, jangan pakai jembatan kecuali lebar >= 11 tile; pakai segel '|' setinggi
  langit-langit atau trapdoor.
- Uji tiga jalur: hemat, normal, rakus (banting ekstra). Jalur rakus harus memberi sesuatu, misalnya jalan
  pintas opsional yang butuh kemampuan berikutnya.
L5 (P1): + dash (celah 11-13 tile atau koridor rendah), satu arah + pegas.
Aturan tetap: maksimal tiga mekanik per level, jembatan minimal 8 tile, uji lompatan pintas seperti PR #27.
```

## 15. Low-spec + HUD
File: `hud.ts`, `render.ts`, file HUD baru (mis. `hudAbilities.ts`; `hud.ts` sudah 221 baris)
```
- Meter damage: tanda di 25/50/75 dengan ikon kemampuan (gIcon dari artGemini: double_jump, dash, wall_cling).
  Ikon menyala bila v.abilities.active berisi id-nya; tampil hanya bila v.abilities.enabled.
- Tampilkan par (v.run.par) dan scar awal (v.run.scarStart) di meter, warnanya beda dari wasted.
- Pesan singkat saat 'ability:unlock' ("DOUBLE JUMP" / "DASH"), teks Inggris di config.delivery.texts.
- Gambar musuh dari v.enemies (prosedural dulu; sprite lewat prompt 17).
- Retakan relik lebih parah bila scar awal tinggi.
```

## 16. Audio + layar
File: `screens.ts`, `sounds.ts`, `config.delivery.texts`
```
- Tiga ending dari v.run.ending: 'mended' | 'scarred' | 'dust'. null = run tidak dihitung (mulai dari L2/L3),
  pakai ending lama. Teks Inggris di config.delivery.texts.
- Layar ending menampilkan total banting (v.run.slams), total waste (v.run.waste), dan total scar (v.run.scars).
- Suara untuk 'ability:unlock', 'ability:use' (double jump, dash), 'enemy:hit', 'enemy:kill', 'run:scar'.
- Ikuti aturan audio di AGENTS (D minor, tanpa square/sawtooth untuk delivery).
```

## 17. Art
File: `art.ts`, `artGemini.ts`
```
- Pasang sprite musuh (gSprite 'enemies': e_patroller, e_drifter, e_sentinel) untuk v.enemies, dan ikon
  kemampuan untuk HUD.
- Tile baru '-', 'c', 'u', 'm' setelah prompt 14 menambahkannya.
```
