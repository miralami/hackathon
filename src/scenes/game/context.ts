import type { EnemyDef, EnemyKind, PlayerStats } from '../../config'
import type { Body } from '../../entities/entity'
import type { UpgradeDeck } from '../../systems/upgrades'

export type TwistState = 'ready' | 'active' | 'cooling'

export interface Enemy extends Body {
  kind: EnemyKind
  def: EnemyDef
  hp: number
  maxHp: number
  phase: number
  /** Kilatan putih saat terkena (detik). */
  flash: number
  /** Timer serbaguna (tembak, dash). */
  cd: number
  /** Sedang dash: sisa waktu. */
  dashLeft: number
}

export interface Bullet extends Body {
  life: number
  damage: number
  pierce: number
  /** Musuh yang sudah ditembus, supaya tidak kena 2x. */
  hits: Enemy[]
}

export interface EnemyBullet extends Body {
  life: number
}

export interface Gem extends Body {
  value: number
  life: number
}

export interface Afterimage {
  x: number
  y: number
  angle: number
  life: number
}

/**
 * State yang dipakai bersama modul game. `GameScene` mengimplementasikan
 * interface ini, jadi helper cukup menerima `GameCtx` tanpa tahu soal scene.
 */
export interface GameCtx {
  player: Body
  /** Salinan stat config.player yang bisa diubah upgrade. `stats.hp` = nyawa sekarang. */
  stats: PlayerStats
  deck: UpgradeDeck
  satellites: Body[]
  bullets: Bullet[]
  enemyBullets: EnemyBullet[]
  enemies: Enemy[]
  gems: Gem[]
  afterimages: Afterimage[]
  aim: { x: number; y: number }
  facing: number
  ghost: { x: number; y: number } | null

  score: number
  best: number
  invuln: number
  fireCd: number
  dashLeft: number
  dashCd: number
  dashDir: { x: number; y: number }
  orbitAngle: number

  xp: number
  xpNext: number
  level: number
  pendingLevels: number

  combo: number
  comboTimer: number
  mult: number

  wave: number
  waveTime: number
  spawnTimer: number
  spawnDelay: number
  bossAlive: boolean
  /** Teks besar di tengah layar (gelombang/bos), memudar. */
  banner: { text: string; color: string; life: number }

  dying: number
  time: number
  twist: TwistState
  twistLeft: number
  ghostT: number
  forcedOver: boolean
}
