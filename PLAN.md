# Rencana Fondasi: Mini-Engine Game Web (Canvas 2D + TS + Vite)

Tujuan: kerangka siap pakai sebelum tema hackathon (48 jam) diumumkan. Setelah tema keluar, tinggal pilih genre dan tambah satu mekanik inti.
Aturan utama: **tanpa engine pihak ketiga, tanpa MCP, tanpa aset eksternal**. Semua visual procedural, semua audio sintetis.

## 1. Stack

| Lapisan | Pilihan |
|---|---|
| Bahasa | TypeScript (strict) |
| Build/dev | Vite (`npm create vite@latest . -- --template vanilla-ts`) |
| Render | Canvas 2D API bawaan |
| Audio | Web Audio API (osilator + noise), tanpa file mp3 |
| Simpan data | `localStorage` (dibungkus try/catch) |
| Library opsional | Matter.js, **hanya** jika tema butuh fisika berat. Jangan dipasang di awal |
| Deploy | `vite build` (base `./`) lalu zip folder `dist` untuk itch.io; cadangan Vercel/GitHub Pages |

Dependensi runtime yang diizinkan di fondasi: **nol**. Dev dependency: `vite`, `typescript`.

## 2. Struktur folder

```
src/
  main.ts               # bootstrap: canvas, resize, start loop, daftar scene
  config.ts             # SATU file tema: judul, warna, teks, stat, kartu upgrade
  core/
    loop.ts             # fixed timestep (60 Hz update, render interpolasi opsional)
    input.ts            # keyboard + mouse + touch; isDown/wasPressed/mousePos
    scene.ts            # SceneManager: push/replace/pop, hook enter/update/render/exit
    events.ts           # event bus (emit/on/off) untuk chain reaction, UI, sistem
    rng.ts              # PRNG ber-seed (mulberry32) untuk level/daily reproducible
    math.ts             # vec2 helper, clamp, lerp, angle, ease
    storage.ts          # get/set aman (try/catch), high score
  systems/
    collision.ts        # AABB, lingkaran, lingkaran-vs-AABB, spatial hash sederhana
    particles.ts        # emitter: burst, trail; pool objek agar tidak GC
    audio.ts            # sfx(name) sintetis: shoot, hit, pickup, explode, ui; musik loop opsional
    juice.ts            # screen shake, hit-stop, flash, floating text
    tween.ts            # tween ringan + easing
    ui.ts               # tombol/teks kanvas (center text, panel, bar, dialog box)
    modifiers.ts        # flag aturan: invertControls, oneLife, timeLimit, worldFlip, scaleWorld
    recorder.ts         # rekam input per frame, putar ulang sebagai ghost (time loop)
    link.ts             # dua entitas terikat (jarak tetap atau pegas)
    resources.ts        # counter global (nyawa, peluru, energi, waktu) + event saat habis
    draw.ts             # bentuk neon prosedural + glow ter-cache (pengganti shadowBlur)
    sprite.ts           # sprite pixel-art dari string ASCII
    tilemap.ts          # level ASCII -> grid + spawn
    platformer.ts       # kontroler platformer (coyote, jump buffer, gravitasi terbalik)
    warpgrid.ts         # grid latar yang melengkung saat ledakan
    postfx.ts           # bloom, glitch, vignette, scanlines (auto-degrade)
    upgrades.ts         # deck upgrade berbasis data
  scenes/
    menu.ts             # judul, tombol Mulai, mute toggle
    game.ts             # scene contoh (lihat bagian 4)
    gameover.ts         # skor, high score, tombol ulang
  entities/
    entity.ts           # tipe dasar {pos, vel, radius, alive, update, draw}
index.html
vite.config.ts          # base: './'
tsconfig.json           # strict, noUnusedLocals off agar tidak menghambat jam
AGENTS.md               # konteks untuk AI (lihat bagian 6)
```

## 3. Kontrak inti (supaya AI lain konsisten)

- **Loop**: `update(dt)` memakai fixed `dt = 1/60`; `render(ctx, alpha)` terpisah. Jangan taruh logika di render.
- **Scene**: `interface Scene { enter(): void; update(dt): void; render(ctx): void; exit(): void }`. Pindah scene hanya lewat `SceneManager`.
- **Resolusi**: logical size tetap (mis. 960x540), canvas diskalakan ke jendela dengan letterbox dan `devicePixelRatio`. Semua koordinat game memakai logical size.
- **Input**: baca state, bukan event langsung di scene. Layout default WASD/panah + mouse + Space; tombol sentuh opsional.
- **Entity**: array biasa per tipe (`enemies`, `bullets`, ...), bersihkan yang `alive=false` tiap frame. Tidak perlu ECS.
- **Config tema**: semua string tampilan, warna, nama musuh, deskripsi upgrade berada di `config.ts` dengan tipe jelas, supaya reskin cukup menulis ulang satu file.
- **Audio**: `AudioContext` dibuat setelah interaksi pertama (kebijakan autoplay). Master volume dan mute tersimpan.
- **Error aman**: akses `localStorage` dan `AudioContext` dibungkus try/catch; game tetap jalan tanpa keduanya.

### 3b. Primitif untuk tema yang mengubah aturan

`config.ts` hanya mengubah tampilan dan teks. Banyak tema game jam (Only One, Roles Reversed, Loop, Duality, Joined Together) menuntut **aturan** berbeda, jadi fondasi harus menyediakan primitif berikut:

| Kelompok tema | Primitif | Cara pakai |
|---|---|---|
| Batasan (One life, One screen, Countdown, 10 Seconds) | `resources`, `modifiers.oneLife`, `modifiers.timeLimit` | Atur counter dan batas; saat habis, emit event `resource:empty` |
| Pembalikan (Roles reversed, Out of control, Delay the inevitable) | `modifiers.invertControls`, input remap, kontrol lewat objek "pawn" yang bisa diganti | Input dibaca lewat lapisan remap, bukan langsung dari tombol |
| Siklus (Loop, Growth, Evolution, Chain reaction) | `recorder` (ghost), `modifiers.scaleWorld`, `events` | Rekam N detik lalu putar ulang sebagai entitas; reaksi beruntun lewat event bus |
| Dualitas (Duality, Joined, Indirect, Keep it alive) | `modifiers.worldFlip`, `link`, kontrol tak langsung | Dua keadaan dunia yang bisa ditukar; dua entitas terikat jarak atau pegas |
| Satu kata (Bubble, Mask, Roots) | `config.ts`, `draw`, `sprite`, partikel, `postfx.glitch` | Reskin dan metafora visual |
| Puzzle-platformer (Different Take, Gravity, One Screen) | `tilemap`, `platformer`, `sprite` | Level ASCII di config; gravitasi negatif untuk dunia terbalik |
| Progres/pilihan (Growth, Evolution, Sacrifice) | `upgrades`, `scenes/upgrade` (overlay) | Kartu pilihan dengan efek deklaratif |
| Emosi/narasi (Make me laugh, Lost and found) | `ui` dialog box, juice, teks di `config.ts` | Teks, atmosfer, timing |

Aturan modul: tiap modul di bawah ~100 baris, tanpa dependensi satu sama lain kecuali lewat `events` atau `modifiers`. `modifiers` berupa objek flag sederhana yang dibaca scene; menyalakan satu flag tidak boleh merusak scene lain.

## 4. Scene contoh (`game.ts`) sebagai bukti fondasi

Satu loop kecil yang memakai semua sistem, lalu mudah dibuang atau diganti:
- Pemain (lingkaran) bergerak WASD, menembak ke arah mouse atau Space.
- Musuh melingkar (spawn dari tepi), mengejar pemain; kena peluru = mati + partikel + shake + floating text + sfx.
- HP pemain, skor, game over ke scene `gameover`, high score tersimpan.
- Satu mekanik "ganti aturan" sebagai contoh fleksibel (mis. tombol E membalik gravitasi/arah kontrol) agar jelas cara menambah twist tema.
- Demo kecil tiap primitif, bisa dinyalakan lewat flag di `config.ts` atau tombol debug: `invertControls`, `oneLife` (satu nyawa), `worldFlip` (dua warna dunia), ghost dari `recorder`, dan dua entitas terikat `link`.

Tujuan scene ini bukan game final, melainkan uji bahwa loop, input, collision, partikel, audio, juice, UI, dan storage bekerja bersamaan.

## 5. Urutan kerja (untuk AI pelaksana)

1. Scaffold Vite vanilla-ts, atur `base: './'`, `tsconfig` strict, canvas letterbox.
2. `core/` (loop, input, scene, math, rng, storage). Cek: layar kosong ber-FPS stabil.
3. `systems/` satu per satu: collision, particles, juice, tween, ui, audio. Uji tiap sistem di scene contoh.
4. `scenes/` menu, game, gameover; sambungkan lewat `SceneManager`.
5. `config.ts` dan pindahkan semua string/warna ke sana.
6. `AGENTS.md` (bagian 6).
7. Verifikasi (bagian 7).

Jaga setiap file kecil (di bawah ~150 baris) agar mudah dibaca AI per fungsi dan hemat token.

## 6. Isi AGENTS.md (ringkas, untuk AI lain)

- Deskripsi proyek dan stack (bagian 1) serta batasan: nol dependensi runtime, tanpa aset eksternal.
- Peta folder (bagian 2) dan kontrak inti (bagian 3).
- Cara menambah musuh, upgrade, atau scene baru (3 langkah masing-masing).
- Perintah: `npm run dev`, `npm run build`, `npm run preview`.
- Aturan perubahan: ubah per fungsi/file, jangan tulis ulang seluruh file; jangan menambah library tanpa alasan.

## 7. Kriteria selesai fondasi (untuk saya review)

- `npm run dev` jalan tanpa error; `npm run build` sukses; `tsc --noEmit` bersih.
- 60 FPS stabil dengan 200+ entitas dan partikel di laptop biasa.
- Alur menu -> game -> game over -> ulang berfungsi; high score bertahan setelah refresh.
- Suara berbunyi setelah klik pertama; mute berfungsi; tanpa file audio.
- Hasil build berjalan dari folder statis (cek lewat `vite preview` dan buka `dist/index.html` lewat server lokal), siap di-zip untuk itch.io.
- Ganti isi `config.ts` saja sudah mengubah judul, warna, dan teks tanpa menyentuh kode lain.
- Tiap flag di `modifiers` bisa dinyalakan satu per satu dan perilakunya terlihat di scene contoh (kontrol terbalik, satu nyawa, dunia berbalik, ghost, entitas terikat).
- `events` dan `resources` bekerja: kehabisan resource memicu event yang bisa ditangkap scene.
- Layar tetap proporsional di jendela berbeda ukuran dan di layar sentuh (kontrol dasar).

## 8. Di luar lingkup sekarang

Mekanik final, level, cerita, dan reskin tema (baru setelah tema diumumkan); Matter.js dan Three.js 2.5D (opsional, setelah ada tema); aset gambar dan musik.

## 9. Pasca-tema (checklist cepat, bukan bagian fondasi)

1. Tulis satu kalimat: tema menjadi aturan mekanik apa. Cocokkan dengan tabel bagian 3b dan nyalakan modifier yang relevan.
2. Pilih bentuk: puzzle-platformer 1 layar, arena survival, atau puzzle edukasi.
3. Ganti `game.ts` dengan mekanik itu; sisanya dipakai ulang.
4. Polish (juice, audio, UI) sebelum jam 40; deploy dan uji URL sebelum jam 46.
