# Aset gambar Fragile Delivery

Sprite dunia, relik, altar, dan latar berasal dari paket aset online; kredit dan lisensi lengkap di
[CREDITS.md](CREDITS.md). Kurir (`courier.png`) adalah sprite lama buatan tim (dibantu AI), bukan dari paket.

## Membangun ulang

Paket asli tidak disimpan di repo. Unduh keduanya dari tautan di CREDITS.md, ekstrak, lalu:

```
python art/tools/build_online_art.py --hf "<folder Legacy-Fantasy - High Forest 2.3>" --items "<folder 32 Animated Fantasy Magic Items ...>"
```

Butuh Pillow. Hasil ditulis ke `art/export/` dan dimuat oleh `src/scenes/delivery/art.ts`.

## Isi art/export

Dunia mengikuti contoh peta High Forest: 1 px paket = 2 px game (1 tile paket 16 px = 1 tile game 30 px),
warna asli paket. Item Magic Items (relik, soket, prasasti altar) dan altar memakai 1:1.

| File | Frame | Isi |
|---|---|---|
| `tiles.png` | 18 x 30x30 | 0 grass_top, 1 grass_left, 2 grass_right, 3 grass_single, 4 dirt, 5 dirt_left, 6 dirt_right, 7 dirt_bottom, 8 dirt_alt, 9 altar_stone `=`, 10 foam `~`, 11 hazard `^`, 12 socket_empty `o`, 13 socket_filled `O` (cadangan; soket kini `socket.png`), 14 bridge_closed `%`, 15 bridge_open `&`, 16 seal_closed `|` (bata berlumut + rune), 17 seal_open `:`, 18 seal_plain (bata tanpa rune, baris ganjil) |
| `courier.png` | 15 x 16x16 (digambar 2x) | idle 0-3, run 4-9, jump 10, fall 11, land 12, hurt 13-14; hadap kanan. Tidak dibangun ulang oleh skrip |
| `decor.png` | 11 x 64x64 | 0 lavender, 1 bunga biru tinggi, 2 bunga biru pendek, 3 ekor kucing, 4 rumpun ekor kucing, 5 pakis, 6 rumput, 7-8 jamur kecil, 9-10 batu lumut. Ditempatkan otomatis oleh `drawDecorArt` di tanah datar, menjauh dari objek gameplay |
| `socket.png` | 10 x 48x48 | ancient idol (Magic Items): 0 kosong (bola dan mata redup), 1-9 terisi (animasi asli); rata bawah tile soket |
| `grass_front.png` | 4 x 30x14 | ujung rumput tile 0-3, digambar setelah kurir 7 px di atas permukaan (kaki tertutup rumput; collider tetap di tepi tile, sejajar jembatan) |
| `relic.png` | 6 x 24x24 | pristine 0-1, chipped 2, cracked 3, critical 4, shattered 5 |
| `relic_big.png` | 48x48 | relik untuk layar judul |
| `altar.png` | 4 x 132x104 | idle, scan, accept, reject; alas = dasar zona R |
| `bg_flat.png` | 480x270 | langit + pinus berlapis + pinus besar + batang pohon raksasa + semak, digambar 2x ke 960x540 |

## Sprite Gemini (aset AI) — `python art/tools/clean_raw.py`

Bersihkan `art/raw/raw (1..6).jpg` sesuai `art/raw/cuts.json`; tulis sheet + `gemini_atlas.json` + `art/raw/contact.png`.
Pitch keluaran = kelipatan bulat pitch asli Gemini supaya kepadatan piksel semua aset sama (1 art px = 1 px layar).
`python art/tools/clean_raw.py --measure` mengukur pitch tiap raw. Butuh Pillow + numpy (alat saja).

| File | Frame | Isi |
|---|---|---|
| `courier_full.png` (cadangan; kurir yang dipakai `courier.png`) | 16 x 54x48, kaki di (27, 46) | idle0-3, run0-3 (run3 = pose berdiri, tidak dipakai), jump0-3, land, place, hurt, stumble |
| `relic_states.png` | 6 x 50x74 | relik bercawan: pristine, berkilau, chipped, cracked, critical, shattered |
| `relic_crystal.png` | 5 x 22x20 | kristal saja (punggung kurir): pristine, berkilau, chipped, cracked, critical |
| `level_objects.png` | rapat, rect di atlas | ground, roots, brick, altarstone `=`, moss `~`, redcrystal `^`, bridge, bridge_ghost, seal_closed, seal_open, socket_empty, socket_filled, oneway, fragile, spring, mover, shard, hangmoss |
| `enemies.png` | 12 x 38x35 | patroller, drifter (Echo), sentinel x 4 frame (belum dipasang) |
| `icons.png` | 6 x 26x23 | double_jump, dash, wall_cling (belum dipasang), shard, relic_life (HUD), warning |
| `parallax_far/mid/near.png` | 478x78-81 | latar 3 lapis, digambar 2x (lapis dekat 75% opasitas) |
