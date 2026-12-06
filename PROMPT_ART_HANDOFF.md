# Prompt serah-terima: rapikan semua aset dan pasang ke game

Untuk orang berikutnya. Tempel blok di bawah ke sesi Claude Code baru di repo ini.

```
Kamu mengambil alih pekerjaan visual Fragile Delivery. Baca dulu: AGENTS.md, art/CREDITS.md,
RENCANA.md (keputusan no. 2 soal aset AI dan bagian PIVOT 2), art/export/forest_sheet.json,
src/systems/uiArt.ts, src/scenes/delivery/art.ts, PROMPT_GEMINI_SPRITES.md, PROMPT_UI_ASSETS.md.

KEADAAN SEKARANG
- PR #20 (branch ui/forest-sheet) mengganti UI ke forest_sheet.png lewat src/systems/uiArt.ts:
  panel kayu (frame), tombol batu (button), divider sulur, sudut layar, lumut menggantung.
  Fallback prosedural di fantasy.ts tetap ada. Belum di-merge karena aset AI perlu persetujuan
  pemegang peran Art (#4). Mulai dari branch itu: git fetch, checkout ui/forest-sheet, lalu buat
  branch baru art/full-reskin dari sana (jangan menunggu merge).
- art/export/forest_sheet.png (480x270, transparan) dibuat skrip art/tools/forest_sheet_ref.lua.
  Isinya kurir 6 pose, dunia, relik, UI. Dunia/kurir/relik BELUM dipasang ke game.
- art/raw/raw (1..6).jpg adalah hasil Gemini dari PROMPT_GEMINI_SPRITES.md. Semuanya JPG (ada
  artefak kompresi), latar magenta, piksel tidak rapi di grid, ukuran tidak sesuai permintaan:
  raw (1).jpg 1856x2304: kurir 4x4 sel (baris: idle 4, lari 4 [frame 4 sebenarnya pose berdiri],
               lompat/udara 4, aksi: mendarat, menaruh kristal, kena hit, tersandung).
               Ada garis grid ungu tua di antara sel; buang.
  raw (2).jpg 4128x1024: relik 6 state dalam cawan emas di atas batu (utuh, utuh berkilau, gompal,
               retak, kritis meledak, hancur). Glow ungu lembut di sekitar kristal.
  raw (3).jpg 2752x1536: objek level, tidak berbentuk tile 30x30 dan ukurannya beda-beda.
               Baris 1: blok tanah berukir, akar, bata batu, altar-stone (alas dengan rune ungu +
               kristal), bantalan lumut, kristal merah. Baris 2: jembatan, jembatan hantu (tertutup),
               segel tertutup (prasasti rune cyan), segel terbuka (pintu batu terbelah), soket kosong,
               soket terisi. Baris 3: papan satu arah, blok rapuh (+ remah), jamur pegas, papan
               bergerak (batu bingkai emas), kepingan kristal, lumut gantung.
  raw (4).jpg 2400x1792: musuh 4x3 (Patroller kura-kura batu, Drifter/Echo hantu ungu, Sentinel
               batu bermata kristal merah: idle, charge, fire dengan sinar, cooldown). Latarnya dua
               nada magenta berselang-seling, glow Drifter lembut (bukan piksel).
  raw (5).jpg 4128x1024: 6 ikon bulat (double jump, dash, wall cling, kepingan, nyawa relik,
               peringatan). Setengah bawah gambar berisi sampah (bayangan panel UI pudar, latar
               gradasi ke gelap): buang, ambil ikonnya saja.
  raw (6).jpg 2752x1536: parallax 3 lapis (jauh, tengah, dekat) dipisah pita magenta. Lapis dekat
               berlubang magenta (jadi transparan). Cek sambungan kiri-kanan; lapis jauh berulang
               dua kali, potong satu periode bila perlu.

TUGAS 1: alat pembersih (art/tools/clean_raw.py, Python + Pillow, bukan dependency game)
Untuk setiap raw, script membaca daftar potong yang ditulis tangan di art/raw/cuts.json
(file, nama keluaran, rect sel di gambar raw) lalu:
1. Ukur pitch piksel asli Gemini per gambar (panjang run warna di outline / autokorelasi),
   biasanya 6-12 px gambar per art pixel. Jangan memaksa ukuran dari prompt (misalnya 40x48);
   pakai resolusi asli hasil pengukuran supaya tidak ada piksel pecah. Catat pitch di cuts.json.
2. Downsample per blok pitch x pitch dengan warna MODUS (bukan rata-rata, bukan bilinear).
3. Hapus latar: piksel dekat magenta (jarak warna < ~90, juga nada magenta kedua di raw 4) jadi
   transparan; piksel tepi yang masih kemerahan-ungu di-despill (kurangi kanal R dan B ke arah
   tetangga non-magenta) atau dibuang bila sendirian. Tidak boleh ada pinggiran pink.
4. Glow lembut (Drifter, relik, kepingan, soket terisi): jadikan 2-3 pita alpha datar, atau buang
   dan biarkan game menggambar glow lewat draw.glow.
5. Kunci palet: kuantisasi ke palet gabungan forest_sheet.png + maksimal 16 warna tambahan,
   supaya artefak JPG hilang dan semua aset serasi.
6. Outline: pastikan siluet tertutup outline 1 px gelap (#11131A), isi lubang 1 px.
7. Untuk animasi: sejajarkan baseline kaki semua frame darat ke baris yang sama dan tengahkan
   x pada titik kaki; frame udara tetap di posisi relatifnya. Semua frame satu animasi sama
   ukurannya.
8. Tulis sheet horizontal per kelompok ke art/export/: courier_full.png, relic_states.png,
   level_objects.png, enemies.png, icons.png, parallax_far.png, parallax_mid.png,
   parallax_near.png. Tulis juga atlas art/export/gemini_atlas.json (rect, ukuran frame, titik
   kaki/anchor, pitch asal). Script harus bisa dijalankan ulang dan menghasilkan file yang sama.
Lalu periksa SETIAP hasil diperbesar 4x (buat lembar kontak art/raw/contact.png) dan perbaiki
cuts.json/parameter sampai bersih. Bila satu sprite tetap buruk, tandai dan pakai cadangan dari
forest_sheet atau PNG lama; jangan memasang aset yang rusak.

TUGAS 2: pasang ke game (src/scenes/delivery/art.ts, uiArt.ts bila perlu)
Pola tetap: signature export art.ts TIDAK berubah, gambar lama tetap cadangan bila PNG baru
belum termuat, imageSmoothingEnabled = false, posisi dibulatkan. Ukuran tile 30 px, layar
960x540. Pilih skala integer (1 atau 2) supaya kurir ~40-48 px tinggi di layar.
- Kurir (drawCourierArt): courier_full. Diam = idle 4 frame; lari = 3 frame lari pertama
  berulang (frame ke-4 di baris lari adalah pose berdiri, jangan dipakai di siklus); naik = lompat
  frame 2-3; turun = frame 4 baris lompat; mendarat ~0,1 dtk setelah onGround; menaruh = saat
  kepingan masuk soket atau relik diserahkan (dari event yang sudah ada, tanpa mengubah index.ts);
  kena hit = saat artifact:impact. Flip saat facing < 0. Hitbox tidak berubah.
- Relik di punggung (drawRelicArt): HANYA kristalnya dari relic_states (cawan + batu terlalu besar
  untuk punggung; potong kristal saja) dengan state: pristine (2 frame berkilau), chipped,
  cracked, critical. State shattered dipakai di layar fail. drawRelicIcon (layar judul) memakai
  relic_states utuh dengan cawannya.
- Altar (drawAltarArt): relic.portal dari forest_sheet, 4 state lewat glow (idle ungu, scan
  terang, accept hijau, reject merah). Anchor bawah ke lantai zona, tidak menembus dinding kanan.
- Tile/objek (drawTileArt): soket o kosong/terisi, jembatan % terbuka/tertutup (versi hantu),
  segel | tertutup/terbuka, batu altar =, lumut ~ (foam), hazard ^ (kristal merah) dari
  level_objects. Objek yang lebih besar dari 1 tile: anchor bawah-tengah, boleh melewati tile ke
  atas tetapi tidak menutupi tile aset lain (aturan jarak AGENTS.md). Jembatan dan lumut yang
  bersambung: potong per kolom 30 px supaya menyambung. Pastikan pemain tetap bisa membedakan
  jembatan terbuka vs tertutup dan segel terbuka vs tertutup sekilas.
- Dekor (drawDecorArt): tambahkan jamur cyan, tiang rune, akar, dolmen (forest_sheet) dan lumut
  gantung; patuhi `avoid`.
- Latar (drawBackgroundArt): parallax 3 lapis (jauh 0,2, tengah 0,5, dekat 0,8 dari posisi
  kamera; bila tidak ada kamera, lapis bergeser pelan atau diam). Lapis dekat jangan menutupi
  gameplay: gambar di bawah tile, gelapkan bila kontras mengganggu. bg_flat.png tetap cadangan.
- HUD (hud.ts milik Low-spec, minta izin atau kerjakan di file sendiri yang dipanggil hud.ts):
  ikon kepingan dan nyawa relik dari icons.png di HUD yang sudah ada. Ikon double jump, dash,
  wall cling, dan sprite musuh hanya diekspor + dimasukkan atlas, BELUM dipasang, karena Pivot 2
  belum dikerjakan; tulis cara pakainya di komentar art.ts.
- UI: cek ulang semua layar setelah reskin (judul, LEVELS, ALMANAC, HUD, intro, clear, fail,
  ending). Panel/tombol/divider/sudut tetap dari forest_sheet (PR #20). Ganti ikon halaman
  ALMANAC (drawIcon di almanac.ts, milik Lead) ke sprite baru yang sesuai, misalnya relik, soket,
  jembatan, segel, kurir; minta izin Lead atau taruh fungsinya di art.ts dan panggil dari almanac.

TUGAS 3: dokumentasi
- art/CREDITS.md: bagian baru untuk aset Gemini (alat, tanggal, file raw, dibersihkan oleh
  clean_raw.py) dan forest_sheet (skrip AI). Tandai jelas mana aset AI dan mana dari paket online.
- AGENTS.md bagian "Sprite pixel-art": daftar PNG baru, atlas, dan cara regenerasi.
- Commit juga art/raw/*.jpg, cuts.json, contact.png, PROMPT_*.md sebagai jejak asal aset.

SELESAI BILA
- npm run check dan npm run build bersih; total ukuran PNG baru wajar (< 2 MB).
- Di preview: mainkan L1, L2, L3 sampai selesai dan sekali sampai relik hancur. Kurir
  beranimasi benar (diam, lari, naik, turun, mendarat, menaruh, kena hit), tidak ada pinggiran
  pink, tidak blur, semua state soket/jembatan/segel/altar terbaca, nol error konsol, FPS tidak
  turun berarti.
- Screenshot tiap level dan tiap layar UI dilampirkan di PR.
- PR ke main dari art/full-reskin (berbasis ui/forest-sheet), dengan catatan di atas: semua aset
  ini AI-made, butuh persetujuan peran Art (#4) sebelum merge (RENCANA.md keputusan no. 2).
```
