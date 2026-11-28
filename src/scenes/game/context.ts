import type { Body } from '../../entities/entity'

export type TwistState = 'ready' | 'active' | 'cooling'

export interface Enemy extends Body {
  phase: number
}

export interface Bullet extends Body {
  life: number
}

/**
 * State yang dipakai bersama modul game. `GameScene` mengimplementasikan
 * interface ini, jadi helper cukup menerima `GameCtx` tanpa tahu soal scene.
 */
export interface GameCtx {
  player: Body
  satellites: Body[]
  bullets: Bullet[]
  enemies: Enemy[]
  aim: { x: number; y: number }
  ghost: { x: number; y: number } | null
  score: number
  best: number
  hp: number
  invuln: number
  fireCd: number
  spawnTimer: number
  spawnDelay: number
  dying: number
  time: number
  twist: TwistState
  twistLeft: number
  ghostT: number
  forcedOver: boolean
}
