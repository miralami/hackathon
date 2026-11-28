/** Satu-satunya file "tema". Reskin = tulis ulang file ini, jangan sentuh kode lain. */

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

export const config = {
  title: 'NEON DRIFT',
  subtitle: 'hackathon starter',

  /** Resolusi logis. Canvas diskalakan ke jendela dengan letterbox. */
  view: { w: 960, h: 540 },

  palette: {
    bg: '#05060a',
    grid: '#101528',
    fg: '#e8f0ff',
    dim: '#5b6b8c',
    accent: '#3ef0c8',
    accent2: '#8b6cff',
    danger: '#ff4d6d',
    good: '#ffe066',
  } satisfies Palette,

  texts: {
    play: 'MULAI',
    retry: 'ULANGI',
    menu: 'MENU',
    hint: 'WASD / panah: gerak  ·  klik / SPACE: tembak  ·  E: REVERSE',
    best: 'TERBAIK',
    score: 'SKOR',
    gameOver: 'GAME OVER',
    twistReady: 'REVERSE SIAP',
    twistActive: 'REVERSE!',
    twistCharging: 'REVERSE',
    muteOn: 'SUARA: ON',
    muteOff: 'SUARA: OFF',
    timeLeft: 'WAKTU',
    newBest: 'REKOR BARU',
    debugInvert: 'INV',
    debugOne: 'ONE',
    debugFlip: 'FLIP',
    debugGhost: 'GHOST',
    debugLink: 'LINK',
    tutorial: 'TUTORIAL',
  },

  /** Stat pemain. */
  player: {
    radius: 13,
    speed: 330,
    hp: 3,
    fireDelay: 0.15,
    bulletSpeed: 760,
    bulletRadius: 4,
    bulletLife: 1.1,
    invulnTime: 1.2,
    knockback: 240,
  },

  /** Stat musuh + kurva kesulitan. */
  enemy: {
    radius: 15,
    speed: 92,
    spawnDelay: 0.85,
    spawnDelayMin: 0.3,
    spawnRamp: 0.985,
    maxAlive: 48,
    score: 10,
    contactDamage: 1,
  },

  /** Mekanik twist contoh: membalik arah musuh + skor ganda. */
  twist: {
    duration: 6,
    cooldown: 12,
    fleeSpeed: 130,
    scoreMult: 2,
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
