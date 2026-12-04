# Gamitek Game Jam 2026: catatan dari Technical Meeting

Sumber: `Record TM GamiJam start 22m51s.txt` (transkrip otomatis, beberapa kata salah dengar).

## Tema

**"Lose to Win"** (transkrip menulis "Lost to Win"; cek ulang di slide/guidebook). Interpretasi bebas.
Contoh dari panitia: gaya Dark Souls (belajar dari mati), atau "kalau mati malah makin OP".

## Jadwal

| Tanggal | Acara |
|---|---|
| Minggu, 6 Des 2026, **24.00** | Batas submit (awalnya 20.30, panitia bilang akan diperpanjang ke 24.00; pastikan di announcement) |
| s.d. 10 Des 2026 | Penjurian |
| Jumat, 11 Des 2026 | Closing dan awarding |

Setelah deadline: game tidak boleh diubah. Halaman itch.io boleh diedit sedikit (deskripsi, trailer).

## Penilaian (juri: dosen)

| Kriteria | Bobot | Artinya untuk kita |
|---|---|---|
| Gameplay & fun | 30% | Kontrol halus, mekanik stabil, **tanpa bug** |
| Kesesuaian tema | 25% | Tema harus terasa di mekanik, bukan cuma di judul; tafsir yang unik dihargai |
| Kreativitas & inovasi | 25% | Ide segar; hindari tafsir paling klise |
| Visual, audio, polish | 20% | Main menu dan UI ikut dinilai; konsistensi gaya aset |

- Penilaian dimulai saat game dibuka. Halaman itch.io **tidak** dinilai.
- Game **pasti dimainkan** juri, tidak ada batas durasi. Saran panitia: langsung ke gameplay, jangan tutorial 5 menit.
  Tutorial tidak wajib tapi nilai plus. Voice acting "bisa jadi" nilai tambah.
- Aset buatan sendiri vs eksternal "bisa berpengaruh"; aset yang gayanya tidak nyambung bisa dinilai jelek.

## Aturan

- Karya baru selama 48 jam; dilarang proyek lama/jam lain.
- Engine bebas, termasuk web native. Build: **WebGL/browser** (dianjurkan) atau exe Windows dalam zip.
- AI: boleh untuk coding, debugging, dan brainstorm konsep. **Dilarang** untuk aset final: visual, 3D, musik,
  SFX, TTS. Upscale resolusi saja yang boleh. Panitia bisa investigasi dan menerima laporan peserta.
- Aset publik non-AI boleh dengan kredit jelas (disarankan CC0). Aset bawaan engine boleh.
  Cover melodi lagu boleh dengan kredit judul.
- Konten: tanpa SARA, kebencian, pornografi, kekerasan ekstrim. Darah/gore ringan dan "hancurkan robot jahat" boleh;
  meme politik boleh asal tidak menyinggung. Pakai norma umum.
- Hak cipta karya milik peserta (detail di guidebook). Sertifikat partisipasi ada.
- Hadiah: 750 rb / 500 rb / 250 rb + sertifikat.

## Dampak untuk starter ini

- Visual prosedural (`draw`, `sprite` ASCII) dan suara sintetis (`audio`) = aman dari larangan AI-aset,
  karena dihasilkan kode, bukan generator AI. Tetap tulis di halaman itch: "semua visual/audio prosedural, tanpa AI generatif".
- Build Vite (`npm run build`, base `./`) langsung siap zip HTML5 untuk itch.io.
- Sisa waktu pendek: pilih satu mekanik inti, polish menu + juice, uji tanpa bug.

## Pipeline aset 2D (prioritas: cepat + mudah diedit)

Prinsip: AI membuat **mentahan yang bisa diedit**, tim menggambar ulang/mengedit sampai jadi gaya sendiri.
Hindari generator gambar/3D AI yang langsung jadi (Blender `generate_3d`/`generate_image`, image gen Canva, dsb).
Simpan file kerja (sebelum/sesudah edit) sebagai bukti proses bila panitia bertanya.

| Kebutuhan | Alat | Status |
|---|---|---|
| Mentahan karakter, latar, UI (vektor, berlapis) | Claude menulis **SVG langsung** → tim edit di Inkscape/Figma | Siap, tanpa instal (Inkscape gratis untuk tim) |
| Animasi 2D gambar tangan | Blender **Grease Pencil** via Blender MCP | Siap, sudah tersambung |
| Sprite pre-rendered / isometrik | Model Blender **dibuat lewat script** (bukan generator) → render ke PNG | Siap |
| Efek, partikel, garis bergetar | Prosedural di kode game | Siap |
| Edit SVG bareng Claude secara langsung | Inkscape + [inkscape-mcp](https://glama.ai/mcp/servers/jjjsood/inkscape-mcp-server) | Opsional, perlu instal |
| Pixel art + spritesheet | Aseprite + [aseprite-mcp](https://github.com/diivi/aseprite-mcp) | Hanya jika art direction pixel art (Aseprite berbayar) |
| Layout menu/UI | Penpot (MCP resmi) atau Figma (plugin perlu auth `/mcp`) | Opsional |
| SFX/musik | Rekam sendiri, atau CC0 non-AI (Freesound, Kenney) + kredit | Siap |

Keputusan: **jangan instal MCP baru dulu**. Pilih art direction, lalu pilih alat. Default = SVG mentahan + Inkscape.

## Ide "Lose to Win" yang cocok dengan engine

1. **Ghost dari kematian sendiri (arena)**. Setiap kali mati, run itu direkam dan jadi hantu yang ikut menembak di
   loop berikutnya. Bos tidak bisa dikalahkan sendirian; kamu harus mati beberapa kali dengan "rencana" agar
   pasukan hantumu cukup. Batas misalnya 5 loop. Pakai `recorder` + ghost yang sudah ada.
2. **Buang untuk terbang (platformer)**. Karakter berat membawa barang/anggota tubuh; tiap barang yang dibuang
   menaikkan lompatan/kecepatan tapi menghilangkan kemampuan (tembak, dash, cahaya). Level menuntut memilih apa
   yang dikorbankan. Pakai `platformer` tuning + `modifiers`.
3. **Berserker terbalik (arena)**. HP rendah = damage, kecepatan, dan skor multiplier naik; heal malah melemahkan.
   Kartu level-up berisi "kutukan" yang memberi kekuatan. Pakai `UpgradeDeck` dengan efek negatif.
4. **Disuruh kalah (twist)**. Pertandingan yang harus kamu kalahkan *secara meyakinkan* tanpa ketahuan sengaja
   (match-fixing lucu). Paling unik, tapi butuh banyak desain baru di luar starter.
5. **Mayat jadi pijakan (platformer)**. Mati meninggalkan tubuh yang jadi platform. Mudah dibuat, tapi **paling klise**;
   risiko skor kreativitas rendah.

## Pelajaran umum dari tips game jam (4 video)

**Sebelum mulai**: baca aturan dan kategori penilaian; siapkan repo, build, dan halaman itch lebih awal.

**Ide**: brainstorm 20-30 ide, pilih tafsir tema yang unik (bukan reskin), main di kekuatan sendiri, scope kecil.

**Prototipe**: bentuk sederhana dulu; core loop harus bisa dimainkan secepat mungkin, paling lambat di tengah jam.
Setelah itu, berhenti menambah fitur besar.

**Pengembangan**: build tiap hari, playtest sering. Tonton orang lain main tanpa diarahkan, catat di mana mereka bingung.
Pakai aset/kode yang sudah ada (dengan kredit) untuk hal yang bukan inti.

**Yang membuat juri ingat**: kesan pertama, tujuan yang jelas, mudah dipelajari, gaya visual kohesif (lebih penting dari aset mewah),
suara yang imersif, humor dan kepribadian, serta cerita pendek dengan awal, tengah, akhir.

**Polish**: satu jam fokus pada juice (suara, partikel, getar) sudah terasa besar.

**Submit**: pasang deadline internal beberapa jam sebelum deadline resmi; harapkan masalah (hukum Murphy); selalu submit, walau belum sempurna.
Utamakan versi yang bisa dimainkan di browser.

**Ritme**: kerja dalam blok fokus, istirahat cukup, jangan menunggu mood.

**Setelah jam**: main game peserta lain, beri feedback, catat pelajaran, simpan alat yang bisa dipakai ulang.

## Riset referensi

- Tema ini pernah dipakai: 6 Mechanics Jam 2021 ("Lose to Win"), entri GMTK 2023 berjudul "Lose To Win",
  Brackeys 13 ("Oathbound": bos yang dimenangkan dengan kalah; "Can't Lose": puzzle-platformer).
  Artinya tafsir umum (mati jadi kuat, mayat jadi pijakan) sudah banyak; cari sudut yang lebih spesifik.
- Pola desain yang terbukti: kematian = progres permanen (Hades, Rogue Legacy), musuh yang mengalahkanmu jadi lebih kuat
  (Nemesis di Shadow of Mordor), mati = belajar dalam time-loop (Outer Wilds, Returnal), catch-up item untuk yang
  tertinggal (blue shell Mario Kart), permainan *misère* (yang kalah menang: antichess, golf skor terendah),
  dan kalah sebagai bagian cerita (Inscryption, Undertale).

## Riset lanjutan: ekonomi + loop berulang

- Rogue Legacy: Charon mengambil semua emas sisa saat masuk kastil. Pemain dipaksa belanja habis tiap run (anti-hoarding).
- Balatro / Luck be a Landlord: push-your-luck terasa seperti skill bila risikonya terbaca (peluang terlihat).
- LD43 "Sacrifices must be made": desa yang harus mengorbankan warga tiap malam; arena dengan pengorbanan demi upgrade.
- Jam bertema ekonomi (Bankruptcy Simulator, Inevitable Debt, Coin Shark): masalah umum = begitu kaya, game jadi gampang.
  Ekonomi harus terus menekan.
- Jual tubuh demi power: disukai, tapi monoton bila musuh tidak bervariasi.
- GMTK: tafsir populer = ambil genre terkenal lalu balik aturannya. Outer Wilds: kegagalan = pengetahuan.

## 10 ide kedua (berbasis referensi)

1. **Antichess Arena**: musuh menang kalau kamu kehabisan bidak; kamu menang kalau semua bidakmu "dikorbankan" dengan efektif. Ref: antichess.
2. **Nemesis Me**: setiap musuh yang membunuhmu naik pangkat dan ingat caramu bermain; kalahkan mereka untuk merebut kemampuanmu kembali. Ref: Shadow of Mordor.
3. **Echo Loop**: 60 detik per loop, mati = info, semua hantu run lama ikut bertarung. Ref: Outer Wilds, Returnal.
4. **Blue Shell**: balapan/arena di mana posisi terakhir mendapat senjata paling gila; sengaja tertinggal adalah strategi. Ref: Mario Kart.
5. **Heir to Failure**: setiap kematian mewariskan sifat acak ke keturunan (buta warna, raksasa, gravitasi terbalik). Ref: Rogue Legacy.
6. **Low Score**: arena di mana skor adalah hukuman; menang = menyelesaikan gelombang dengan poin serendah mungkin (golf). Ref: golf, misère.
7. **Losing Hand**: kartu yang kamu buang jadi lebih kuat di tumpukan buang; menang dengan "membuang" kartu terbaik. Ref: deckbuilder, Inscryption.
8. **Let It Burn**: kamu pemadam kebakaran yang harus mengorbankan rumah tertentu sebagai sekat api. Kalah kecil agar menang besar.
9. **Gambit King**: bos raksasa hanya bisa dilukai oleh serangannya sendiri yang mengenai tubuhmu (kamu jadi "cermin"). Ref: Oathbound.
10. **Shrinking Hero**: setiap kena hit, tubuh mengecil; kecil = lemah tapi bisa masuk lorong rahasia menuju jalan pintas.

Rekomendasi: **#1** (tema kuat di mekanik, memakai sistem yang sudah ada, gampang dipahami juri dalam 30 detik).
Cadangan bila waktu mepet: **#3**, karena hampir semuanya data di `config.ts`.
