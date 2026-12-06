import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import { isSolid, solidAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import type { Relic } from './artifact'
import { blankEnemy, killEnemy, overlap, setMode, strike } from './enemies'
import type { Enemy, EnemyEvent } from './enemies'

/**
 * Pemilik: Lead (#1). Musuh L5 (angka di config.delivery.enemies.ghost|eye, gambar di spiritArt.ts).
 * Hantu 'g': menembus dinding, mengejar pelan dalam `wake` px; dalam `sight` px beraura `charge` dtk lalu menerjang
 * lurus ke kurir. Sentuhan = +touchAdd. Mata 'i': menempel diam menghadap sisi terbuka; siklus diam `idle` ->
 * cincin merah + garis bidik `charge` -> laser `fire` dtk lurus sampai tile padat pertama. Hanya laser yang
 * melukai. Mata ke-n mulai terlambat n x `stagger` dtk supaya tidak menembak bersamaan. Keduanya rubuh oleh lemparan.
 */
export type SpiritCue = 'charge' | 'fire' | 'dash' | 'bounce' | 'crash' | 'boom'

/** Aba-aba serangan frame ini; index.ts mengosongkannya lewat drainCues() dan memancarkan 'enemy:cue'. */
const cues: Array<{ kind: string; cue: SpiritCue; x: number; y: number }> = []

export function drainCues(): Array<{ kind: string; cue: SpiritCue; x: number; y: number }> {
  return cues.splice(0, cues.length)
}

export function pushCue(e: Enemy, c: SpiritCue): void {
  cues.push({ kind: e.kind, cue: c, x: e.x + e.w / 2, y: e.y + e.h / 2 })
}

const cue = pushCue

export function spawnSpirits(map: TileMap): Enemy[] {
  const E = config.delivery.enemies
  const s = map.size
  const ghosts = (map.spawns[E.chars.ghost] ?? []).map((p) =>
    blankEnemy('ghost', p.x - E.ghost.w / 2, p.y - E.ghost.h / 2, E.ghost.w, E.ghost.h, -1))
  const eyes = (map.spawns[E.chars.eye] ?? []).map((p, i) => {
    // Menghadap sisi yang terbuka: dinding di kanan = menghadap kiri.
    const dir = isSolid(map, Math.floor(p.x / s) + 1, Math.floor(p.y / s)) ? -1 : 1
    const e = blankEnemy('eye', p.x - E.eye.w / 2, p.y - E.eye.h / 2, E.eye.w, E.eye.h, dir)
    e.t = -i * E.eye.stagger
    return e
  })
  return [...ghosts, ...eyes]
}

export function stepSpirit(e: Enemy, map: TileMap, b: PlatformBody, relic: Relic, dashing: boolean, dt: number): EnemyEvent | null {
  if (!e.alive) return null
  return e.kind === 'eye' ? stepEye(e, map, b, relic, dt) : stepGhost(e, map, b, relic, dashing, dt)
}

function stepGhost(e: Enemy, map: TileMap, b: PlatformBody, relic: Relic, dashing: boolean, dt: number): EnemyEvent | null {
  const G = config.delivery.enemies.ghost
  const dx = b.x + b.w / 2 - (e.x + e.w / 2)
  const dy = b.y + b.h / 2 - (e.y + e.h / 2)
  const d = Math.hypot(dx, dy) || 1
  if (e.mode === 'walk') {
    if (d < G.wake) {
      e.x += (dx / d) * G.speed * dt
      e.y += (dy / d) * G.speed * dt
      e.dir = Math.sign(dx) || e.dir
    }
    if (d < G.sight && e.cool === 0) {
      setMode(e, 'windup')
      cue(e, 'charge')
    }
  } else if (e.mode === 'windup' && e.t >= G.charge) {
    e.vx = (dx / d) * G.dash
    e.vy = (dy / d) * G.dash
    e.dir = Math.sign(dx) || e.dir
    setMode(e, 'thrust')
    cue(e, 'dash')
  } else if (e.mode === 'thrust') {
    e.x += e.vx * dt
    e.y += e.vy * dt
    if (e.t >= G.dashTime) setMode(e, 'recover')
  } else if (e.mode === 'recover' && e.t >= G.recover) {
    e.cool = G.cool
    setMode(e, 'walk')
  }
  // Tetap di dalam peta (menembus dinding dalam, tidak keluar layar).
  const s = map.size
  e.x = Math.max(s, Math.min(map.cols * s - s - e.w, e.x))
  e.y = Math.max(s, Math.min(map.rows * s - s - e.h, e.y))
  if (e.hitCool > 0 || !overlap(e, b)) return null
  if (dashing) {
    killEnemy(e)
    return { type: 'kill', kind: e.kind, add: 0, x: b.x + b.w / 2, y: b.y + b.h / 2 }
  }
  return strike(e, b, relic, Math.sign(dx) || e.dir)
}

function stepEye(e: Enemy, map: TileMap, b: PlatformBody, relic: Relic, dt: number): EnemyEvent | null {
  const Y = config.delivery.enemies.eye
  if (e.mode === 'walk' && e.t >= Y.idle) {
    setMode(e, 'windup')
    cue(e, 'charge')
  } else if (e.mode === 'windup' && e.t >= Y.charge) {
    setMode(e, 'thrust')
    cue(e, 'fire')
  }
  else if (e.mode === 'thrust' && e.t >= Y.fire) setMode(e, 'walk')
  if (e.mode !== 'windup' && e.mode !== 'thrust') return null
  e.beamX = beamEnd(e, map)
  if (e.mode !== 'thrust' || e.hitCool > 0) return null
  const front = e.dir > 0 ? e.x + e.w : e.x
  const cy = e.y + e.h / 2
  const beam = { x: Math.min(front, e.beamX), y: cy - Y.half, w: Math.abs(e.beamX - front), h: Y.half * 2 }
  return overlap(beam, b) ? strike(e, b, relic, e.dir) : null
}

/** Ujung laser: dari muka mata lurus ke arah hadap sampai tile padat pertama (seluruh ruangan). */
function beamEnd(e: Enemy, map: TileMap): number {
  const cy = e.y + e.h / 2
  const limit = map.cols * map.size
  let x = e.dir > 0 ? e.x + e.w : e.x
  while (x > 0 && x < limit && !solidAt(map, x + e.dir * 2, cy)) x += e.dir * 2
  return x
}
