# Kredit aset visual

Sebagian gambar dunia berasal dari dua paket aset online di bawah. **Digambar tim di Piskel (piskelapp.com):**
kurir (`courier.png`, 15 frame 16x16: idle 0-1, lari 2-7, lompat 8-9, jatuh 10-11, mendarat 12, kena 13-14),
semua musuh (`skeleton.png`, `demon.png`, `fireball.png`, `turtle.png`, `ghost.png`, `eye.png`), duri
(`crystals.png`), segel (`rune_wall.png`), soket (`stone_socket.png`), relik (`crystal_relic.png`), batu altar (`shard_altar.png`), altar (`portal.png`), dan latar (`forest_bg.png`, `swamp_bg.png`,
`ferns_fg.png`). Rincian per file di tabel di bawah.
Kurir bertudung lama (skrip Aseprite dengan bantuan AI) sudah diganti pada 6 Des. File di `art/export/` adalah **hasil olahan** (dipotong, disusun ulang, sebagian diwarnai
ulang) oleh `art/tools/build_online_art.py`; paket aslinya tidak disimpan di repo.
UI (panel, tombol, pembatas, sudut layar) memakai sheet pixel-art `art/export/forest_sheet.png`
(dipotong oleh `src/systems/uiArt.ts`); teks, gulungan perkamen, dan lapisan gelap tetap digambar
lewat kode (`src/systems/fantasy.ts`). Kredit audio ada di `public/sfx/CREDITS.md`.

## Legacy Fantasy - High Forest (v2.3)

- **Pembuat:** Anokolisa
- **Sumber:** https://anokolisa.itch.io/sidescroller-pixelart-sprites-asset-pack-forest-16x16
- **Lisensi:** syarat pembuat (Terms.pdf di halaman itch): boleh dipakai untuk proyek apa pun termasuk
  komersial, boleh diubah; kredit tidak wajib tetapi dihargai; aset tidak boleh dijual sebagai
  produk akhir.
- **Dipakai untuk:** tile tanah berumput dan batu, bata reruntuhan (batu altar `=` diwarnai oranye, dinding segel `|` diterangkan),
  papan kayu (jembatan `%`), jamur merah (hazard `^`), batu tegak dan rune
  (altar), dekorasi (lavender, bunga biru, ekor kucing, pakis, rumput, jamur, batu lumut), langit,
  barisan pinus, pinus besar (Green-Tree), batang pohon raksasa, dan semak.

## 32 Animated Fantasy Magic Items – 48x48 Pixel Art Pack

- **Pembuat:** JedimeisterX / Pixel-Deck.com
- **Sumber:** https://pixel-deck.com/game-assets/32-animated-fantasy-magic-items-3YfMq0q4zCq-a6
- **Lisensi:** "Free for Commercial Use" (README di dalam paket): boleh untuk game jam, game browser,
  dan komersial, boleh diubah; tidak boleh mengedarkan ulang atau menjual file aslinya;
  kredit dihargai.
- **Kredit yang disarankan pembuat:** *Pixel Art Assets by JedimeisterX / Pixel-Deck.com*
- **Dipakai untuk:** magic crystal (relik dan kepingan, dengan retakan tambahan per state),
  ancient idol (soket; versi kosong diredupkan), mystic rune tablet dan crystal ball (altar, rune diwarnai per keadaan).

## forest_sheet.png (UI Fragile Delivery)

- **Pembuat:** tim (atas permintaan), lewat skrip Aseprite `art/tools/forest_sheet_ref.lua` yang
  ditulis dengan bantuan AI (Claude) dari gambar referensi `art/reference.jpg` — sama seperti
  catatan untuk `courier.png`.
- **Catatan:** statusnya sama seperti `courier.png` (aset hasil skrip berbantuan AI, bukan paket
  pihak ketiga). Perhatikan aturan panitia soal aset visual AI di `RENCANA.md` (keputusan nomor 2)
  sebelum aset ini dianggap final.
- **Dipakai untuk:** bingkai panel (`woodPanel`), tombol (`stonePanel`), pembatas sulur
  (`vineBorder`), ornamen sudut layar (`cornerOrnament`), dan sulur menjuntai
  (`world.hangingMoss`) — semuanya lewat `src/systems/uiArt.ts`. Koordinat potongan ada di
  `art/export/forest_sheet.json`.

## Sprite Gemini (ASET AI) — reskin art/full-reskin

- **Alat:** Google Gemini (pembuat gambar), 6 Des 2026, dari prompt `PROMPT_GEMINI_SPRITES.md` dengan
  referensi `art/export/forest_sheet_bg.png` dan `art/reference.jpg`.
- **File mentah:** `art/raw/raw (1..6).jpg` (disimpan sebagai jejak asal). Dibersihkan oleh
  `art/tools/clean_raw.py` dengan daftar potong `art/raw/cuts.json` (pitch piksel diukur per gambar,
  downsample warna modus, latar magenta dibuang, palet dikunci ke forest_sheet + 16 warna, outline).
  Lembar kontak hasil: `art/raw/contact.png`.
- **Keluaran (semua aset AI):** `courier_full.png`, `relic_states.png`, `relic_crystal.png`,
  `level_objects.png`, `enemies.png`, `icons.png`, `parallax_far/mid/near.png`, atlas
  `gemini_atlas.json`. Dipasang lewat `src/scenes/delivery/artGemini.ts`.
- **Dipakai di game:** kristal relik (dipegang/di atas kepala), relik bercawan (judul,
  almanac, layar gagal), batu altar `=`, lumut `~`, kristal merah `^`, jembatan `%` (terbuka + hantu),
  segel `|` (prasasti rune / pintu terbelah), lumut gantung, latar parallax, ikon kepingan dan nyawa
  relik di HUD, ikon almanac. Musuh dan ikon kemampuan Pivot 2 baru diekspor, belum dipasang.
- **Status:** aset AI. Panitia melarang AI untuk aset visual final (`RENCANA.md` keputusan no. 2);
  butuh persetujuan peran Art (#4) sebelum dianggap final.

## Ringkasan: mana aset AI, mana paket online

| Aset | Asal |
|---|---|
| Tile tanah/rumput, dekor High Forest, `bg_flat.png` (cadangan) | Paket online: Anokolisa |
| Soket ancient idol, `relic.png`/`relic_big.png`/`altar.png` (cadangan) | Paket online: JedimeisterX |
| Semua file Gemini di atas | **AI (Gemini)** |
| `forest_sheet.png` (UI, portal altar, dekor jamur/tiang rune/akar/dolmen) | **Skrip berbantuan AI (Claude)** |
| `courier.png` (kurir yang dipakai; `courier_full.png` Gemini hanya cadangan) | Tim (Piskel) |
| `skeleton.png` (musuh skeleton L2, 12 frame 16x16: diam, jalan, tusuk, rubuh) | Tim (Piskel) |
| `demon.png` (musuh demon L3, 12 frame 16x16: diam, jalan, semburan api, rubuh) | Tim (Piskel) |
| `fireball.png` (bola api demon, 8 frame 8x8: terbang, ledak) | Tim (Piskel) |
| `turtle.png` (kura-kura batu L4, 15 frame 16x16: diam, jalan, masuk cangkang, berguling, keluar, kilat, retak, puing) | Tim (Piskel) |
| `ghost.png` (hantu L5, 12 frame 16x16: melayang, aura, menerjang, kilat, memudar) | Tim (Piskel) |
| `eye.png` (mata laser L5, 9 frame 16x16: diam, cincin peringatan, laser, kilat, retak) | Tim (Piskel) |
| `crystals.png` (duri `^` = gugus kristal merah, 2 frame 32x32 berkilau) | Tim (Piskel) |
| `forest_bg.png`, `swamp_bg.png`, `ferns_fg.png` (latar 3 lapis yang dipakai; `parallax_*` Gemini dan `bg_flat.png` hanya cadangan) | Tim (Piskel) |
| `rune_wall.png` (segel `|` = tiang rune 32x256), `portal.png` (altar = portal 8 frame 32x48) | Tim (Piskel) |
| `stone_socket.png` (soket = patung batu 10 frame 32x32: kosong, tanda, pemasangan, aktif; `socket.png` lama hanya cadangan) | Tim (Piskel) |
| `crystal_relic.png` (relik 6 frame 16x16: utuh, kilau, retak, retak parah, pecah; `relic.png` lama hanya cadangan) | Tim (Piskel) |
| `shard_altar.png` (batu altar `=` = tugu dengan kepingan melayang, 8 frame 32x48) | Tim (Piskel) |

## Teks kredit untuk halaman itch.io / layar game

```
Courier, relic, enemies, crystals, rune seals, sockets, shard altars, portal, and backgrounds: drawn by the team in Piskel
Art: "Legacy Fantasy - High Forest" by Anokolisa (anokolisa.itch.io)
Pixel Art Assets by JedimeisterX / Pixel-Deck.com ("32 Animated Fantasy Magic Items")
Audio: see public/sfx/CREDITS.md
```
