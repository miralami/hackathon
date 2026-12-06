# Prompt generator sprite (Gemini) untuk Fragile Delivery

Tujuannya melengkapi `art/export/forest_sheet.png`: frame animasi yang kurang dan sprite baru
yang dibutuhkan game. Satu permintaan = satu sheet. Prompt ditulis dalam bahasa Inggris karena
generator gambar lebih patuh begitu.

## Cara pakai

1. Lampirkan **dua gambar referensi** di setiap permintaan: `art/export/forest_sheet_bg.png`
   (perbesar dulu 4x nearest-neighbor supaya pikselnya terlihat) dan `art/reference.jpg`.
2. Tempel **STYLE BLOCK** di bawah, lalu satu **SHEET PROMPT**.
3. Generate 2 sampai 4 kali, pilih yang paling konsisten dengan kurir/aset lama.
4. Bersihkan hasilnya (lihat bagian "Pembersihan") sebelum masuk `art/export/`.

**Peringatan aturan panitia:** `RENCANA.md` (keputusan no. 2) mencatat panitia melarang AI untuk
aset visual final. Semua hasil Gemini berstatus aset AI. Putuskan bersama pemegang peran Art
dan catat di `art/CREDITS.md`.

---

## STYLE BLOCK (selalu ditempel pertama)

```
You are making game sprites that must match the two attached reference images exactly in style.
Style: 16-bit fantasy forest pixel art, side view, light from the top-left.
- Chunky pixel art: every art pixel is a crisp square block of identical size, laid on a strict grid.
  No anti-aliasing, no blur, no gradients, no soft shadows, no painterly texture, no 3D render look.
- A 1-pixel dark outline (#11131A) around every object silhouette.
- Each material uses a small ramp of 4-5 flat colors (dark, shadow, mid, light, highlight),
  hue-shifted like the references: mossy greens, grey-blue stone, warm brown wood and bark,
  glowing cyan runes, blue crystal, red crystal, purple portal light, gold trim.
- Glows are drawn as 2-3 flat bands of lighter color around the light source, not soft airbrush.
- Background: one flat solid color, pure magenta #FF00FF, everywhere that is not the sprite.
  No ground, no shadow on the background, no scenery, no text, no labels, no frame numbers,
  no grid lines, no watermark.
- Keep every sprite fully inside its cell with at least 2 art pixels of empty margin.
- Same scale, same proportions and same palette across all cells of the sheet.
```

---

## SHEET PROMPT 1: animasi kurir (paling penting)

Hasil dipakai menggantikan frame `courier` (sel 40x48 art pixel, kaki di (20, 46)).

```
Character: the courier from the reference sheet, row 1. Chibi proportions (head about one third
of the height), big spiky teal-green hair, teal eyes, red scarf and a long red cape, green tunic
with a brown belt and small gold buckle, dark blue trousers, brown boots and brown wrist bracers.
He always faces RIGHT. A small leather bag strap crosses his chest.

Make a sprite sheet: 4 columns x 4 rows of equal cells, each cell 40 art pixels wide and
48 art pixels tall, drawn at 8x scale (each cell 320x384 image pixels, whole image 1280x1536).
Feet always touch the same baseline 2 art pixels above the bottom of the cell (except airborne frames).

Row 1 - IDLE (4 frames): standing, gentle breathing; chest and hair rise 1 pixel on frames 2-3,
        cape sways slightly.
Row 2 - RUN (4 frames): classic 4-frame run cycle (contact, down, passing, up), body leaning
        forward, arms swinging, cape and scarf flowing behind to the left.
Row 3 - JUMP/AIR (4 frames): crouch before jump, jump up (arms up, cape below), apex (legs tucked),
        falling (arms out, cape flipped up above).
Row 4 - ACTION (4 frames): landing squash, kneeling and placing a small glowing blue crystal on the
        ground with the right hand, hurt pose (flinching back, eyes shut), stumble/near-fall.
```

## SHEET PROMPT 2: relik di punggung, 5 tingkat kerusakan

Menggantikan `relic.png` (24x24 per frame, 5 state).

```
Object: a small sacred blue crystal relic in a simple gold-and-stone cradle, like the floating blue
crystal on the pedestal in the reference sheet. Make 1 row of 6 equal cells, each 24x24 art pixels,
drawn at 12x scale (each cell 288x288 image pixels).
Cell 1: pristine, bright and clean with a small highlight glint.
Cell 2: pristine with a stronger sparkle (second idle frame).
Cell 3: chipped - one small chip missing at the top edge, glow slightly weaker.
Cell 4: cracked - a clear dark crack line from top to middle, glow flickering, dimmer blue.
Cell 5: critical - many cracks, pieces about to fall off, faint red light leaking from the cracks.
Cell 6: shattered - only the cradle with 4-5 small crystal fragments, no glow.
```

## SHEET PROMPT 3: tile dan objek level (ukuran tile 30x30)

```
Make a tileset for a side-view platformer, 6 columns x 3 rows of equal cells, each cell
30x30 art pixels, drawn at 8x scale (each cell 240x240 image pixels). Tiles must be seamless
with their left/right neighbours where noted.

Row 1: grass-topped mossy ground (seamless left/right) | dirt with roots (seamless all sides) |
       grey-blue stone brick (seamless) | ALTAR STONE: a carved stone block with a glowing purple
       rune, a crystal shard sticking out of it | SOFT MOSS cushion (thick bouncy moss, seamless
       left/right) | HAZARD: cluster of sharp red crystal spikes on the ground (like the red
       crystals in the reference, smaller)
Row 2: wooden plank bridge segment with vines below (seamless left/right) | same bridge segment
       but broken and transparent-ghostly (closed/inactive state) | SEAL wall block: stone with a
       glowing cyan rune, closed | SEAL wall block opened: same stone with the rune dark and a
       gap | SOCKET empty: small stone pedestal with an empty hole on top | SOCKET filled: same
       pedestal with a small glowing blue crystal inside
Row 3: ONE-WAY platform: thin wooden ledge (seamless left/right) | FRAGILE block: cracked sandstone
       about to crumble | SPRING: a mushroom cap trampoline, bright cyan | MOVING platform: stone
       slab with gold corner trim | small CRYSTAL SHARD pickup (glowing blue) | small hanging vine
```

## SHEET PROMPT 4: musuh (Pivot 2)

```
Make 3 forest enemies matching the reference style, 4 columns x 3 rows of cells, each cell
40x40 art pixels at 8x scale (320x320 image pixels per cell). All face RIGHT.

Row 1 - PATROLLER (walk cycle, 4 frames): a stocky moss-covered stone beetle golem with a cyan rune
        on its back, walks left and right on the ground.
Row 2 - DRIFTER / ECHO (float cycle, 4 frames): a ghostly translucent echo of the courier made of
        purple portal light, cape trailing, no feet, hovering; faint purple banded glow.
Row 3 - SENTINEL (idle, charge, fire, cooldown): a floating carved stone eye/totem with a glowing
        red crystal core; charge frames show the core brightening, fire frame shows a short beam.
```

## SHEET PROMPT 5: ikon kemampuan dan HUD

```
Make 1 row of 6 HUD icons, each cell 24x24 art pixels at 12x scale (288x288 per cell), each icon on
a small dark stone round badge with a thin gold rim:
double jump (two stacked upward chevrons with a small wing) | dash (speed lines and a boot) |
wall cling (a hand gripping a mossy wall) | crystal shard counter (a small blue shard) |
relic health (the blue relic crystal) | warning (a red cracked crystal).
```

## SHEET PROMPT 6: latar parallax (opsional)

```
Make a parallax forest background, 480x270 art pixels drawn at 4x (1920x1080 image), 3 separate
horizontal layers stacked vertically in the image, each 480x90 art pixels, seamless left/right:
far layer: misty dark blue-teal distant tree silhouettes and faint ruin towers |
mid layer: dark green tree trunks, hanging moss, a few glowing cyan mushrooms |
near layer: dark foliage and roots silhouettes at the bottom edge.
Dark, low contrast, so gameplay sprites stay readable on top. Background magenta between layers.
```

---

## Pembersihan (wajib sebelum dipakai)

Generator tidak pernah membuat grid piksel yang benar-benar rapi. Setiap hasil perlu:

1. **Potong per sel** sesuai grid di prompt.
2. **Perkecil ke ukuran art pixel** (misalnya sel 320x384 -> 40x48) dengan nearest-neighbor,
   atau lebih baik: ambil warna modus tiap blok 8x8.
3. **Hapus magenta** jadi transparan (toleransi sekitar 60 per kanal, karena tepinya sering kotor).
4. **Kunci palet** ke warna `forest_sheet.png` (ganti tiap piksel ke warna terdekat di palet itu),
   supaya semua sprite serasi.
5. **Cek di Aseprite**: rapikan outline yang bolong, samakan baseline kaki antar-frame, hapus
   piksel yatim.
6. Simpan ke `art/export/` dengan nama jelas (`courier_full.png`, `relic_states.png`,
   `tiles_forest.png`, `enemies.png`, `icons.png`), lalu tambahkan rect-nya ke JSON atlas.

Langkah 1 sampai 4 bisa dibuat sebagai skrip Python kecil di `art/tools/`.
