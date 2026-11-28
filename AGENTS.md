# AGENTS.md — konteks untuk AI lain

Fondasi game web untuk hackathon 48 jam. Tujuannya: setelah tema keluar, cukup pilih genre dan
tambah satu mekanik inti, tanpa menyentuh infrastruktur.

## Batasan keras

- **Nol dependensi runtime.** Dev dependency hanya `vite` + `typescript`.
- **Tanpa aset eksternal**: tidak ada file gambar/audio/font. Semua visual prosedural (Canvas 2D),
  semua suara sintetis (Web Audio).
- Tanpa engine pihak ketiga (Phaser, Three, dll). Matter.js hanya boleh kalau tema benar-benar
  butuh fisika berat, dan jangan dipasang di awal.
- `localStorage` dan `AudioContext` selalu dibungkus try/catch: game wajib jalan tanpa keduanya.

## Peta folder

```
src/
  main.ts          bootstrap: canvas, letterbox + DPR, loop, daftar scene, unlock audio
  config.ts        SATU file tema: judul, teks, warna, stat, flag debug. Reskin = edit file ini.
  core/
    loop.ts        fixed timestep 60 Hz + hitStop + timeScale + fps
    input.ts       keyboard + pointer (mouse/touch), state-based, koordinat logis
    scene.ts       SceneManager: push/replace/pop/reset + hook enter/update/render/exit
    events.ts      event bus bertipe (GameEvents) + emit/on/off/once
    rng.ts         PRNG ber-seed (mulberry32), hashSeed, dailySeed
    math.ts        clamp/lerp/damp/dist/norm/angle + easing
    storage.ts     get/set aman, high score
  systems/
    collision.ts   circle/rect, resolveCircle, SpatialHash
    particles.ts   pool partikel: burst/trail/ring
    audio.ts       sfx sintetis + musik arpeggio, mute tersimpan
    juice.ts       shake, flash, hit-stop, floating text
    tween.ts       tween properti numerik + delay
    ui.ts          text/panel/bar/button/measure/dialog
    modifiers.ts   flag aturan + lapisan remap input (moveX/moveY)
    resources.ts   counter global (nyawa/peluru/energi/waktu) + event saat habis
    recorder.ts    rekam frame 60 Hz, sampleAt(t) untuk ghost
    link.ts        constraint jarak tetap + pegas Hooke
  scenes/
    menu.ts        judul, tombol mulai, mute
    game/          scene contoh (dipecah supaya tiap file kecil)
      index.ts     GameScene: state, orkestrasi update, urutan render, debug keys
      context.ts   tipe GameCtx / Enemy / Bullet
      player.ts    gerak + tembak (termasuk kontrol sentuh)
      world.ts     musuh, peluru, tabrakan, twist, kematian
      demo.ts      satelit terikat + ghost rekaman
      hud.ts       grid, HUD, flag, dialog hint
    gameover.ts    skor, rekor, ulang/menu
  entities/
    entity.ts      Body {x,y,vx,vy,r,alive} + integrate/sweepDead/drawCircle
```

## Kontrak inti

- **Loop**: `update(dt)` selalu `dt = 1/60`. Logika tidak boleh ada di `render`.
- **Scene**: implement `Scene` (`enter?`, `update`, `render`, `exit?`). Pindah layar hanya lewat
  `scenes.replace()/push()/pop()/reset()`.
- **Resolusi**: koordinat game selalu 960x540 (`config.view`). Canvas diskalakan dengan letterbox
  dan `devicePixelRatio`; input sudah dikonversi ke koordinat logis.
- **Input**: baca state (`isDown`, `wasPressed`, `pos`, `mouseDown`), jangan pasang listener di scene.
  Gerak wajib lewat `moveX()/moveY()` dari `modifiers` supaya flag `invertControls` berfungsi.
- **Entity**: array biasa per tipe + `sweepDead()` tiap frame. Tidak perlu ECS.
- **Tema**: semua string/warna/stat di `config.ts`. Jangan hardcode teks tampilan di scene.
- **Audio**: `audio.unlock()` dipanggil main.ts pada interaksi pertama; scene cukup `audio.sfx(name)`.
- **Global update**: `particles`, `tweens`, `juice`, dan `resources.tick` sudah di-update oleh
  `main.ts`/scene. Scene tidak perlu memanggilnya lagi (kecuali `particles.render(ctx)` di draw).

## Primitif untuk tema yang mengubah aturan (PLAN §3b)

| Modul | Fungsi | Contoh pakai |
|---|---|---|
| `events` | `events.on('resource:empty', ...)`, `emit` | reaksi berantai, skor, UI |
| `modifiers` | flag `invertControls`, `oneLife`, `timeLimit`, `worldFlip`, `scaleWorld`, `ghost`, `link` | nyalakan satu flag, scene bereaksi |
| `resources` | `define/get/set/add/spend/tick` | nyawa, peluru, energi, countdown |
| `recorder` | `start/capture/sampleAt(t)` | ghost time-loop |
| `link` | `solveLink` (jarak tetap), `applySpring` (pegas) | dua entitas terikat |

Aturan: modul-modul ini tidak saling import kecuali lewat `events`. Menyalakan satu flag tidak boleh
merusak scene lain.

Di scene contoh, flag demo dinyalakan dengan tombol **1..5** saat bermain:
`1` kontrol terbalik, `2` satu nyawa, `3` dunia berbalik, `4` ghost rekaman, `5` dua satelit terikat.
Nilai awalnya ada di `config.debug`.

## Menambah hal baru

**Musuh baru** (3 langkah):
1. Tambah tipe di `scenes/game/context.ts` (`interface Enemy`) atau buat array baru.
2. Tambah spawn + update di `scenes/game/world.ts`, gambar di `scenes/game/hud.ts`.
3. Tambah stat-nya di `config.enemy` (jangan hardcode angka di scene).

**Upgrade / kartu** (3 langkah):
1. Tambah daftar `upgrades` di `config.ts` dengan tipe jelas (nama, deskripsi, efek).
2. Saat naik level, tampilkan 2-3 pilihan pakai `ui.panel` + `ui.button`.
3. Terapkan efek ke stat pemain (field di scene), bukan mengubah `config` runtime.

**Scene baru** (3 langkah):
1. Buat `src/scenes/namamu.ts` yang `implements Scene`.
2. Import di `main.ts` (scene awal) atau di scene lain untuk transisi.
3. Pindah dengan `scenes.replace(new Namamu())`.

## Perintah

```
npm run dev       # dev server + HMR
npm run check     # tsc --noEmit
npm run build     # tsc + vite build -> dist/ (base './', siap zip itch.io)
npm run preview   # cek hasil build sebagai folder statis
```

## Debug

- `import.meta.env.DEV` menyediakan `window.__dev = { loop, scenes, particles, juice, tweens, input, audio, config }`.
  Hanya ada di dev, tidak ikut build produksi.
- FPS tampil di kanan atas saat dev.

## Aturan perubahan

- Ubah per fungsi/file kecil; jangan tulis ulang seluruh file.
- Jangan menambah library tanpa alasan kuat; kalau perlu, tulis alasannya di PR/commit.
- Jaga file di bawah ~200 baris. Scene contoh dipecah ke `scenes/game/*` karena itu.
- Setelah perubahan: `npm run check` lalu `npm run build` harus bersih.
