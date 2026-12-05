# Aset pixel-art Fragile Delivery

Gaya: hutan fantasi saat senja (langit ungu-pink berbulan dan berbintang, pulau melayang, kastil,
jamur bercahaya, kristal), pixel-art outline gelap terinspirasi Sunny Land. Semua dibuat ulang dari nol (bukan salinan sprite Sunny Land).

**Catatan aturan:** aset ini digambar oleh AI (Claude) lewat script Lua Aseprite. Panitia melarang aset
visual AI untuk build final (lihat `RENCANA.md` bagian 1 nomor 2). Tim memutuskan menanggung risikonya.

## Regenerasi

```
G:\aseprite\build\bin\aseprite.exe -b --script-param root=. --script art/tools/build_art.lua
G:\aseprite\build\bin\aseprite.exe -b --script-param root=. --script art/tools/preview.lua
```

`build_art.lua` menimpa `art/src/*.aseprite` dan `art/export/*`. Bila sudah mengedit manual di Aseprite,
ekspor ulang dari Aseprite (File > Export Sprite Sheet), jangan jalankan script lagi.

## Skala

1 px art = **2 px game** (gambar dengan `imageSmoothingEnabled = false`). Tile art 15 = tile game 30.

| File | Ukuran frame (art px) | Isi / tag |
|---|---|---|
| `courier.png` | 16x16, 15 frame horizontal | `idle` 1-4, `run` 5-10, `jump` 11, `fall` 12, `land` 13, `hurt` 14-15. Hadap kanan (flip untuk kiri). Kaki di baris 15 |
| `relic.png` | 13x13, 6 frame | `pristine` 1-2 (kilau), `chipped` 3, `cracked` 4, `critical` 5, `shattered` 6 |
| `shard_icon.png` | 7x9, 2 frame | `full`, `empty` (HUD) |
| `altar.png` | 64x56, 10 frame | `idle` 1-2 (ungu), `scan` 3-6 (biru, sorot turun), `accept` 7-8 (hijau), `reject` 9-10 (merah). Alas = dasar zona R, tengah = tengah zona |
| `tiles.png` | 15x15, 18 tile | lihat urutan di bawah |
| `bg_sky.png`, `bg_far.png`, `bg_mid.png` | 480x270 | layer parallax (langit+awan, gunung+reruntuhan, pohon); `bg_flat.png` gabungannya |

Durasi frame dan tag ada di `*.json` (format JSON array Aseprite).

### Urutan tile (indeks x 15)

0 `grass_top` · 1 `grass_left` · 2 `grass_right` · 3 `grass_single` · 4 `dirt` · 5 `dirt_left` ·
6 `dirt_right` · 7 `dirt_bottom` · 8 `dirt_alt` · 9 `altar_stone` (`=`) · 10 `foam` (`~`) · 11 `hazard` (`^`) ·
12 `socket_empty` (`o`) · 13 `socket_filled` (`O`) · 14 `bridge_closed` (`%`) · 15 `bridge_open` (`&`) ·
16 `seal_closed` (`|`) · 17 `seal_open` (`:`)

Autotile `#` (lihat `tileFor` di `tools/preview.lua`): udara di atas -> grass (left/right/single menurut
tetangga samping), udara di samping -> dirt_left/right, udara di bawah -> dirt_bottom, sisanya dirt/dirt_alt.
