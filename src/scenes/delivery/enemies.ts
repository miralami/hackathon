import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import { isSolid } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import { hurt } from './artifact'
import type { Relic } from './artifact'

/**
 * Pemilik: Lead (#1). PIVOT 2: musuh (RENCANA bagian PIVOT 2, sistem musuh).
 * Patroller = skeleton (angka di config.delivery.enemies.skeleton, gambar di enemyArt.ts):
 * bolak-balik, berbalik di dinding/tepi (jembatan tertutup = tepi), angkat pedang lalu tusuk bila kurir di depan.
 * Sentuhan atau tusukan: +touchAdd terbuang lewat hurt(), kurir terlempar, skeleton tidak bisa mengenai lagi
 * selama `invuln` dtk. Tidak bisa diinjak; dash (prompt 12) membunuhnya.
 * Belum: Drifter, Sentinel, Echo (prompt 13).
 */
export type EnemyKind = 'patroller' | 'drifter' | 'sentinel'

/** walk -> (kurir di depan) windup -> thrust -> recover -> walk; turn = jeda sebelum berbalik; dead = rubuh. */
export type EnemyMode = 'walk' | 'turn' | 'windup' | 'thrust' | 'recover' | 'dead'

export interface Enemy {
  kind: EnemyKind
  x: number
  y: number
  w: number
  h: number
  vx: number
  vy: number
  alive: boolean
  /** Arah hadap: 1 kanan, -1 kiri. */
  dir: number
  mode: EnemyMode
  /** Detik sejak mode dimulai. */
  t: number
  /** Jeda sebelum boleh menyerang lagi. */
  cool: number
  /** Sisa waktu kurir kebal terhadap musuh ini setelah kena. */
  hitCool: number
}

/** Sentuhan atau bunuh satu frame; index.ts memancarkannya sebagai 'enemy:hit' / 'enemy:kill'. */
export interface EnemyEvent {
  type: 'hit' | 'kill'
  kind: EnemyKind
  add: number
  x: number
  y: number
}

interface Box { x: number; y: number; w: number; h: number }

const overlap = (a: Box, b: Box): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

/** Musuh awal level dari titik spawn (karakter config.delivery.enemies.chars), berdiri di lantai tile-nya. */
export function spawnEnemies(map: TileMap, enabled: boolean): Enemy[] {
  if (!enabled) return []
  const E = config.delivery.enemies
  const S = E.skeleton
  return (map.spawns[E.chars.patroller] ?? []).map((p) => ({
    kind: 'patroller' as const,
    x: p.x - S.w / 2,
    y: p.y + map.size / 2 - S.h,
    w: S.w,
    h: S.h,
    vx: 0,
    vy: 0,
    alive: true,
    dir: -1,
    mode: 'walk' as const,
    t: 0,
    cool: 0,
    hitCool: 0,
  }))
}

/** Gerak semua musuh dan sentuhan ke kurir. Mengembalikan kejadian pertama di frame ini. */
export function stepEnemies(list: Enemy[], map: TileMap, b: PlatformBody, relic: Relic, dashing: boolean, dt: number): EnemyEvent | null {
  let ev: EnemyEvent | null = null
  for (const e of list) ev = stepOne(e, map, b, relic, dashing, dt) ?? ev
  return ev
}

function setMode(e: Enemy, mode: EnemyMode): void {
  e.mode = mode
  e.t = 0
}

/** Dinding di depan atau tidak ada lantai di depan kaki. */
function blocked(e: Enemy, map: TileMap): boolean {
  const s = map.size
  const c = Math.floor((e.dir > 0 ? e.x + e.w + 1 : e.x - 1) / s)
  return isSolid(map, c, Math.floor((e.y + e.h / 2) / s)) || !isSolid(map, c, Math.floor((e.y + e.h + 1) / s))
}

function stepOne(e: Enemy, map: TileMap, b: PlatformBody, relic: Relic, dashing: boolean, dt: number): EnemyEvent | null {
  const S = config.delivery.enemies.skeleton
  e.t += dt
  e.cool = Math.max(0, e.cool - dt)
  e.hitCool = Math.max(0, e.hitCool - dt)
  if (!e.alive) return null
  const dx = b.x + b.w / 2 - (e.x + e.w / 2)
  const level = Math.abs(b.y + b.h - (e.y + e.h)) < 40
  const ahead = level && Math.sign(dx) === e.dir
  if (e.mode === 'walk') {
    if (ahead && e.cool === 0 && Math.abs(dx) < S.sight) setMode(e, 'windup')
    else if (level && !ahead && Math.abs(dx) < S.turnNear) setMode(e, 'turn')
    else if (blocked(e, map)) setMode(e, 'turn')
    else e.x += e.dir * S.speed * dt
  } else if (e.mode === 'turn' && e.t >= S.turnPause) {
    e.dir = -e.dir
    setMode(e, 'walk')
  } else if (e.mode === 'windup' && e.t >= S.windup) setMode(e, 'thrust')
  else if (e.mode === 'thrust') {
    if (!blocked(e, map)) e.x += e.dir * S.lunge * dt
    if (e.t >= S.thrust) setMode(e, 'recover')
  }
  else if (e.mode === 'recover' && e.t >= S.recover) {
    e.cool = S.cool
    setMode(e, 'walk')
  }
  return touch(e, b, relic, dashing, dx)
}

/** Badan skeleton, atau ujung pedang saat menusuk, mengenai kurir. */
function touch(e: Enemy, b: PlatformBody, relic: Relic, dashing: boolean, dx: number): EnemyEvent | null {
  const E = config.delivery.enemies
  const S = E.skeleton
  if (e.hitCool > 0) return null
  const blade = e.mode === 'thrust' && overlap({ x: e.dir > 0 ? e.x + e.w : e.x - S.reach, y: e.y + 8, w: S.reach, h: 12 }, b)
  if (!blade && !overlap(e, b)) return null
  const x = b.x + b.w / 2
  const y = b.y + b.h / 2
  if (dashing) {
    e.alive = false
    setMode(e, 'dead')
    return { type: 'kill', kind: e.kind, add: 0, x, y }
  }
  e.hitCool = E.invuln
  const hit = hurt(relic, { kind: 'hazard', speed: 0, add: E.touchAdd, x, y }, true, false)
  const away = Math.sign(dx) || e.dir
  b.vx = away * S.knockX
  b.vy = -S.knockY
  b.onGround = false
  return { type: 'hit', kind: e.kind, add: hit.add, x, y }
}
