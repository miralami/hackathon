import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import { solidAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import type { Relic } from './artifact'
import { killEnemy, tuneOf } from './enemies'
import type { Enemy } from './enemies'
import { pushCue } from './spirits'

/**
 * Pemilik: Lead (#1). F = lempar kepingan dari tas ke arah hadap (angka di config.delivery.throw).
 * Kena musuh hidup = musuh rubuh, kepingan memantul kecil lalu jatuh. Kepingan yang diam bisa dipungut lagi
 * dengan menyentuhnya (setelah pickupDelay), jadi melempar tidak pernah memaksa banting tambahan.
 * Jembatan tertutup '%' tidak padat: kepingan bisa jatuh ke lubang (masih bisa diambil, tapi lubangnya berduri).
 */
export interface LooseShard {
  x: number
  y: number
  vx: number
  vy: number
  /** True = tergeletak di lantai, bisa dipungut. */
  rest: boolean
  /** Detik sejak dilempar (untuk pickupDelay dan animasi). */
  t: number
}

/** Kejadian satu frame untuk dipancarkan index.ts. */
export interface ThrowStep {
  thrown: { x: number; y: number } | null
  landed: { x: number; y: number } | null
  kills: Enemy[]
  picked: { x: number; y: number } | null
}

const HALF = 5

/** F ditekan dengan kepingan di tas: lempar dari dada kurir. Lalu gerakkan semua kepingan lepas. */
export function stepThrow(loose: LooseShard[], relic: Relic, b: PlatformBody, facing: number, pressed: boolean,
  map: TileMap, enemies: Enemy[], dt: number): ThrowStep {
  const T = config.delivery.throw
  const out: ThrowStep = { thrown: null, landed: null, kills: [], picked: null }
  if (pressed && relic.shards > 0) {
    relic.shards--
    const x = b.x + b.w / 2 + facing * 10
    const y = b.y + 8
    loose.push({ x, y, vx: facing * T.speed, vy: -T.lift, rest: false, t: 0 })
    out.thrown = { x, y }
  }
  for (let i = loose.length - 1; i >= 0; i--) {
    const s = loose[i]!
    s.t += dt
    if (!s.rest) fly(s, map, enemies, out, dt)
    const outside = s.x < 0 || s.y < 0 || s.x > map.cols * map.size || s.y > map.rows * map.size
    const touching = s.x + HALF > b.x && s.x - HALF < b.x + b.w && s.y + HALF > b.y && s.y - HALF < b.y + b.h
    if (outside || (s.rest && s.t >= T.pickupDelay && touching)) {
      loose.splice(i, 1)
      relic.shards++
      out.picked = { x: s.x, y: s.y }
    }
  }
  return out
}

function fly(s: LooseShard, map: TileMap, enemies: Enemy[], out: ThrowStep, dt: number): void {
  const T = config.delivery.throw
  s.vy += T.gravity * dt
  const nx = s.x + s.vx * dt
  if (solidAt(map, nx + Math.sign(s.vx) * HALF, s.y)) s.vx = 0
  else s.x = nx
  const ny = s.y + s.vy * dt
  if (s.vy > 0 && solidAt(map, s.x, ny + HALF)) {
    // Mendarat: rapat ke permukaan tile dan diam.
    s.y = Math.floor((ny + HALF) / map.size) * map.size - HALF
    s.vx = 0
    s.vy = 0
    s.rest = true
    out.landed = { x: s.x, y: s.y }
    return
  }
  if (s.vy < 0 && solidAt(map, s.x, ny - HALF)) s.vy = 0
  else s.y = ny
  for (const e of enemies) {
    if (!e.alive || s.x + HALF < e.x || s.x - HALF > e.x + e.w || s.y + HALF < e.y || s.y - HALF > e.y + e.h) continue
    // Cangkang batu (armored): kepingan hanya memantul.
    if (!tuneOf(e.kind).armored) {
      killEnemy(e)
      out.kills.push(e)
    } else {
      pushCue(e, 'bounce')
    }
    s.vx = -s.vx * T.bounce
    s.vy = -T.lift * 0.8
    // Keluar dari badan musuh supaya tidak memantul lagi di frame berikutnya.
    s.x = s.vx < 0 ? e.x - HALF - 1 : e.x + e.w + HALF + 1
    break
  }
}

/** Kepingan lepas dihitung milik kurir untuk peringatan relik (tergeletak, bukan hilang). */
export function ownedShards(relic: Relic, loose: readonly LooseShard[]): number {
  return relic.shards + loose.length
}
