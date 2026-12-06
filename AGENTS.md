# AGENTS.md — konteks untuk AI lain

Fondasi game web untuk hackathon 48 jam. Setelah tema keluar: pilih jalur (arena atau
platformer), ubah `config.ts`, tambah satu mekanik inti. Infrastruktur tidak perlu disentuh.
**Baca cheat-sheet API di bawah dulu; biasanya tidak perlu membuka file engine.**

## Batasan keras

- **Nol dependensi runtime.** Dev dependency hanya `vite` + `typescript`.
- **Tanpa aset eksternal**: tidak ada file gambar/audio/font. Visual prosedural (`draw`, `sprite`
  ASCII), suara sintetis (`audio`).
- Tanpa engine pihak ketiga. Matter.js hanya bila tema butuh fisika berat.
- `localStorage` dan `AudioContext` selalu dibungkus try/catch.

## Peta folder

```
src/
  main.ts            bootstrap: canvas letterbox+DPR, loop, postfx, fade, unlock audio
  config.ts          SATU file tema: teks, warna, stat, musuh, gelombang, upgrade, level ASCII, fx
  core/              loop, input, scene (overlay+fade), events, rng, math, storage
  systems/
    draw.ts          bentuk neon: glow (ter-cache, murah), poly, star, ship, ring, line, neon
    sprite.ts        sprite pixel-art dari string ASCII (+ animasi frame)
    tilemap.ts       level ASCII -> grid + titik spawn, query tile, gambar tile
    platformer.ts    kontroler platformer: gravitasi, coyote, jump buffer, gravitasi terbalik
    warpgrid.ts      grid latar yang melengkung saat ledakan
    postfx.ts        bloom, glitch, vignette, scanlines (auto-mati bila frame berat)
    upgrades.ts      deck upgrade berbasis data + efek deklaratif
    particles.ts     pool partikel: burst/trail/ring
    juice.ts         shake, flash, hit-stop, punch (zoom), slowMo, floating text
    audio.ts         sfx sintetis + pitch, musik arpeggio, mute tersimpan
    collision, tween, ui, modifiers, resources, recorder, link   (lihat tabel)
  scenes/
    menu.ts          judul Fragile Delivery: PLAY, LEVELS, ALMANAC, SOUND (fokus keyboard atas/bawah + Enter)
    levelselect.ts   pilih level terbuka + peringkat terbaik (progres: delivery/progress.ts, localStorage)
    almanac.ts       aturan permainan per halaman (teks di config.delivery.almanac)
    backdrop.ts      latar layar menu bersama
    pause.ts         jeda overlay di level delivery (Esc/P): resume, restart, levels, menu
    game/            DEMO arena survival (boleh dihapus/diganti saat tema keluar)
      index.ts       GameScene: orkestrasi update + urutan render
      context.ts     tipe GameCtx / Enemy / Bullet / Gem
      player.ts      gerak, dash, tembak multi-shot, pisau orbit
      enemies.ts     spawn berbobot + perilaku (chase/dash/shoot/split/boss) + peluru musuh
      combat.ts      damage, kill, hit pemain, kematian
      progress.ts    gem XP, naik level, combo, gelombang + bos, twist (E)
      demo.ts        satelit terikat, ghost, tombol demo 1..5
      render.ts      gambar dunia;  hud.ts  HUD + banner
    upgrade.ts       overlay pilih kartu (generik, dipakai level-up)
    platform.ts      DEMO puzzle-platformer (level/sprite ASCII, G = balik gravitasi)
    gameover.ts      skor, rekor, ulang/menu
  entities/entity.ts Body {x,y,vx,vy,r,alive} + integrate/sweepDead/drawCircle
```

## Cheat-sheet API (import dari path di kiri)

| Modul | API |
|---|---|
| `core/scene` | `scenes.push(s)`, `replace(s)`, `pop()`, `reset(s)`, `fadeTo(s, dur=0.3)`. Scene `{ overlay?, enter?, update(dt), render(ctx), exit? }`; `overlay: true` = scene bawah tetap digambar |
| `core/input` | `input.isDown(...codes)`, `wasPressed(...)`, `wasReleased(...)`, `axisX()`, `axisY()`, `pos{x,y}`, `mouseDown`, `mousePressed`, `pointerType` |
| `core/loop` | `loop.timeScale`, `loop.hitStop(s)`, `loop.fps`, `loop.cost` (ms kerja/frame) |
| `core/events` | `events.on(type, fn) -> off`, `once`, `emit(type, payload)`. Tipe di `GameEvents` |
| `core/math` | `clamp lerp damp approach dist dist2 norm angleTo rand randInt randSign TAU` + easing `easeOutCubic easeInCubic easeInOutQuad easeOutBack easeOutElastic` |
| `core/rng` | `makeRng(seed)` -> `{next, range, int, pick, chance, shuffle, fork}`, `hashSeed(str)`, `dailySeed()` |
| `core/storage` | `readNumber/writeNumber`, `readJSON/writeJSON`, `getHighScore()`, `submitHighScore(n)` |
| `systems/draw` | `draw.glow(ctx,x,y,r,color,alpha)`, `circle`, `ring`, `poly(ctx,x,y,r,sides,rot,fill?,stroke?,w)`, `star`, `ship(ctx,x,y,r,angle,fill)`, `line`, `neon(ctx,x,y,r,sides,rot,color,core?)`, `withAlpha(hex,a)` |
| `systems/sprite` | `makeSprite(rows, {X:'#hex'})`, `makeFrames(frames, pal)`, `frameAt(frames, t, fps)`, `drawSprite(ctx, s, x, y, {scale, flipX, flipY, rot, alpha})` |
| `systems/tilemap` | `parseLevel(rows, size, solid='#', keep='')` -> `{tiles, spawns}`, `tileAt`, `setTile`, `isSolid`, `solidAt(x,y)`, `charAt(x,y)`, `rectSolid`, `drawTiles(ctx, map, color \| (ctx,ch,x,y,s)=>void)` |
| `systems/platformer` | `makePlatformBody(cx,cy,w,h)`, `stepPlatformer(body, map, {x, jumpPressed, jumpHeld}, tuning, dt) -> jumped`, `DEFAULT_TUNING` (gravity negatif = terbalik), `centerOf(body)` |
| `systems/particles` | `particles.burst({x,y,count,color,speed,angle,spread,life,size,drag,gravity,shape:'dot'\|'spark'})`, `trail(x,y,color,size)`, `ring(x,y,color,r)`, `render(ctx)`, `clear()` |
| `systems/juice` | `juice.shake(n)`, `flash(color,dur,alpha)`, `hitStop(s)`, `punch(0.04)`, `slowMo(scale,sec)`, `text(x,y,str,color)` |
| `systems/postfx` | `postfx.glitch(amount, dur)`; bloom/vignette/scanlines lewat `config.fx` |
| `systems/warpgrid` | `warpGrid.impulse(x,y,force,radius)` (negatif = tarik), `render(ctx,color,alpha)`, `reset()` |
| `systems/audio` | `audio.sfx(name, pitch=1)`: `shoot hit hurt explode pickup ui twist dash levelup boss jump coin`; `toggleMute()` |
| `systems/upgrades` | `new UpgradeDeck(config.upgrades)`, `deck.draft(n)`, `deck.pick(def, stats)`, `applyEffects(stats, effects)` |
| `systems/collision` | `circleCircle`, `circleRect`, `rectRect`, `pointRect`, `pointCircle`, `resolveCircle`, `SpatialHash` |
| `systems/tween` | `tweens.to(obj, {prop: v}, dur, ease)`, `tweens.delay(s, fn)` |
| `systems/ui` | `ui.text(ctx,str,x,y,{size,color,align,weight,alpha,shadow})`, `panel`, `bar(ctx,x,y,w,h,0..1,{fill})`, `button(..., hovered)`, `measure`, `dialog` |
| `systems/modifiers` | flag `invertControls oneLife timeLimit worldFlip scaleWorld ghost link`, `toggleModifier(k)`, `moveX()/moveY()` (WAJIB untuk gerak), `worldColors(palette)` |
| `systems/resources` | `define(name, value, max, countdown)`, `get/set/add/spend/tick`; habis -> event `resource:empty` |
| `systems/recorder` | `start/capture/sampleAt(t)` untuk ghost time-loop |
| `systems/link` | `solveLink(a,b,rest,strength)`, `applySpring(a,b,rest,k,damp,dt)`, `drawLink` |
| `systems/fantasy` | UI fantasi (kayu + emas + daun): `frame(ctx,x,y,w,h,alpha?,gem?)` panel kayu, `scroll` gulungan perkamen (teks `UI.scrollInk`), `button` batu berlumut, `vine`, `goldText`, `bannerText`, `divider`, `veil`, warna `UI` (font serif + outline juga default di `ui.text`). Hiasan layar judul: `systems/fantasyDeco` (`screenBorder`, `hangingVine`) |
| `scenes/upgrade` | `scenes.push(new UpgradeScene(choices, onPick, title?))` (overlay kartu generik) |

## Kontrak inti

- **Loop**: `update(dt)` selalu `dt = 1/60`. Logika tidak boleh di `render`.
- **Resolusi**: koordinat game selalu 960x540 (`config.view`); input sudah koordinat logis.
- **Input**: baca state, jangan pasang listener di scene. Gerak lewat `moveX()/moveY()`.
- **Tema**: string/warna/stat/musuh/upgrade/level di `config.ts`. Warna musuh = kunci palette.
- **Global update**: `particles`, `tweens`, `juice`, `warpGrid`, `postfx` di-update `main.ts`.
  Scene cukup `particles.render(ctx)` dan `warpGrid.render(...)` bila dipakai.
- **Langganan event**: subscribe di `enter`, unsubscribe di `exit` (pola GameScene).
- **Tombol terpakai**: WASD/panah, Space, klik, Shift (dash arena, sprint delivery di tanah, dash Pivot 2 di udara), E (twist arena, pasang kepingan delivery), F (lempar kepingan delivery), M (mute), 1..5 (demo
  modifier), G/Esc (platformer), Esc/P (pause delivery), H (dev: hitbox).

## Game jam: Fragile Delivery (`src/scenes/delivery/`)

Game yang dikumpulkan. Menu MULAI -> `DeliveryScene`. **Pivot Minggu 00.00:** relik selalu di tas,
kepingan dari batu altar `=` (`shardCost` 25), soket `o` membuka jembatan `%` dan segel `|`. **Altar menerima relik
apa pun yang belum hancur** (aturan 50-79 dihapus, 6 Des). Shift = sprint di tanah, tiap 0,5 dtk +2 retak terbuang
(`sprint.ts`). (lihat `RENCANA.md` bagian PIVOT; soket/segel di `seals.ts` milik Level). Rencana dan pemilik file: `RENCANA.md`,
`PROMPT_TEAM.md`. Satu file = satu pemilik; minta pemiliknya bila perlu mengubah file orang lain.

**Pivot 2 (Kontrak 3 + prompt 12 sudah masuk: double jump, dash, scar antar level; desain `RENCANA.md` bagian PIVOT 2, angka `USULAN_PIVOT2.md`,
tugas prompt 12-17 di `PROMPT_TEAM.md`):** retak memberi kemampuan (damage 25 double jump, 50 dash, 75 wall cling;
hanya di level `abilities: true`, wajib mati di L1-L3), damage sia-sia menagih lewat Drifter (Echo), scar yang
dibawa ke level berikutnya, dan tiga ending dari total waste (mended/scarred/dust). Musuh (Patroller, Drifter,
Sentinel) dan tile baru (`-` satu arah, `c` rapuh, `u` pegas, `m` bergerak). Kontrak 3: event `ability:*`,
`enemy:*`, `run:scar`; `config.delivery.abilities|run|enemies`; `DeliveryView.abilities|enemies|run`; kerangka
`abilities.ts`, `run.ts`, `enemies.ts` sudah disambung ke `index.ts`. Logika baru masuk file itu (dan
`movers.ts`), bukan `index.ts` (sudah ~250 baris, hanya sambungan).
**Kemampuan (`abilities.ts`)**: double jump = SPACE di udara setelah coyote habis (vy 0,85 x 640), dash = SHIFT
baru ditekan di udara (420 px/dtk, 0,15 dtk, gravitasi 0, berhenti di dinding; menabrak dinding tetap retak +3
karena di atas `wallSpeed`), masing-masing sekali per lompatan, diisi ulang saat mendarat. Jangkauan terukur
(prompt 12): lompat 6 tile / tebing 3, double jump 10 / tebing 5, lompat + dash 9, double jump + dash 13.
**Scar (`run.ts`)**: scar keluar level (`run.carry`) jadi damage awal level berikutnya (`run.scarStart`, dibatasi
`scarMax`, bukan terbuang); R mengulang dengan scar yang sama. Level bermusuh punya margin 25, jadi L2/L3 (par 75)
scarMax 0: scar baru terasa di level dengan par lebih kecil atau tanpa musuh.
**L6 Cracked Ascent** (`abilities: true`, tanpa musuh, par 50): banting pertama membuka double jump, satu-satunya jalan
adalah tebing 5 tile (lompat biasa maks 3), dua segel setinggi langit-langit (double jump/dash tidak melewatinya).
Level berkemampuan baru: pakai segel setinggi langit-langit atau tebing, jangan jembatan (double jump 10 tile).
**Echo (`echo.ts`)**: tiap 10 damage terbuang di level itu muncul satu hantu (maks 3), mulai L2 (`enemies.echoFrom`,
L1 bebas). Memakai musuh `ghost` yang sudah ada (perilaku `spirits.ts`, gambar `spiritArt.ts`), muncul 280 px dari
kurir dengan jeda 1,2 dtk, minimal 8 dtk antar Echo (`echoGap`, rem spiral); dibunuh dash/lemparan dan tidak muncul lagi. Event `enemy:echo`; banner di `abilityHud.ts`.
**HUD Pivot 2 (`abilityHud.ts`, digambar setelah `drawHud`)**: bagian scar berarsir + "SCAR n" di meter, penanda
emas target (scar + par), tanda ambang 25/50 dan baris DOUBLE JUMP / DASH (hanya level `abilities: true`), banner
"... UNLOCKED" 3,5 dtk (`AbilityState.notice`). Layar intro menulis scar bawaan bila ada. `hud.ts` tidak diubah.

- `index.ts` memegang state dan alur (phase `intro|play|shatter|clear|fail|ending`) dan memancarkan
  event. Scene-nya sendiri adalah `DeliveryView` (lihat `types.ts`) yang dibaca, tidak ditulis, oleh
  `render.ts`, `hud.ts`, dan `screens.ts`.
- Suara hanya di `sounds.ts`, efek layar hanya di `effects.ts`; keduanya mendengarkan event
  `artifact:impact|state|pickup`, `receiver:scan|result`, `level:start|clear|fail` (tipe di
  `core/events.ts`).
- Angka, level, warna, dan teks (bahasa Inggris) di `config.delivery`.
- **Sprite pixel-art** (pengecualian aturan "tanpa aset eksternal", keputusan tim): `art.ts` memuat PNG
  dari `art/export/`, hasil olahan paket online (High Forest oleh Anokolisa + Magic Items oleh
  JedimeisterX), kecuali kurir `courier.png` (digambar tim di Piskel). Kredit wajib dijaga: `art/CREDITS.md` dan baris kredit di layar judul. `render.ts`, `level.ts`,
  `receiver.ts` memanggil `draw*Art` dulu dan jatuh ke gambar prosedural bila gambar belum termuat.
  **Reskin Gemini (aset AI, perlu persetujuan Art #4):** `artGemini.ts` dipanggil lebih dulu oleh tiap
  fungsi `art.ts`; PNG `courier_full`, `relic_states`, `relic_crystal`, `level_objects`, `enemies`, `icons`,
  `parallax_far|mid|near` + atlas `art/export/gemini_atlas.json`. Regenerasi: `python art/tools/clean_raw.py`
  (daftar potong `art/raw/cuts.json`, lembar kontak `art/raw/contact.png`). Musuh dan ikon kemampuan Pivot 2
  sudah diekspor tetapi belum dipasang (cara pakai di komentar `artGemini.ts`). **Kurir tetap `courier.png`
  (Piskel, tim)**; frame kembarnya dihidupkan lewat kode di `drawCourierArt` (badan atas naik-turun 1 px saat
  diam/lari, pose mendarat/menaruh/kena dari `courierPose`). `courier_full.png` Gemini hanya cadangan.
  **Latar** = gambar tim 3 lapis (`backgroundArt.ts`: `forest_bg`, `swamp_bg`, `ferns_fg`, 2x diulang ke samping),
  dipanggil sebelum parallax Gemini; dipakai juga di menu/backdrop.
  **Segel dan altar** (`runeArt.ts`): deret segel `|` = satu tiang `rune_wall.png` (tutup, badan rune diulang, alas;
  trapdoor mendatar diputar 90 derajat; terbuka `:` transparan). Altar = `portal.png` 8 frame berputar 2x + cahaya keadaan.
  Soket = `stone_socket.png` 2x (kosong berdenyut 0/1, terisi: pemasangan 2-5 lalu aktif 6-9).
  Batu altar `=` = `shard_altar.png` 1x per tile (kepingan melayang; kilat lalu kosong sebentar saat dibanting).
  Relik = `crystal_relic.png` 16x16 (`relicArt.ts`, dipakai semua layar; di tangan 1x).
  Bloom dimatikan selama scene delivery (`bindArt`).
- **Musuh skeleton** (Patroller, `enemies.ts` + gambar `enemyArt.ts` dari `art/export/skeleton.png`, 12 frame 16x16):
  karakter `e` di level ber-`enemies: true` (L2 di ujung jembatan, L3 di atas menjaga soket terakhir + trapdoor). Patroli, berbalik
  di dinding/tepi (jembatan tertutup = tepi), angkat pedang 0,45 dtk lalu tusuk; kena = +6 terbuang, terlempar, kurir
  berkedip kebal 1 dtk. Tidak bisa diinjak; dihindari dengan melompatinya (dash prompt 12 akan membunuhnya).
  Angka di `config.delivery.enemies.skeleton`; efek/suara lewat `enemy:hit|kill`.
- **Musuh demon** (`d`, `art/export/demon.png`, susunan frame sama): L3, menjaga ruang altar di bawah. Sama dengan
  skeleton tetapi lebih cepat dan menyembur api 40 px tanpa maju (`config.delivery.enemies.demon`).
  **Aturan tile musuh (`enemyTiles.ts`):** musuh tidak menginjak segel lantai `|` (trapdoor) dan tidak masuk lorong
  setinggi 2 tile atau kurang (kurir tidak bisa melompatinya di sana); demon juga tidak membidik kurir yang berada di
  lorong rendah (bola api maupun semburan). Jadi terowongan L3 aman, pertarungan ada di ruang altar (kurir sudah tanpa kepingan: hanya menghindar).
  Demon juga menembakkan **bola api** (`fireball.ts`, gambar `art/export/fireball.png`, angka `config.delivery.enemies.fireball`)
  bila kurir sejajar di depan di luar jangkauan semburan (sampai 270 px): buka mulut 0,5 dtk, bola api lurus 190 px/dtk,
  meledak di tile padat atau kurir (+6), maks satu di layar, jeda 2,4 dtk. Melintasi jembatan tertutup; dihindari dengan melompat.
- **Level 4 Stone Shell + kura-kura batu** (`t`, `turtleArt.ts` dari `art/export/turtle.png` 15 frame 16x16, angka `config.delivery.enemies.turtle`): 2 soket (par 50).
  Kura-kura jalan lambat; kurir di depan = gemetar masuk cangkang lalu berguling kencang sampai terhalang, lalu pusing.
  Hanya gulingan yang melukai (`idleSafe`), cangkang kebal lemparan (`armored`, kepingan memantul). Dihindari dengan
  melompat saat ia gemetar. Level Select: satu baris sampai 6 level, dua baris di atasnya.
- **Level 5 Watching Dark + hantu + mata** (`spirits.ts`, gambar `spiritArt.ts` dari `art/export/ghost.png` dan
  `eye.png`, angka `config.delivery.enemies.ghost|eye`): 2 soket. Hantu `g` menembus dinding, mengejar, beraura lalu
  menerjang. Mata `i` menempel diam menghadap sisi terbuka; siklus diam -> cincin merah + garis bidik -> laser lurus
  sampai tile padat pertama (seluruh aula; segel tertutup menahannya). Hanya laser yang melukai; mata bergantian
  (`stagger`). Keduanya rubuh oleh lemparan. Mata atas menghukum lompat tinggi, mata bawah dilompati pendek.
  Suara: `spirits.ts` mengantrekan aba-aba (`drainCues`), `index.ts` memancarkan `enemy:cue {kind, cue}` dan
  `sounds.ts` memutar sintesis `laserCharge|laserFire|ghostCharge|ghostDash` (D minor, sine/triangle, tanpa sampel).
- **Lempar kepingan (F, `throw.ts`, gambar `shardArt.ts`, angka `config.delivery.throw`)**: kepingan dari tas terbang
  ke arah hadap dengan gravitasi dan merubuhkan musuh yang dikenainya (`killEnemy`). Kepingan tidak hilang: ia
  jatuh/tergeletak dan dipungut lagi dengan menyentuhnya (setelah 0,35 dtk), jadi tidak pernah memaksa banting ke-4.
  Kepingan lepas dihitung milik kurir untuk peringatan relik. Event `shard:throw|pickup`.
- Urutan render: dunia ke offscreen sesuai tier damage (low-spec) -> partikel -> HUD tajam -> overlay layar.
- **Retak mengubah dunia**: CRACKED (50+) warna bergeser ke ungu + irisan glitch, CRITICAL (80+) lebih kuat, layar
  bergetar, dan **input gerak tertunda 0,12 dtk** (`lag.ts`, aturan) dengan penanda "CONTROLS LAG" di HUD.
  Visual di `crackfx.ts`, angka di `config.delivery.crackFx`.
- **3 ending** (prompt 16): `v.run.ending` (`run.ts`, total waste sejak L1; ambang `config.delivery.run.endings`,
  MENDED <= 15, SCARRED <= 60, DUST di atasnya). Layar `drawEnding` di `screens.ts`: relik sesuai nasib + slams/waste/scars
  dari `v.run`; teks di `config.delivery.texts.endings`. Run dari L2/L3 (latihan, `ending` null) memakai ending lama.
- 10 level di `config.delivery.levels`: L1 Altar Stone, L2 Thin Margin, L3 The Way Down (segel di lantai /
  trapdoor, altar di bawah titik mulai), L4 Stone Shell, L5 Watching Dark, L6 Cracked Ascent, lalu
  lalu L7-L10 yang menggabungkan laser mata dengan musuh (lebih sulit dari L1-L6): L7 Stepping Stones (3 soket, batu
  pijakan di atas `^` + mata bawah/atas + hantu), L8 Rolling Thunder (L4 + L5: kura-kura, dua hantu, dua mata),
  L9 Second Wind (`abilities`: skeleton + dua tebing double jump yang masing-masing disapu laser + hantu),
  L10 Last Delivery (`abilities`: semua musuh, dua mata, trapdoor ke ruang altar ber-demon).
  **Aturan laser rendah:** melompati laser setinggi badan butuh waktu hampir sempurna (lompatan hanya ~0,1 dtk lebih
  lama dari tembakan), jadi setiap laser rendah wajib punya tempat aman: balok 1 tile yang menahan laser dan bisa
  dinaiki (L7 kolom 8, L8 kolom 15, L10 kolom 22). Pemain menunggu tembakan selesai lalu bergerak dalam jedanya.
  Semuanya kepingan + soket dan sudah diuji selesai lewat simulasi headless; tanpa menunggu jeda laser relik pecah
  (level tutorial lama dibuang).
  Level Select memakai dua baris kartu ringkas (tanpa pembatas) bila level lebih dari 6; angka Romawi sampai XII.
  Di bawah setiap jembatan `%` wajib hazard `^`. Hazard itu harus **4 tile di bawah lantai** (pantulan `^` ~3,7 tile, jadi
  tidak sampai tepi seberang dan jembatan tidak bisa dilewati tanpa soket), dengan pijakan 2 tile di bawah lantai di
  sisi asal supaya kurir yang jatuh bisa naik kembali. Jembatan **minimal 8 tile**: lompat jalan menjangkau 6 tile dan
  lompat sprint 7 tile (diukur dengan fisika game), jadi jembatan 6-7 tile bisa dilompati tanpa soket.
- **Level delivery baru/ubah**: Jarak antar-aset: minimal 1 tile kosong antara dua objek berbeda (segel, soket, jembatan, batu altar, hazard, foam, altar/finish beserta bingkainya). Tidak boleh menempel atau tumpang tindih. Validator `spacing.ts` (`spacingIssues(rows)`) memberi
  peringatan konsol saat dev; perbaiki sampai kosong.
  **Objek harus berdiri di tanah**: soket `o`, dasar kolom segel `|`, dan baris bawah zona `R` wajib di atas tile
  padat (`#=~^`), bukan lubang/jembatan; soket jangan di pilar selebar 1 tile (idol 48 px). Dicek
  `floatingIssues(rows)` di `spacing.ts` (peringatan konsol saat dev, trapdoor mendatar dikecualikan).

## Resep cepat

**Musuh baru (arena)**: tambah entri di `config.enemies` (`behavior` salah satu
`chase|dash|shoot|split|boss`). Perilaku baru = tambah `case` di `scenes/game/enemies.ts` dan
nama di tipe `EnemyBehavior`.

**Upgrade baru**: tambah objek di `config.upgrades` dengan `effects: [{ stat, add?, mul?, min?, max? }]`.
`stat` = field di `config.player`. Stat baru perlu dibaca di kode (mis. `g.stats.namaStat`).

**Level platformer baru**: ubah `config.platform.level` (`#` padat, `^` duri, `c` koin, `P` pemain,
`X` keluar). Karakter lain otomatis jadi titik spawn di `map.spawns`.

**Sprite baru**: tulis grid string + palet huruf -> kunci palette di config, lalu `makeSprite`.

**Scene baru**: buat `src/scenes/nama.ts` yang `implements Scene`, pindah dengan `scenes.fadeTo(new Nama())`.
Untuk pause/dialog di atas game: `overlay = true` lalu `scenes.push`.

## Perintah

```
npm run dev       # dev server + HMR
npm run check     # tsc --noEmit
npm run build     # tsc + vite build -> dist/ (base './', siap zip itch.io)
npm run preview   # cek hasil build sebagai folder statis
```

## Debug

- Dev saja: `window.__dev = { loop, scenes, particles, juice, tweens, input, audio, config, modifiers, postfx, warpGrid }`.
- Pojok kanan atas (dev): FPS dan `ms` kerja per frame. H = hitbox (arena).
- Uji beban: di konsol, `import('/src/scenes/game/enemies.ts')` lalu `spawnEnemy(__dev.scenes.current, 'chaser', x, y)` berulang.

## Audio: relik, bukan neon

Sampel di `public/sfx/*.ogg` (CC0 + olahan REAPER). Sumber, kunci nada, dan perlakuan tiap SFX
ada di `public/sfx/CREDITS.md`; proyek sumber di `audio-src/fragile-delivery-sfx.rpp`, pembuat
layer di `tools/audio/`.

- Satu kunci untuk semua nada: **D minor / D Dorian**. Aksen < 2 dtk, momen besar < 3 dtk,
  total `public/sfx` < 2 MB. Stereo hanya accept/shatter/clear/seal (+ musik ambient).
- `src/systems/audio.ts` memuat sampel setelah `unlock()`; bila gagal dimuat, jatuh ke sintesis
  relik (sine/triangle harmonik bell 1/2,76/5,4 + echo feedback). **Jangan** pakai
  square/sawtooth untuk SFX delivery. Sisa SFX demo arena (`shoot explode twist dash boss`) boleh
  tetap arcade.
- Suara delivery hanya dipasang di `scenes/delivery/sounds.ts` lewat event, bukan panggilan
  langsung dari `index.ts`.
- Musik menu: loop `ambient.ogg` (drone kuil). Cadangan: drone Web Audio, bukan arpeggio.

## Aturan perubahan

- Ubah per fungsi/file kecil; jangan tulis ulang seluruh file.
- Jangan menambah library tanpa alasan kuat.
- Jaga file logika di bawah ~200 baris (`config.ts` pengecualian karena isinya data).
- Setelah perubahan: `npm run check` lalu `npm run build` harus bersih.
