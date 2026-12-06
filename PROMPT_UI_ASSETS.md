# Prompt: ganti UI ke aset forest_sheet

Tempel blok di bawah ke sesi Claude Code (branch sendiri, misalnya `ui/forest-sheet`).

```
Baca AGENTS.md, art/CREDITS.md, dan art/export/forest_sheet.json dulu.

Tugas: ganti tampilan UI Fragile Delivery yang sekarang digambar prosedural (src/systems/fantasy.ts
dan src/systems/fantasyDeco.ts) dengan aset pixel-art baru di art/export/forest_sheet.png.
Koordinat potongan tiap aset ada di art/export/forest_sheet.json (rect [x, y, w, h] dalam piksel
sheet 1:1, latar transparan). Jangan menggambar ulang aset dan jangan mengubah PNG-nya.

Aturan gambar:
- Koordinat game 960x540, sheet 1:1 digambar skala 2 (sama seperti latar 480x270 di art.ts).
  Selalu ctx.imageSmoothingEnabled = false dan posisi dibulatkan, supaya piksel tetap tajam.
- Muat gambar dengan pola yang sama seperti src/scenes/delivery/art.ts: import URL dari
  '../../art/export/forest_sheet.png', new Image(), cek ready (complete && naturalWidth > 0).
  Bila gambar belum termuat, fungsi lama yang prosedural tetap dipakai sebagai cadangan.
  Jangan menghapus kode prosedural lama.
- Taruh pemuat + helper potong (drawPart, nine-slice, three-slice) di file baru
  src/systems/uiArt.ts (di bawah ~200 baris). fantasy.ts cukup memanggil helper itu di awal
  setiap fungsi: "if (uiArt.xxx(...)) return".
- Signature fungsi publik di fantasy.ts dan fantasyDeco.ts TIDAK berubah, jadi menu.ts,
  levelselect.ts, almanac.ts, backdrop.ts, hud.ts, dan screens.ts tidak perlu disentuh.

Pemetaan aset (nama = kunci di forest_sheet.json, grup "ui" kecuali disebut lain):
1. frame(ctx, x, y, w, h, alpha, gem) -> woodPanel sebagai 9-slice (inset "slice").
   Permata emas di sisi kiri/kanan ada di kolom tepi, jadi bila h jauh lebih tinggi dari 88 px,
   regangkan hanya bagian atas/bawah kolom tepi dan gambar permata di tengah tinggi panel
   (ambil potongan permatanya dari rect woodPanel). Parameter alpha tetap dipakai
   (globalAlpha). Parameter gem: beri tint tipis di bingkai emas bila bukan warna default,
   cukup lewat overlay globalCompositeOperation 'source-atop' dengan alpha rendah.
   Panel kecil (misalnya 24x24 di hud.ts baris 160) yang lebih kecil dari jumlah inset x2:
   tetap pakai gambar prosedural lama.
2. button(ctx, x, y, w, h, label, hovered, size, t) -> stonePanel, regang horizontal saja
   (inset "slice3"), tinggi diskalakan ke h. Label tetap teks lewat goldText. Saat hovered:
   naikkan 2 px dan tambahkan glow emas tipis, atau ganti label ke goldHi.
3. divider(ctx, cx, y, w, alpha) -> vineBorder, diskalakan 2x lalu dipotong (crop) ke lebar w
   dengan permata emas tetap di tengah cx.
4. screenBorder(ctx, w, h, t) -> cornerOrnament di 4 sudut layar (asli = kiri-bawah; flip X
   untuk kanan-bawah, flip Y untuk kiri-atas, flip keduanya untuk kanan-atas), skala 2.
   Garis tepi tipis di antara sudut boleh tetap prosedural.
5. hangingVine(ctx, x, y0, len, seed, t, k) -> potongan vertikal dari world.hangingMoss
   (pilih kolom berdasarkan seed), dipotong ke len, dengan goyangan kecil dari t.
6. scroll(...) dan veil(...) tetap prosedural (tidak ada aset perkamen).

Jangan diubah di tugas ini: sprite kurir, dunia, dan relik di art.ts (grup "courier", "world",
"relic" di JSON boleh dipakai nanti di tugas terpisah).

Kredit: tambahkan bagian baru di art/CREDITS.md untuk forest_sheet.png. Isinya: sheet dibuat
oleh skrip Aseprite art/tools/forest_sheet_ref.lua yang ditulis dengan bantuan AI (Claude) dari
gambar referensi art/reference.jpg, atas permintaan tim, sama seperti catatan courier.png.
Perbarui juga kalimat "UI (panel, tombol, teks) digambar lewat kode" agar sesuai.

Selesai bila: npm run check dan npm run build bersih; di preview, layar judul, LEVELS,
ALMANAC, HUD delivery, dan layar clear/fail memakai panel/tombol/divider/sudut baru dan
tetap tajam (tidak blur) di 960x540; tidak ada error konsol; teks tetap terbaca di atas panel.
Ambil screenshot tiap layar sebagai bukti. Commit, push ke branch-mu, buka PR ke main.
```

## Catatan untuk tim

- **Aturan panitia soal aset AI.** `RENCANA.md` bagian keputusan nomor 2 mencatat bahwa panitia
  melarang AI untuk aset visual final. `forest_sheet.png` dibuat oleh skrip yang ditulis AI, jadi
  statusnya sama dengan `courier.png`. Putuskan dulu bersama pemegang peran Art (#4) sebelum PR ini
  di-merge.
- Pemilik file: `fantasy.ts`, `fantasyDeco.ts`, dan `uiArt.ts` (baru) dikerjakan satu orang saja.
  File scene tidak perlu disentuh karena signature tidak berubah.
- Regenerasi sheet: buka Aseprite, File > Scripts > `forest_sheet_ref`, atau jalankan
  `aseprite -b --script-param out=art/export/forest_sheet.png --script art/tools/forest_sheet_ref.lua`.
  Bila tata letak sheet berubah, perbarui `forest_sheet.json`.
