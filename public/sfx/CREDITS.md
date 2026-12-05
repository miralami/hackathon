# Audio — Fragile Delivery

Kunci nada: **D minor / D Dorian** (D3 = 146,83 Hz). Semua nada yang terdengar bernada
(bell, choir, sub, taiko, pad musik) berada di kunci ini, jadi SFX dan musik bisa berbunyi
bersamaan tanpa tabrakan.

Karakter: relik kuno yang rapuh — bell logam, kristal, batu menggeser, gong jauh, sub-bass,
choir pad, ekor hall. Tidak ada square/sawtooth 8-bit, laser, atau arpeggio synthwave di
jalur relik. (Sisa SFX demo arena `shoot/explode/twist/dash/boss` sengaja tidak disentuh.)

## Sumber CC0 (freesound.org, filter lisensi "Creative Commons 0")

| Berkas | Judul | Pembuat | URL |
|---|---|---|---|
| 221528 | Glass Break | unfa | https://freesound.org/s/221528/ |
| 418194 | Hard Glass Impact | deleted_user_3656686 | https://freesound.org/s/418194/ |
| 203381 | glass_shard_bounce_4 | C_Rogers | https://freesound.org/s/203381/ |
| 813162 | Bell ding / Misc metallic ding | DavidKroft | https://freesound.org/s/813162/ |
| 735855 | French gong 2 | Logicogonist | https://freesound.org/s/735855/ |
| 245881 | gong whirl distant 2 | thma | https://freesound.org/s/245881/ |
| 667284 | Stone Scrape | alegemaate | https://freesound.org/s/667284/ |
| 583064 | FX SaSc Heavy Impact Stone Glass Tiles | Profispiesser | https://freesound.org/s/583064/ |
| 435293 | Cloth Rustle 6 | zazz.sound.design | https://freesound.org/s/435293/ |
| 464520 | Footsteps_Stone | Galbenshire | https://freesound.org/s/464520/ |
| 612645 | Slow Time Winter Temple Atmo / Dark Drone Cinematic | szegvari | https://freesound.org/s/612645/ |
| 678382 | big airy choir pad | msx2plus | https://freesound.org/s/678382/ |

Semua CC0 1.0 Universal: boleh dipakai komersial tanpa atribusi. Berkas mentah disimpan di
`audio-src/src/` supaya bisa diolah ulang. Tidak ada sampel AI generatif, tidak ada lisensi NC/ND.

## Perlakuan (semua di REAPER, proyek: `audio-src/fragile-delivery-sfx.rpp`)

Potongan mentah **tidak** dipakai langsung. Tiap SFX = potong jendela, geser nada ke D bila
bernada, sama-ratakan level, lalu dijumlahkan dengan lapisan sintesis (bell harmonik
1 / 2,76 / 5,4 / 8,93, sub boom 82 → 32 Hz, choir D, taiko) dan diberi **ReaVerbate** hall
(Room size 0,9 · Dampening 0,4 · Width 1 hanya untuk 4 SFX stereo). Master diturunkan −8 dB
saat render supaya tidak ada clipping, lalu tiap berkas dinormalkan ke puncak −3 dBFS dengan
fade 5 ms.

| SFX | Dipakai untuk | Isi | Kanal | Durasi |
|---|---|---|---|---|
| `ui` | hover/klik menu | batu diketuk + denting bell, kering | mono | 0,20 s |
| `step` | (cadangan) langkah | footstep batu | mono | 0,24 s |
| `land` | mendarat | thud batu + sub | mono | 0,52 s |
| `jump` | lompat | kain + langkah ringan | mono | 0,40 s |
| `pickup` | (cadangan) ambil relik | kain + bell D5 | mono | 0,80 s |
| `shard` | kepingan lepas (banting) | pecahan kaca + bell D6 | mono | 0,80 s |
| `crack1..3` | relik retak | tiga variasi benturan kaca (pitch −2/0/+2) | mono | 0,40–0,52 s |
| `hit` | benturan ringan | batu + kaca + sub | mono | 0,57 s |
| `hurt` | (cadangan) tertolak | gong turun −5 semitone | mono | 1,55 s |
| `socket` | pasang kepingan | batu menggeser + bell D4 | mono | 1,20 s |
| `seal` | segel/jembatan terbuka | geseran batu + gong jauh + sub + bell | **stereo** | 2,50 s |
| `warning` | relik hampir tidak cukup | gong jauh −9 + taiko | mono | 1,70 s |
| `scan` | pemindai menerima | swell udara + bell D5 | mono | 1,50 s |
| `glitch` | relik berubah keadaan | bitcrush + stutter (satu-satunya glitch digital) | mono | 0,36 s |
| `accept` | diterima | bell D5 + A4 + choir D | **stereo** | 2,60 s |
| `reject` | ditolak | dua gong turun + sub | mono | 1,95 s |
| `shatter` | relik pecah | kaca pecah + sub + benturan | **stereo** | 2,10 s |
| `fail` | banner gagal | gong rendah + sub panjang | mono | 2,60 s |
| `clear` | level terakhir selesai | akor bell D + choir + shimmer | **stereo** | 2,95 s |
| `ambient` | musik latar | drone kuil + pad choir + bel jarang, loop 40 dtk | **stereo** | 40 s |

`accept` + `clear` dan `shatter` + `fail` memang boleh tumpang tindih (dua lapis: transient +
badan) — level sudah dijaga di `src/systems/audio.ts`.

## Ukuran

Total `public/sfx` **604 KB** (batas 2 MB). Semua SFX di bawah 150 KB per berkas; satu-satunya
yang lebih besar adalah `ambient.ogg` (musik, 40 dtk, stereo, ~277 KB) karena batas 150 KB
ditujukan untuk SFX. Format Ogg Vorbis 44,1 kHz.

## Membangun ulang

```powershell
node tools/audio/make-audio.mjs   # potong CC0 + sintesis layer -> audio-src/layers, tulis .rpp
# buka audio-src/fragile-delivery-sfx.rpp di REAPER, render tiap region ke audio-src/render/
node tools/audio/encode.mjs       # normalkan -3 dBFS, fade 5 ms, mono/stereo, -> public/sfx/*.ogg
```

`audio-src/layers/` dan `audio-src/render/` tidak masuk git (bisa dibuat ulang).
`tools/audio/reaper-dismiss.ps1` hanya alat bantu bila REAPER menahan dialog modal saat
bridge MCP dipakai.

## Cadangan bila sampel gagal dimuat

`src/systems/audio.ts` tetap bersuara walau `public/sfx/*.ogg` gagal diunduh: sine/triangle
dengan harmonik bell (1 / 2,76 / 5,4), envelope panjang, gong dua partial, pad choir D minor,
dan feedback delay 0,26 dtk sebagai gema — tanpa square/sawtooth. Musik cadangan berupa drone
D/A dengan LFO pelan, bukan arpeggio.
