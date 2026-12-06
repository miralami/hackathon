/**
 * Satu-satunya file "tema". Reskin = tulis ulang file ini, jangan sentuh kode lain.
 * File ini sengaja lebih dari 200 baris karena isinya data, bukan logika.
 */
import type { UpgradeDef } from './systems/upgrades'

export interface Palette {
  bg: string
  grid: string
  fg: string
  dim: string
  accent: string
  accent2: string
  danger: string
  good: string
}

export type PaletteKey = keyof Palette

/** Perilaku musuh yang sudah diimplementasikan di scenes/game/enemies.ts. */
export type EnemyBehavior = 'chase' | 'dash' | 'shoot' | 'split' | 'boss'

export interface EnemyDef {
  behavior: EnemyBehavior
  hp: number
  speed: number
  radius: number
  /** Jumlah sisi bentuk; < 3 = lingkaran. */
  sides: number
  color: PaletteKey
  score: number
  /** Nilai XP gem yang dijatuhkan. */
  xp: number
  /** Bobot peluang spawn. 0 = tidak spawn acak (mis. boss / anak split). */
  weight: number
  /** Mulai muncul di gelombang ke-berapa. */
  fromWave: number
  fireDelay?: number
  bulletSpeed?: number
  dashSpeed?: number
  splitInto?: string
  splitCount?: number
}

/**
 * Anggaran level (PIVOT, RENCANA.md). Damage: jatuh dari diam <= 5 tile dan lompat turun <= 2 tile aman;
 * jatuh 6 tile ~12; 7+ tile atau lompat turun >= 4 tile = 25; menyentuh '^' = 10; menabrak dinding di udara = 3.
 * '=' = batu altar (lompat masuk = kepingan, shardCost 25), soket wajib.
 * Aturan: altar menerima relik apa pun yang belum hancur (< 100); ruang salah 15-25 sebelum 99.
 * 3 level, semuanya memakai kepingan + soket (tutorial First Crack, Soft Landing, Orange Stone dibuang).
 */

/**
 * Level 1 Altar Stone (kepingan pertama): cekungan '=' 3 tile (kolom 3-5) tepat di depan spawn
 * (lompat masuk = kepingan, jalan masuk = tidak). Soket 1 (kolom 6) membuka jembatan '%' kolom 8-15 (8 tile:
 * lompat sprint menjangkau 7, jadi tidak bisa dilompati tanpa soket); di bawahnya lubang 4 tile dengan '^'
 * (jatuh = +10). Pantulan tidak sampai tepi kanan; pijakan kolom 8 membawa kurir kembali ke kiri. Soket 2-3
 * (kolom 18 dan 23) membuka segel '|' kolom 20 dan 25. Semua aset berjarak >= 1 tile (spacing.ts).
 * Wajib 3 x 25 = 75, jatuhan wajib 0. Ruang salah 99 - 75 = 24.
 */
const ALTAR_STONE = [
  '################################',
  '################################',
  '################################',
  '################################',
  '#...................|....|.....#',
  '#...................|....|.....#',
  '#...................|....|.....#',
  '#...................|....|.....#',
  '#...................|....|.....#',
  '#...................|....|.....#',
  '#...................|....|..RRR#',
  '#...................|....|..RRR#',
  '#P.....o..........o.|..o.|..RRR#',
  '###...###%%%%%%%################',
  '###===###.......################',
  '#########^^^^^^^################',
  '################################',
  '################################',
] as const

/**
 * Level 2 Thin Margin: satu-satunya cekungan '=' (kolom 2-3) tepat di depan spawn, jadi 3 kepingan dibawa
 * sejak awal (75). Rute melompati pilar 2 tile (kolom 8-9 dan 12-13) di atas lantai '^' (10 per sentuhan);
 * jembatan '%' kolom 14-21 (8 tile: lompat jalan menjangkau 6, sprint 7) di atas lubang 4 tile berisi '^'
 * (pantulan tidak sampai seberang; pijakan kolom 14 kembali ke pilar kiri). Urutan soket mengikuti rute:
 * s1 (kolom 4) segel kolom 6, s2 (di pilar kedua, kolom 12) jembatan, s3 (kolom 23) segel kolom 25.
 * Jarak s2 dan s3 ke jembatan sama (2,24); seals.ts memberi jembatan ke soket yang terbaca lebih dulu (s2).
 * Bagian kanan tidak bisa digeser: segel kolom 25 sudah di tepi zona bingkai altar (spacing.ts).
 * Wajib 3 x 25 = 75, jatuhan wajib 0. Ruang salah 24 = dua sentuhan hazard (+3 dinding) masih aman.
 */
const THIN_MARGIN = [
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '#........|...............|.....#',
  '#........|...............|.....#',
  '#........|...............|.....#',
  '#........|...............|..RRR#',
  '#........|...............|..RRR#',
  '#P...o...|....o.......eo.|..RRR#',
  '##..###.###..###%%%%%%##########',
  '##==###.###..###......##########',
  '#######.###..###......##########',
  '#######^###^^####.....##########',
  '#################^^^^^##########',
  '################################',
] as const

/**
 * Level 3 The Way Down: segel terakhir ada di LANTAI (trapdoor '|' horizontal, kolom 29-30) dan altar ada
 * tepat di bawah titik mulai. Tiga kepingan dari cekungan '=' (kolom 6-8). s1 (kolom 10) segel kolom 12,
 * s2 (kolom 15) jembatan '%' kolom 17-24, s3 (kolom 27) trapdoor. Turun pelan aman (jatuh 3 tile ke pijakan
 * shaft, lalu 5 tile ke terowongan); lompat masuk trapdoor dari atas = +12. Terowongan rendah (2 tile) kembali ke
 * kiri: menggoda untuk sprint (+2 tiap 0,5 dtk).
 * Lubang di bawah jembatan sengaja 4 tile dalam: pantulan '^' tidak sampai tepi kanan (jembatan tidak bisa
 * dilompati dengan memantul), dan pijakan kolom 17 selalu membawa kurir kembali ke kiri.
 * Wajib 3 x 25 = 75, jatuhan wajib 0. Ruang salah 24. Diuji headless (rute, pantulan, trapdoor).
 * Musuh: skeleton 'e' menjaga soket terakhir + trapdoor (bisa dirubuhkan dengan kepingan yang dilempar, lalu dipungut).
 * Demon 'd' menjaga ruang altar di bawah; ia tidak masuk terowongan rendah (enemies.ts), tetapi bola apinya masuk dan
 * bisa dilompati pendek. Di bawah kurir tidak punya kepingan lagi (ketiganya terpasang), jadi demon hanya dihindari.
 */
const THE_WAY_DOWN = [
  '################################',
  '################################',
  '################################',
  '################################',
  '#...........|..................#',
  '#...........|..................#',
  '#...........|..................#',
  '#...........|..................#',
  '#P........o.|..o.........e.o...#',
  '######...########%%%%%%%%####||#',
  '######===########........###...#',
  '##################.......###...#',
  '#..............###.......###.###',
  '#..............###^^^^^^^###.###',
  '#RRR...........#############.###',
  '#RRR....####.................###',
  '#RRR...d.....................###',
  '################################',
] as const

/**
 * Level 4 Stone Shell: dua kepingan dari cekungan '=' (kolom 2-3). s1 (kolom 5) membuka jembatan '%' kolom 7-14
 * (8 tile, lubang 4 tile berisi '^', pijakan kolom 7 baris 14). Setelah jembatan: lapangan datar tempat kura-kura
 * batu 't' berguling ke arah kurir (lompati saat ia gemetar masuk cangkang); cangkangnya kebal kepingan.
 * s2 (kolom 23) membuka segel '|' kolom 25 setinggi langit-langit, lalu altar. Wajib 2 x 25 = 50, ruang salah 49.
 * Setelah jembatan terbuka kura-kura bisa berguling melintasinya sampai tepi cekungan awal.
 */
const STONE_SHELL = [
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '#........................|.....#',
  '#........................|.....#',
  '#........................|.....#',
  '#........................|.....#',
  '#........................|..RRR#',
  '#........................|..RRR#',
  '#P...o.............t...o.|..RRR#',
  '##..###%%%%%%%%#################',
  '##==###........#################',
  '########.......#################',
  '########.......#################',
  '########^^^^^^^#################',
  '################################',
] as const

/**
 * Level 5 Watching Dark: dua kepingan (cekungan '=' kolom 2-3), s1 (kolom 5) membuka jembatan '%' kolom 7-14,
 * s2 (kolom 21) membuka segel '|' kolom 25, lalu altar. Dua mata 'i' menembakkan laser bergantian sepanjang
 * aula sampai tile padat pertama: mata atas (kolom 1, baris 8) setinggi lompatan penuh, jadi lompat tinggi
 * (termasuk membanting batu altar) harus menunggu jedanya; mata bawah (kolom 24, baris 11) menyapu lantai sampai
 * titik mulai, jadi dilompati pendek. Hantu 'g' menembus dinding dan menerjang. Wajib 2 x 25 = 50, ruang salah 49.
 */
const WATCHING_DARK = [
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '#........................|.....#',
  '#........................|.....#',
  '#..................g.....|.....#',
  '#i.......................|.....#',
  '#........................|..RRR#',
  '#........................|..RRR#',
  '#P...o...............o..i|..RRR#',
  '##..###%%%%%%%%#################',
  '##==###........#################',
  '########.......#################',
  '########.......#################',
  '########^^^^^^^#################',
  '################################',
] as const

/**
 * Level 6 Cracked Ascent (Pivot 2, `abilities: true`): level pertama dengan kemampuan dari retak.
 * Kepingan pertama dari cekungan '=' kolom 4-5 (bawah) membawa damage ke 25 = double jump. Satu-satunya jalan
 * adalah tebing 5 tile di kolom 14 (lompat biasa naik 3 tile, double jump 5, tidak 6). Di atas: s1 (kolom 16)
 * membuka segel '|' kolom 18, kepingan kedua dari cekungan kolom 20-21 (damage 50 = dash), s2 (kolom 23) membuka
 * segel kolom 25, lalu altar. Kedua segel setinggi langit-langit (baris 2-7), jadi double jump tidak melewatinya.
 * Wajib 2 x 25 = 50, ruang salah 49. Diuji headless: clear dengan double jump, tebing tidak terjangkau tanpanya.
 */
const CRACKED_ASCENT = [
  '################################',
  '################################',
  '##############....|......|.....#',
  '##############....|......|.....#',
  '##############....|......|.....#',
  '##############....|......|..RRR#',
  '#.................|......|..RRR#',
  '#...............o.|....o.|..RRR#',
  '#.............######..##########',
  '#.............######==##########',
  '#.............##################',
  '#.............##################',
  '#P............##################',
  '####..##########################',
  '####==##########################',
  '################################',
  '################################',
  '################################',
] as const

/**
 * Level 7 Stepping Stones: tiga kepingan dari cekungan '=' (kolom 2-3). s1 (kolom 5) membuka segel kolom 7.
 * Batu pijakan selebar 1 tile (kolom 11 dan 14) di atas lubang berisi '^'. Mata bawah 'i' (kolom 19, baris 11)
 * menyapu batu setinggi badan; balok 1 tile di kolom 8 menahan lasernya (awal level aman) sekaligus jadi tempat
 * berdiri di atas laser: tunggu tembakan selesai, lalu menyeberang dalam jeda ~1,4 dtk. Mata atas (kolom 1, baris 8)
 * menghukum lompatan tinggi, termasuk saat membanting. Hantu 'g' di atas batu. s2 (kolom 17) membuka segel
 * kolom 20; s3 (kolom 23) membuka segel kolom 25, lalu altar. Wajib 3 x 25 = 75, ruang salah 24.
 * Diuji headless: clear dengan menunggu jeda laser; menyeberang tanpa menunggu = relik pecah.
 */
const STEPPING_STONES = [
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '#......|............|....|.....#',
  '#......|............|....|.....#',
  '#......|.....g......|....|.....#',
  '#i.....|............|....|.....#',
  '#......|............|....|..RRR#',
  '#......|............|....|..RRR#',
  '#P...o.|#........o.i|..o.|..RRR#',
  '##..#####..#..#..###############',
  '##==#####..#..#..###############',
  '#########..#..#..###############',
  '#########^^#^^#^^###############',
  '################################',
  '################################',
] as const

/**
 * Level 8 Rolling Thunder: Stone Shell + Watching Dark sekaligus. Dua kepingan (cekungan '=' kolom 2-3), s1 (kolom 5)
 * membuka jembatan '%' kolom 7-14. Balok di kolom 15 menahan laser mata bawah (kolom 24) supaya jembatan aman dan jadi
 * tempat menunggu; di aula kura-kura 't' berguling, dua hantu 'g' menerjang, mata atas (kolom 1, baris 8) menghukum
 * lompatan tinggi. s2 (kolom 21) membuka segel kolom 25, lalu altar. Wajib 2 x 25 = 50, ruang salah 49.
 */
const ROLLING_THUNDER = [
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '#........................|.....#',
  '#.....................g..|.....#',
  '#.............g..........|.....#',
  '#i.......................|.....#',
  '#........................|..RRR#',
  '#........................|..RRR#',
  '#P...o.........#.t...o..i|..RRR#',
  '##..###%%%%%%%%#################',
  '##==###........#################',
  '########.......#################',
  '########.......#################',
  '########^^^^^^^#################',
  '################################',
] as const

/**
 * Level 9 Second Wind (`abilities`, musuh): tiga tingkat, dipisah tebing 5 tile (hanya double jump). Dua kepingan
 * dari cekungan '=' bawah (kolom 4-5); skeleton 'e' berpatroli di lantai bawah. Mata (kolom 1, baris 11) menyapu
 * tebing pertama, mata kedua (kolom 20, baris 6) menyapu tebing kedua: tunggu jeda sebelum double jump. Hantu 'g'
 * di udara. s1 (kolom 16) membuka segel kolom 18, s2 (kolom 22) membuka segel kolom 24, lalu altar.
 * Wajib 2 x 25 = 50, ruang salah 49.
 */
const SECOND_WIND = [
  '################################',
  '################################',
  '#.................|.....|...RRR#',
  '#.........g.......|.....|...RRR#',
  '#.................|...o.|...RRR#',
  '#.................|..###########',
  '#.................|.i###########',
  '#.................|..###########',
  '#.................|..###########',
  '#...............o.|..###########',
  '#..............#################',
  '#i.............#################',
  '#..............#################',
  '#..............#################',
  '#P.......e.....#################',
  '####..##########################',
  '####==##########################',
  '################################',
] as const

/**
 * Level 10 Last Delivery (`abilities`, musuh): ujian akhir. Tiga kepingan (cekungan '=' kolom 3-4), mata (kolom 1,
 * baris 8) menghukum lompatan saat membanting dan di ruang tengah. s1 (kolom 6) membuka segel kolom 8; skeleton 'e'
 * (lempar F lalu pungut), hantu 'g'. Tebing 5 tile (kolom 16) hanya dengan double jump. s2 (kolom 18) membuka segel
 * kolom 20 dan laser mata kanan (kolom 30, baris 6) langsung menyapu jalan atas setinggi badan: pasang saat jeda,
 * berlindung di atas balok kolom 22, lalu s3 (kolom 25) membuka trapdoor kolom 27-28. Turun ke ruang altar ber-demon
 * (semburan + bola api). Wajib 3 x 25 = 75, ruang salah 24. Diuji headless: clear 75; tanpa menunggu laser = pecah.
 */
const LAST_DELIVERY = [
  '################################',
  '################################',
  '#.......|...........|..........#',
  '#.......|...g.......|..........#',
  '#.......|...........|..........#',
  '#.......|...........|..........#',
  '#.......|.........o.|.#..o....i#',
  '#.......|.......###########||###',
  '#i......|.......###########..###',
  '#.......|.......###########..###',
  '#.......|.......###########..###',
  '#P....o.|...e...##.............#',
  '###..#############.........#####',
  '###==#############.RRR.........#',
  '##################.RRR.........#',
  '##################.RRR...d.....#',
  '################################',
  '################################',
] as const

export const config = {
  title: 'FRAGILE DELIVERY',
  subtitle: 'To save the relic, you must break it.',
  /** Lore singkat di layar judul (Inggris). */
  lore: [
    'The relic anchors the world. Seals open only to its own shards.',
    'The altar takes any relic that still holds together. Only shards open the seals.',
  ],

  /** Resolusi logis. Canvas diskalakan ke jendela dengan letterbox. */
  view: { w: 960, h: 540 },

  palette: {
    bg: '#05060a',
    grid: '#16204a',
    fg: '#e8f0ff',
    dim: '#5b6b8c',
    accent: '#3ef0c8',
    accent2: '#8b6cff',
    danger: '#ff4d6d',
    good: '#ffe066',
  } satisfies Palette,

  /** Efek layar. Matikan yang berat bila FPS turun. */
  fx: {
    /** Mati: bloom membuat pixel-art fantasi pucat. */
    bloom: false,
    bloomStrength: 0.8,
    vignette: 0.55,
    scanlines: 0.07,
    warpGrid: true,
    /** Matikan bloom otomatis bila kerja per frame > 14 ms selama 3 detik. */
    autoDegrade: true,
  },

  texts: {
    play: 'PLAY',
    platformer: 'DEMO PLATFORMER',
    retry: 'ULANGI',
    menu: 'MENU',
    hint: 'WASD: gerak  ·  klik / SPACE: tembak  ·  SHIFT: dash  ·  E: reverse  ·  M: suara',
    best: 'TERBAIK',
    score: 'SKOR',
    gameOver: 'GAME OVER',
    twistReady: 'REVERSE SIAP',
    twistActive: 'REVERSE!',
    twistCharging: 'REVERSE',
    muteOn: 'SOUND: ON',
    muteOff: 'SOUND: OFF',
    timeLeft: 'WAKTU',
    newBest: 'REKOR BARU',
    wave: 'GELOMBANG',
    boss: 'BOS DATANG',
    bossDown: 'BOS TUMBANG',
    levelUp: 'NAIK LEVEL',
    pickUpgrade: 'PILIH UPGRADE',
    pickHint: 'klik kartu atau tekan 1 / 2 / 3',
    combo: 'COMBO',
    level: 'LV',
    debugInvert: 'INV',
    debugOne: 'ONE',
    debugFlip: 'FLIP',
    debugGhost: 'GHOST',
    debugLink: 'LINK',
    tutorial: 'TUTORIAL',
    /** Baris petunjuk di bawah menu judul. */
    menuHint: 'Click to focus  ·  Up/Down + Enter to choose  ·  M to mute',
    levels: 'LEVELS',
    almanac: 'ALMANAC',
    back: 'BACK',
    paused: 'PAUSED',
    resume: 'RESUME',
    restartLevel: 'RESTART LEVEL',
    pauseHint: 'Esc resume  ·  Up/Down + Enter',
    levelsTitle: 'CHOOSE AN ALTAR',
    levelsHint: 'Left/Right choose  ·  Enter play  ·  Esc back',
    locked: 'LOCKED',
    lockedLine: 'Deliver the previous relic first.',
    notDelivered: 'Not delivered yet',
    bestWasted: 'Best: wasted',
    almanacTitle: 'THE ALMANAC',
    almanacHint: 'Left/Right turn page  ·  Esc back',
    /** Kredit aset gambar (lihat art/CREDITS.md). */
    credits: 'All visual assets drawn by the team in Piskel (piskelapp.com)',
    platformHint: 'A/D: gerak  ·  W / SPACE: lompat  ·  G: balik gravitasi  ·  ESC: menu',
    coins: 'KOIN',
    levelClear: 'LEVEL SELESAI',
  },

  /** Stat awal pemain. Upgrade mengubah salinannya, bukan objek ini. */
  player: {
    radius: 12,
    speed: 320,
    hp: 3,
    maxHp: 3,
    fireDelay: 0.16,
    bulletSpeed: 820,
    bulletRadius: 4,
    bulletLife: 0.9,
    damage: 1,
    shots: 1,
    spread: 0.16,
    pierce: 0,
    magnet: 110,
    orbiters: 0,
    dashSpeed: 1000,
    dashTime: 0.13,
    dashCooldown: 0.8,
    invulnTime: 1.1,
  },

  /** Arketipe musuh: data saja, perilaku dipilih lewat `behavior`. */
  enemies: {
    chaser: { behavior: 'chase', hp: 1, speed: 105, radius: 13, sides: 0, color: 'danger', score: 10, xp: 1, weight: 10, fromWave: 1 },
    dasher: { behavior: 'dash', hp: 2, speed: 60, radius: 12, sides: 3, color: 'good', score: 20, xp: 2, weight: 5, fromWave: 2, dashSpeed: 560 },
    shooter: { behavior: 'shoot', hp: 3, speed: 70, radius: 15, sides: 5, color: 'accent2', score: 30, xp: 3, weight: 3, fromWave: 3, fireDelay: 2.2, bulletSpeed: 230 },
    splitter: { behavior: 'split', hp: 4, speed: 62, radius: 22, sides: 4, color: 'danger', score: 40, xp: 3, weight: 3, fromWave: 4, splitInto: 'mini', splitCount: 3 },
    mini: { behavior: 'chase', hp: 1, speed: 150, radius: 8, sides: 4, color: 'danger', score: 5, xp: 1, weight: 0, fromWave: 99 },
    boss: { behavior: 'boss', hp: 90, speed: 42, radius: 44, sides: 8, color: 'danger', score: 1000, xp: 25, weight: 0, fromWave: 99, fireDelay: 1.4, bulletSpeed: 210 },
  } satisfies Record<string, EnemyDef>,

  /** Ritme permainan: gelombang berdurasi tetap, bos tiap N gelombang. */
  waves: {
    duration: 22,
    bossEvery: 4,
    spawnDelay: 0.9,
    spawnDelayMin: 0.18,
    /** Pengali jeda spawn tiap gelombang (< 1 = makin padat). */
    ramp: 0.88,
    maxAlive: 80,
  },

  /** Kurva XP: kebutuhan level n = base * growth^(n-1). */
  xp: { base: 5, growth: 1.45, gemLife: 12 },

  combo: { window: 2.4, killsPerStep: 6, maxMult: 8 },

  /** Mekanik twist contoh: membalik arah musuh + skor ganda. */
  twist: { duration: 6, cooldown: 12, fleeSpeed: 130, scoreMult: 2 },

  /** Pilihan saat naik level. Efek deklaratif terhadap stat pemain. */
  upgrades: [
    { id: 'rapid', name: 'Rapid Fire', desc: 'Tembak 18% lebih cepat', effects: [{ stat: 'fireDelay', mul: 0.82, min: 0.04 }] },
    { id: 'multi', name: 'Split Shot', desc: '+1 peluru per tembakan', max: 5, effects: [{ stat: 'shots', add: 1 }] },
    { id: 'power', name: 'Overcharge', desc: '+1 damage peluru', effects: [{ stat: 'damage', add: 1 }] },
    { id: 'pierce', name: 'Piercing', desc: 'Peluru tembus +1 musuh', max: 3, effects: [{ stat: 'pierce', add: 1 }] },
    { id: 'speed', name: 'Thrusters', desc: 'Gerak 12% lebih cepat', max: 4, effects: [{ stat: 'speed', mul: 1.12 }] },
    { id: 'magnet', name: 'Magnet', desc: 'Jangkauan tarik gem +50%', max: 4, effects: [{ stat: 'magnet', mul: 1.5 }] },
    { id: 'dash', name: 'Blink', desc: 'Cooldown dash -25%', max: 3, effects: [{ stat: 'dashCooldown', mul: 0.75, min: 0.2 }] },
    { id: 'vital', name: 'Vitality', desc: '+1 nyawa maksimum dan pulih 1', max: 3, weight: 0.7, effects: [{ stat: 'maxHp', add: 1 }, { stat: 'hp', add: 1 }] },
    { id: 'orbit', name: 'Orbit Blade', desc: '+1 pisau yang mengitari kamu', max: 4, weight: 0.8, effects: [{ stat: 'orbiters', add: 1 }] },
  ] satisfies readonly UpgradeDef[],

  /** Demo platformer (scenes/platform.ts). Level = ASCII, lihat systems/tilemap.ts. */
  platform: {
    tile: 30,
    /** # padat, ^ duri, c koin, P pemain, X pintu keluar. */
    level: [
      '################################',
      '#..............................#',
      '#...c.c.c.c.c.c.c.c.c.c........#',
      '#...........................X..#',
      '#.........................######',
      '#..............................#',
      '#...................c.c.c......#',
      '#..................######......#',
      '#..............................#',
      '#............c.c.c.............#',
      '#...........######.............#',
      '#..............................#',
      '#.....c.c......................#',
      '#....#####.....................#',
      '#.......................c.c....#',
      '#..P.........^^^^^^............#',
      '################################',
      '################################',
    ],
    sprites: {
      /** Palet karakter sprite -> kunci warna di palette. */
      palette: { A: 'accent', B: 'bg', F: 'fg', G: 'good' } as Record<string, PaletteKey>,
      idle: [
        ['..AAAA..', '.AAAAAA.', '.ABAABA.', '.AAAAAA.', '..AAAA..', '.AAAAAA.', '.A.AA.A.', '..A..A..'],
        ['........', '..AAAA..', '.AAAAAA.', '.ABAABA.', '.AAAAAA.', '.AAAAAA.', '.A.AA.A.', '..A..A..'],
      ],
      run: [
        ['..AAAA..', '.AAAAAA.', '.ABAABA.', '.AAAAAA.', '..AAAA..', '.AAAAAA.', '..AA.A..', '.A....A.'],
        ['..AAAA..', '.AAAAAA.', '.ABAABA.', '.AAAAAA.', '..AAAA..', '.AAAAAA.', '.A.AA...', '..A..A..'],
      ],
      coin: [['.GG.', 'GFGG', 'GGGG', '.GG.']],
    },
  },

  /**
   * Fragile Delivery (scenes/delivery). Relik di tas; antar ke altar sebelum hancur (damage < 100).
   * Pemilik sub-bagian: levels = Level (#2), colors = Low-spec/Art (#3/#4),
   * texts = siapa pun yang menambah teks (bahasa Inggris), sisanya Lead (#1).
   */
  delivery: {
    tile: 30,
    /** Karakter tile padat. '=' batu altar, '~' foam, '^' hazard, '|' segel, '&' jembatan terbuka. */
    solid: '#=~^|&',
    /**
     * Level 32x18. '#' padat, P kurir, R zona altar, '=' batu altar (kepingan), '~' foam, '^' hazard,
     * 'o' soket, '%' jembatan glitch, '|' segel. Desain dan hitungan anggaran di atas `config`.
     */
    /**
     * Pivot 2: abilities = kemampuan dari retak aktif di level ini (wajib false di L1-L3: double jump/dash
     * melompati jembatan 8 tile); enemies = level bermusuh (minimal margin 25, jadi maksimal 2 soket).
     */
    levels: [
      { name: 'Altar Stone', hint: 'Jump hard onto the altar stone to break off a shard. Press E at a socket.', goal: 'Break shards off the relic to open the way. Deliver it before it shatters.', slamHint: true, abilities: false, enemies: false, rows: ALTAR_STONE },
      { name: 'Thin Margin', hint: 'A skeleton guards the far side. Jump over it, or throw a shard (F) to fell it and pick the shard up again.', goal: '', slamHint: false, abilities: false, enemies: true, rows: THIN_MARGIN },
      { name: 'The Way Down', hint: 'A skeleton guards the trapdoor: fell it with a thrown shard (F). Below, a demon guards the altar. Hop its fire.', goal: '', slamHint: false, abilities: false, enemies: true, rows: THE_WAY_DOWN },
      { name: 'Stone Shell', hint: 'A stone turtle rolls at anything ahead of it. Jump when it shivers into its shell. Thrown shards bounce off.', goal: '', slamHint: false, abilities: false, enemies: true, rows: STONE_SHELL },
      { name: 'Watching Dark', hint: 'Eyes in the walls fire across the hall. Hop the low beam, never jump into the high one. A ghost hunts you.', goal: '', slamHint: false, abilities: false, enemies: true, rows: WATCHING_DARK },
      { name: 'Cracked Ascent', hint: 'Too high to jump. Slam a shard loose: a cracked relic lets you jump again in mid-air.', goal: '', slamHint: false, abilities: true, enemies: false, rows: CRACKED_ASCENT },
      { name: 'Stepping Stones', hint: 'Single stones over red crystals. A low beam sweeps the stones, a high one punishes big jumps: wait it out, then hop.', goal: '', slamHint: false, abilities: false, enemies: true, rows: STEPPING_STONES },
      { name: 'Rolling Thunder', hint: 'A rolling shell, two hunting ghosts and two eyes at once. Jump the roll and the low beam, throw shards (F) at the ghosts.', goal: '', slamHint: false, abilities: false, enemies: true, rows: ROLLING_THUNDER },
      { name: 'Second Wind', hint: 'Fell the skeleton, then double jump up two walls. An eye watches each climb: jump between its beams.', goal: '', slamHint: false, abilities: true, enemies: true, rows: SECOND_WIND },
      { name: 'Last Delivery', hint: 'Everything at once. Eyes guard the start and the high road, a ghost hunts, a demon waits below the trapdoor.', goal: '', slamHint: false, abilities: true, enemies: true, rows: LAST_DELIVERY },
    ],
    /** Efek permukaan pada damage benturan: round(dasar * mul) + bonus (lihat surfaces.ts). */
    surfaces: {
      plate: { char: '=', mul: 1, bonus: 5 },
      foam: { char: '~', mul: 0.5, bonus: 0 },
      hazard: { char: '^', mul: 1.5, bonus: 0 },
    },
    courier: { w: 18, h: 22 },
    /**
     * Relik di tas: damage dari gerak kurir (lompat datar mendarat ~640 px/s; jatuh dari diam:
     * 5 tile ~755, 6 tile ~830, 7+ tile 900). Jatuh <= 5 tile atau lompat turun <= 2 tile aman.
     */
    relic: {
      /** Damage mendarat dari kecepatan (px/s), cek dari atas ke bawah; dikali surfaceAt (foam x0.5). */
      impacts: [
        { speed: 890, add: 25 },
        { speed: 800, add: 12 },
      ],
      /**
       * Menabrak dinding saat di udara dengan |vx| >= wallSpeed. Di atas kecepatan jalan (260), jadi hanya
       * momentum sprint/lemparan yang dihitung ceroboh; turun pelan ke shaft sempit tidak kena.
       */
      wallSpeed: 280,
      wallAdd: 3,
      /** Menyentuh '^': damage tetap + terpental (lebih tinggi dari lompatan: ~3.7 tile, selalu bisa keluar). */
      hazardAdd: 10,
      hazardBounce: 650,
      hazardCooldown: 0.8,
    },
    impactCooldown: 0.35,
    /**
     * PIVOT: relik di tas. Kepingan = mendarat di batu altar '=' dengan kecepatan >= slamSpeed.
     * Satu kepingan menambah damage tetap shardCost. Lompat di lantai datar mendarat ~640 px/s,
     * jadi slamSpeed di atasnya: lompat turun ke cekungan '=' sedalam 1 tile (~724) = banting,
     * berjalan turun (~340) = tidak.
     */
    shardCost: 25,
    slamSpeed: 700,
    /**
     * Tile pivot. Kunci = tile tertutup, *Open = setelah soket terisi. Pivot 2 (dipesan Kontrak 3, diisi movers.ts):
     * oneWay '-' padat hanya dari atas, fragile 'c' runtuh lalu kembali, spring 'u' pegas, mover 'm' bergerak.
     */
    tiles: {
      socket: 'o', socketFilled: 'O', bridge: '%', bridgeOpen: '&', seal: '|', sealOpen: ':',
      oneWay: '-', fragile: 'c', spring: 'u', mover: 'm',
    },
    /** Radius (tile) soket membuka jembatan/segel terdekat miliknya. */
    socketRadius: 4,
    /** Jarak (px) kurir ke soket untuk menekan E. */
    socketRange: 46,
    /** Shift = sprint: lebih cepat, tapi tiap `interval` dtk di tanah relik +`add` (terbuang). */
    sprint: { speedMul: 1.6, interval: 0.5, add: 2 },
    /** Batas state artefak (damage minimum). */
    states: { chipped: 25, cracked: 50, critical: 80, shattered: 100 },
    scanTime: 1,
    /** Lama pesan receiver tampil (detik). */
    messageTime: 2.5,
    /** Lama layar intro level (detik, bisa dilewati). */
    introTime: 2,
    /** Detik waktu main sebelum bar petunjuk kontrol memudar (1 dtk), supaya lantai bawah tidak tertutup. */
    hintTime: 6,
    /** Freeze sesaat saat artefak pecah sebelum layar gagal (detik). */
    shatterFreeze: 0.6,
    /**
     * Retak mengubah dunia (brief): CRACKED (50+) warna bergeser + glitch sesekali; CRITICAL (80+) lebih kuat,
     * layar bergetar, dan input gerak tertunda criticalLag detik (aturan, bukan hanya tampilan).
     */
    crackFx: { tintColor: '#b48cf0', crackedTint: 0.3, criticalTint: 0.4, crackedEvery: 4, criticalEvery: 1.8, glitchDur: 0.16, criticalLag: 0.12 },
    /**
     * PIVOT 2 (Kontrak 3; angka dan pengukuran di USULAN_PIVOT2.md). Kemampuan terbuka saat damage >= at,
     * hanya di level abilities: true. Jangkauan terukur: double jump 10 tile / tebing 5 tile;
     * lompat + dash 8 tile; double jump + dash 13 tile.
     */
    abilities: {
      doubleJump: { at: 25, speedMul: 0.85 },
      /** SHIFT ditekan saat di udara (di tanah SHIFT tetap sprint). Gravitasi mati selama `time` detik. */
      dash: { at: 50, speed: 420, time: 0.15 },
      wallCling: { at: 75 },
    },
    /**
     * Scar antar level (run.ts). par = soket x shardCost. Scar keluar = floor(scarRate x (damage akhir - par)),
     * dibatasi 99 - par - minMargin di level berikutnya (enemyMinMargin bila bermusuh). Run dihitung untuk
     * ending hanya bila dimulai dari L1. Ending dari total waste run (damage baru di atas par tiap level).
     */
    run: {
      scarRate: 0.5,
      minMargin: 10,
      enemyMinMargin: 25,
      endings: [
        { id: 'mended', maxWaste: 15 },
        { id: 'scarred', maxWaste: 60 },
        { id: 'dust', maxWaste: 999 },
      ],
    },
    /**
     * Musuh (enemies.ts): sentuhan = +touchAdd terbuang lalu kebal `invuln` detik. chars = karakter spawn di level.
     * Echo (echo.ts): satu hantu tiap echoEvery damage terbuang di level itu (maks echoMax), mulai level indeks
     * echoFrom (1 = L2; L1 tutorial bebas Echo), muncul echoDistance px dari kurir, jeda echoGrace dtk sebelum menerjang.
     * Antar dua Echo minimal echoGap dtk, supaya kena Echo tidak langsung memanggil Echo berikutnya (spiral).
     */
    enemies: {
      touchAdd: 6, invuln: 1, echoEvery: 10, echoMax: 3, echoFrom: 1, echoDistance: 280, echoGrace: 1.2, echoGap: 8,
      chars: { patroller: 'e', demon: 'd', turtle: 't', ghost: 'g', eye: 'i', drifter: 'f', sentinel: 's' },
      /**
       * Patroller = skeleton (art/export/skeleton.png, 12 frame 16x16 digambar 2x). Bolak-balik, berbalik di dinding
       * atau tepi (jembatan tertutup = tepi). Kurir di depan dalam `sight` px: angkat pedang `windup` dtk (peringatan),
       * tusuk `thrust` dtk sejauh `reach` px di depan badan sambil maju `lunge` px/dtk, pulih `recover` dtk, lalu jeda `cool` dtk.
       * Kurir di belakang dalam `turnNear` px: skeleton berbalik. Kena = +touchAdd terbuang + terlempar (knockX/knockY; knockX di bawah wallSpeed supaya terlempar ke dinding tidak menambah retak).
       */
      skeleton: {
        w: 18, h: 28, speed: 42, turnPause: 0.5, sight: 56, turnNear: 50, lunge: 80,
        windup: 0.45, thrust: 0.22, recover: 0.4, cool: 0.9, reach: 30, knockX: 240, knockY: 330,
      },
      /**
       * Demon (L3, art/export/demon.png, susunan frame sama dengan skeleton): lebih cepat, membuka mulut lebih lama,
       * lalu menyembur api `reach` px di depan badan tanpa maju (lunge 0). Angka sama arti dengan skeleton.
       */
      demon: {
        w: 18, h: 28, speed: 56, turnPause: 0.4, sight: 56, turnNear: 50, lunge: 0,
        windup: 0.55, thrust: 0.4, recover: 0.45, cool: 1.1, reach: 40, knockX: 240, knockY: 330,
      },
      /**
       * Bola api demon (fireball.ts, art/export/fireball.png 8 frame 8x8 digambar 2x: terbang 0-3, ledak 4-7).
       * Ditembakkan bila kurir sejajar di depan, lebih jauh dari `sight` demon tetapi dalam `range` px: buka mulut
       * `cast` dtk lalu terbang `speed` px/dtk (maks `life` dtk), ledakan `boom` dtk, jeda `cool` dtk. Kena = +touchAdd.
       */
      /**
       * Kura-kura batu (L4, art/export/turtle.png 15 frame 16x16): jalan lambat; kurir di depan dalam `sight` px =
       * gemetar masuk cangkang `windup` dtk lalu berguling `lunge` px/dtk sampai terhalang (maks `thrust` dtk),
       * pusing `recover` dtk. Hanya gulingan yang melukai (+touchAdd, idleSafe: sentuhan saat jalan/pusing aman,
       * supaya kurir tidak terjepit di dinding). Cangkang kebal lemparan (armored): kepingan memantul.
       */
      turtle: {
        w: 28, h: 24, speed: 24, turnPause: 0.8, sight: 210, turnNear: 60, lunge: 320, armored: true, idleSafe: true,
        windup: 0.6, thrust: 3, recover: 0.9, cool: 1, reach: 0, knockX: 240, knockY: 330,
      },
      /**
       * Hantu (L5, art/export/ghost.png 12 frame 16x16): menembus dinding, mengejar `speed` px/dtk bila kurir dalam
       * `wake` px; dalam `sight` px beraura `charge` dtk lalu menerjang `dash` px/dtk selama `dashTime`, pulih
       * `recover`, jeda `cool`. Sentuhan = +touchAdd. Rubuh oleh lemparan kepingan.
       */
      ghost: { w: 20, h: 22, speed: 46, wake: 340, sight: 120, charge: 0.55, dash: 330, dashTime: 0.45, recover: 0.6, cool: 1.4 },
      /**
       * Mata (L5, art/export/eye.png 9 frame 16x16): diam `idle` dtk, cincin merah + garis bidik `charge` dtk,
       * laser `fire` dtk setebal 2 x `half` px lurus sampai tile padat pertama. Mata ke-n mulai n x `stagger` dtk
       * kemudian. Hanya laser yang melukai (+touchAdd). Rubuh oleh lemparan kepingan.
       */
      eye: { w: 24, h: 28, idle: 2, charge: 0.8, fire: 0.55, half: 5, stagger: 1.4 },
      fireball: { range: 270, cast: 0.5, speed: 190, life: 3, boom: 0.32, cool: 2.4 },
    },
    /**
     * F = lempar kepingan (throw.ts): lontar `speed` px/dtk ke arah hadap, naik `lift` px/dtk, gravitasi `gravity`.
     * Kena musuh = rubuh, kepingan memantul (vx x -bounce). Kepingan diam bisa dipungut setelah `pickupDelay` dtk.
     */
    throw: { speed: 460, lift: 160, gravity: 1400, bounce: 0.3, pickupDelay: 0.35 },
    /** Resolusi dunia per damage minimum (dicek dari atas ke bawah). */
    lowSpec: [
      { min: 80, w: 320, h: 180 },
      { min: 50, w: 480, h: 270 },
      { min: 0, w: 960, h: 540 },
    ],
    colors: {
      courier: '#3ef0c8',
      glass: '#8fd3ff',
      receiver: '#7d8597',
      receiverDark: '#1c2130',
      /** Cahaya altar saat diam. */
      altarIdle: '#c9a7ff',
      floor: '#16204a',
      floorTop: '#5b6b8c',
      backdrop: '#111833',
      plate: '#ff9f43',
      plateDark: '#7a4a1c',
      foam: '#7be0c3',
      foamDark: '#2c6b5c',
      hazard: '#ff6b6b',
      hazardDark: '#5c1f2a',
      /** Pivot: kepingan, soket, jembatan glitch, segel, bagian meter yang terbuang. */
      shard: '#8fd3ff',
      socket: '#c9a7ff',
      socketDark: '#3a2a5c',
      bridge: '#c9a7ff',
      seal: '#c9a7ff',
      sealDark: '#2a1f45',
      wasted: '#ff6b6b',
    },
    /** Halaman The Almanac (menu). icon: gambar kecil di halaman (lihat scenes/almanac.ts). */
    almanac: [
      { title: 'The Relic', icon: 'relic', lines: [
        'The relic anchors the world. You carry it in your hands.',
        "Every seal on the road opens only to the relic's own shards.",
        'To save the relic, you must break it.',
      ] },
      { title: 'Shards & Sockets', icon: 'shard', lines: [
        'Jump hard into an altar stone to break off a shard (+25).',
        'Stand by a socket and press E to place it.',
        'A filled socket opens its bridge, its wall seal, or its floor.',
      ] },
      { title: 'Thrown Shards', icon: 'shard', lines: [
        'Press F to throw a shard. It fells a skeleton or a demon in one hit.',
        'The shard is not lost: walk over it to pick it up again.',
        'Mind where it lands. A shard in a thorn pit costs relic to retrieve.',
      ] },
      { title: 'Careless Cracks', icon: 'crack', lines: [
        'Hard landings, red thorns, flying into walls, and sprinting (SHIFT)',
        'crack the relic for nothing. That damage is wasted.',
        'Less waste, better rank: Perfect Fracture, Clean Break, Rough Delivery.',
      ] },
      { title: 'Three Endings', icon: 'relic', lines: [
        'Careless cracks follow you to the end of the road.',
        'All your wasted damage, added up from Level 1, decides what the last altar',
        'receives: a mended relic, a scarred one, or only dust.',
      ] },
      { title: 'The Breaking Point', icon: 'meter', lines: [
        'At 100 damage the relic shatters and the world collapses.',
        'Take only the shards you need: one slam too many is fatal.',
        'The world breaks with it: at 80, even your controls start to lag.',
      ] },
      { title: 'Controls', icon: 'keys', lines: [
        'A/D or arrows: move  ·  SPACE/W: jump (hold for higher)',
        'SHIFT: sprint (cracks the relic)  ·  E: place shard',
        'F: throw shard  ·  R: restart level  ·  ESC: pause  ·  M: mute',
      ] },
    ],
    texts: {
      damage: 'DAMAGE',
      scanning: 'Scanning...',
      tooIntact: 'Too intact. The altar cannot read an unbroken relic.',
      accepted: 'The altar reads the cracks. Relic accepted.',
      tooDamaged: 'Too many careless cracks. The altar refuses it. Press R.',
      shattered: 'The relic shattered. The world collapsed.',
      levelLabel: 'LEVEL',
      clear: 'RELIC ACCEPTED',
      fail: 'SHATTERED',
      /** Ending lama: dipakai bila run tidak dihitung (dimulai dari L2/L3 lewat Level Select, run.counted false). */
      ending: 'THE WORLD HOLDS',
      endingLine: 'The relic rests on the altar, cracked but whole. The world stays a little broken.',
      /**
       * Tiga ending run (run.ts, ambang di config.delivery.run.endings). tone: gold | gem | dust.
       * relic = frame relic_states di atas panel (-1 = utuh berkilau, 5 = pecah). Desain layar dari branch
       * delivery/endings (willsyh), disesuaikan ke Kontrak 3.
       */
      endings: {
        mended: { name: 'MENDED', line: 'The cracks seal into gold seams. The relic is whole again.', tone: 'gold', relic: -1 },
        scarred: { name: 'SCARRED', line: 'It holds, but the scars stay. So does the world.', tone: 'gem', relic: 3 },
        dust: { name: 'DUST', line: 'The altar receives only dust. The world forgets what it was.', tone: 'dust', relic: 5 },
      },
      /** Statistik layar ending (v.run). */
      statSlams: 'Slams',
      statScars: 'Scars carried',
      practice: 'Practice run. Start from Level 1 to earn an ending.',
      /** HUD Pivot 2 (abilityHud.ts): kemampuan, scar, dan layar intro. */
      abilityNames: { doubleJump: 'DOUBLE JUMP', dash: 'DASH', wallCling: 'WALL CLING' },
      abilityHow: { doubleJump: 'SPACE again in the air', dash: 'SHIFT in the air', wallCling: '' },
      abilityUnlocked: 'UNLOCKED',
      echoNotice: 'ECHO · your wasted cracks come back for you',
      scar: 'SCAR',
      scarIntro: 'Scar from the last altar: the relic starts at',
      next: 'Press Enter for the next altar',
      retry: 'Press Enter or R to retry',
      toMenu: 'Press Enter to return to the menu',
      skip: 'Press Enter to skip',
      hint: 'A/D move · SHIFT sprint · SPACE jump · E place shard · F throw shard · R restart · ESC pause',
      shards: 'SHARDS',
      noRelic: 'Not enough relic left. Press R.',
      criticalLag: 'THE WORLD IS FAILING · CONTROLS LAG',
      controlsLag: 'CONTROLS LAG',
      enoughShards: 'Enough shards. One more slam shatters the relic.',
      tooCracked: "The relic can't survive what's left. Press R.",
      socketHint: 'Press E to place a shard',
      socketEmpty: 'No shard. Jump hard onto an altar stone.',
      sockets: 'SOCKETS',
      shardGain: '+1 SHARD',
      wasted: 'WASTED',
      /** Teks melayang retak di level tutorial (retak = progres). */
      crack: 'CRACK',
      /** Rincian layar clear. Peringkat hanya di level bersoket (dari damage terbuang). */
      statShards: 'Shards placed',
      statWasted: 'Wasted',
      statCracks: 'Cracks',
      statMargin: 'Margin',
      ranks: [
        { maxWasted: 0, name: 'PERFECT FRACTURE', line: 'Every crack was on purpose.' },
        { maxWasted: 10, name: 'CLEAN BREAK', line: 'Almost every crack was on purpose.' },
        { maxWasted: 999, name: 'ROUGH DELIVERY', line: 'Fewer careless cracks, cleaner fracture. Press R to try again.' },
      ],
      slamHint: 'JUMP IN HARD',
      slamHint2: 'Hold SPACE to jump higher',
    },
  },

  /**
   * Flag demo primitif "tema yang mengubah aturan". Nilai awal di sini,
   * saat main bisa di-toggle dengan tombol 1..5 (lihat AGENTS.md).
   */
  debug: {
    invertControls: false,
    oneLife: false,
    worldFlip: false,
    ghost: false,
    link: false,
    /** 0 = tanpa batas waktu. */
    timeLimit: 0,
  },
} as const

export type Config = typeof config
export type EnemyKind = keyof typeof config.enemies
export type PlayerStats = { -readonly [K in keyof typeof config.player]: number }
