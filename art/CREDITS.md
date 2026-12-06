# Kredit aset visual

Gambar dunia, relik, altar, dan latar berasal dari dua paket aset online di bawah. **Pengecualian:**
karakter kurir (`art/export/courier.png`) tidak berasal dari paket ini; sprite itu digambar tim di
Piskel (piskelapp.com), 15 frame 16x16 (idle 0-1, lari 2-7, lompat 8-9, jatuh 10-11, mendarat 12, kena 13-14).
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

## Teks kredit untuk halaman itch.io / layar game

```
Art: "Legacy Fantasy - High Forest" by Anokolisa (anokolisa.itch.io)
Pixel Art Assets by JedimeisterX / Pixel-Deck.com ("32 Animated Fantasy Magic Items")
Audio: see public/sfx/CREDITS.md
```
