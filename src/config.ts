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
 * jatuh 6 tile ~12; 7+ tile atau lompat turun >= 4 tile = 25; foam '~' x0.5; menyentuh '^' = 10;
 * menabrak dinding di udara = 3. L1-L3 tutorial tanpa soket: '=' = batu oranye (tabel + 5, tanpa
 * kepingan). L4-L5: '=' = batu altar (lompat masuk = kepingan, shardCost 20), soket wajib.
 * Aturan: damage wajib >= 50, ruang salah 15-25 sebelum 79 (tutorial boleh lebih longgar).
 *
 * L1-L3 memakai bentuk sama: undakan 3 tile di kiri ke papan melayang (8 tile di atas lantai).
 * Turun dari papan = jatuh 8 tile. Bisa diulang: jalan balik di bawah papan, naik undakan lagi.
 * Level 1 First Crack: lantai baja. 1 jatuhan = 25 (altar menolak: terlalu utuh), 2 = 50, 3 = 75.
 * Wajib 50, ruang salah 29 (satu lompat-turun undakan 12 masih aman).
 */
const FIRST_CRACK = [
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '#..............................#',
  '#..............................#',
  '#..............................#',
  '#........####..................#',
  '#........####..................#',
  '#......##......................#',
  '#......##......................#',
  '#..............................#',
  '#....##....................RRRR#',
  '#....##....................RRRR#',
  '#.P........................RRRR#',
  '################################',
  '################################',
] as const

/**
 * Level 2 Soft Landing: foam tepat di bawah papan. Jalan turun = mendarat di foam = 13;
 * lompat jauh = baja = 25. Wajib 50 (25+25, 4 x 13 = 52, 25+13+13 = 51), ruang salah >= 27.
 */
const SOFT_LANDING = [
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '#..............................#',
  '#..............................#',
  '#..............................#',
  '#........####..................#',
  '#........####..................#',
  '#......##......................#',
  '#......##......................#',
  '#..............................#',
  '#....##....................RRRR#',
  '#....##....................RRRR#',
  '#.P........................RRRR#',
  '#############~~~~~~#############',
  '################################',
] as const

/**
 * Level 3 Orange Stone: batu oranye di bawah papan (25 + 5 = 30), lantai '^' dua tile sebelum altar
 * (lompati; sentuh = +10). Wajib 2 jatuhan: 30+30 = 60 atau 30+25 = 55. Ruang salah 19.
 */
const ORANGE_STONE = [
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '#..............................#',
  '#..............................#',
  '#..............................#',
  '#........####..................#',
  '#........####..................#',
  '#......##......................#',
  '#......##......................#',
  '#..............................#',
  '#....##....................RRRR#',
  '#....##....................RRRR#',
  '#.P........................RRRR#',
  '##############=====##^^#########',
  '################################',
] as const

/**
 * Level 4 Altar Stone (kepingan pertama): cekungan '=' 3 tile (kolom 3-5) tepat di depan spawn
 * (lompat masuk = kepingan, jalan masuk = tidak). Soket 1 (kolom 7) membuka jembatan '%' kolom 9-15;
 * di bawahnya lubang dengan '^' dua baris lebih rendah (jatuh = +10, terlempar keluar). Soket 2-3
 * (kolom 18 dan 23) membuka segel '|' kolom 20 dan 25. Semua aset berjarak >= 1 tile (spacing.ts).
 * Wajib 3 x 20 = 60, jatuhan wajib 0. Ruang salah 79 - 60 = 19.
 */
const ALTAR_STONE = [
  '################################',
  '################################',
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
] as const

/**
 * Level 5 Thin Margin: satu-satunya cekungan '=' tepat di depan spawn, jadi 3 kepingan dibawa sejak awal (60).
 * Rute melompati pilar 2 tile (kolom 9-10 dan 13-14) di atas lantai '^' (10 per sentuhan); jembatan
 * '%' kolom 15-20 juga di atas '^'. Urutan soket mengikuti rute: s1 (kolom 5) segel kolom 7,
 * s2 (di pilar kedua, kolom 13) jembatan, s3 (kolom 23) segel kolom 25. Aset berjarak >= 1 tile.
 * Wajib 3 x 20 = 60, jatuhan wajib 0. Ruang salah 19 = satu sentuhan hazard (+3 dinding) masih aman.
 */
const THIN_MARGIN = [
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '################################',
  '#......|.................|.....#',
  '#......|.................|.....#',
  '#......|.................|.....#',
  '#......|.................|..RRR#',
  '#......|.................|..RRR#',
  '#P...o.|.....o.........o.|..RRR#',
  '##...##..##..##%%%%%%###########',
  '##===##..##..##......###########',
  '#######..##..##......###########',
  '#######^^##^^##^^^^^^###########',
  '################################',
  '################################',
] as const

export const config = {
  title: 'FRAGILE DELIVERY',
  subtitle: 'To save the relic, you must break it.',
  /** Lore singkat di layar judul (Inggris). */
  lore: [
    'The relic anchors the world. Seals open only to its own shards.',
    'The altar reads a relic by its cracks: it accepts 50-79, never whole, never ruined.',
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
    bloom: true,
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
    menuHint: 'Click to focus  ·  Enter to play  ·  M to mute',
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
   * Fragile Delivery (scenes/delivery). Relik di tas; antar dalam keadaan RETAK (damage 50-79) ke altar.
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
    levels: [
      { name: 'First Crack', hint: 'The altar only reads a cracked relic. Fall from the high ledge to crack it.', goal: 'Crack the relic with hard landings. Deliver it cracked (50-79).', slamHint: false, rows: FIRST_CRACK },
      { name: 'Soft Landing', hint: 'Foam halves a crack. Walk off for a soft landing, leap for a hard one.', goal: '', slamHint: false, rows: SOFT_LANDING },
      { name: 'Orange Stone', hint: 'Orange stone cracks harder. Red burns. Two drops are enough.', goal: '', slamHint: false, rows: ORANGE_STONE },
      { name: 'Altar Stone', hint: 'Jump hard onto the altar stone to break off a shard. Press E at a socket.', goal: 'Break shards off the relic to open the way. Deliver it cracked (50-79).', slamHint: true, rows: ALTAR_STONE },
      { name: 'Thin Margin', hint: 'Every touch of red costs relic. Carry three shards across without a slip.', goal: '', slamHint: false, rows: THIN_MARGIN },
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
      /** Menabrak dinding saat di udara dengan |vx| >= wallSpeed. */
      wallSpeed: 250,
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
    shardCost: 20,
    slamSpeed: 700,
    /** Tile pivot. Kunci = tile tertutup, *Open = setelah soket terisi. */
    tiles: { socket: 'o', socketFilled: 'O', bridge: '%', bridgeOpen: '&', seal: '|', sealOpen: ':' },
    /** Radius (tile) soket membuka jembatan/segel terdekat miliknya. */
    socketRadius: 4,
    /** Jarak (px) kurir ke soket untuk menekan E. */
    socketRange: 46,
    accept: { min: 50, max: 79 },
    /** Batas state artefak (damage minimum). */
    states: { chipped: 25, cracked: 50, critical: 80, shattered: 100 },
    scanTime: 1,
    /** Lama pesan receiver tampil (detik). */
    messageTime: 2.5,
    /** Lama layar intro level (detik, bisa dilewati). */
    introTime: 2,
    /** Freeze sesaat saat artefak pecah sebelum layar gagal (detik). */
    shatterFreeze: 0.6,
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
      ending: 'THE WORLD HOLDS',
      endingLine: 'The relic rests on the altar, cracked but whole. The world stays a little broken.',
      next: 'Press Enter for the next altar',
      retry: 'Press Enter or R to retry',
      toMenu: 'Press Enter to return to the menu',
      skip: 'Press Enter to skip',
      hint: 'A/D move · SPACE jump · E place shard · R restart · ESC menu',
      shards: 'SHARDS',
      noRelic: 'Not enough relic left. Press R.',
      tooCracked: 'Too cracked for the altar. Press R.',
      socketHint: 'Press E to place a shard',
      socketEmpty: 'No shard. Jump hard onto an orange altar stone.',
      sockets: 'SOCKETS',
      shardGain: '+1 SHARD',
      wasted: 'WASTED',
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
