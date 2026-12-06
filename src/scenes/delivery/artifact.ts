import { config } from '../../config'
import { DEFAULT_TUNING } from '../../systems/platformer'
import type { PlatformBody } from '../../systems/platformer'
import { charAt, solidAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import { applySurface, surfaceAt } from './surfaces'
import type { ArtifactState } from './types'

/**
 * Pemilik: Lead (#1). Relik selalu di tas kurir (pivot). Damage berasal dari gerak kurir:
 * mendarat keras, menabrak dinding di udara, menyentuh hazard. Mendarat di batu altar '='
 * dengan kecepatan >= slamSpeed = banting: +shardCost damage dan +1 kepingan.
 */
export interface Relic {
  damage: number
  /** Damage tidak sengaja (semua selain banting). */
  wasted: number
  /** Kepingan di tas. */
  shards: number
  /** Sisa cooldown damage tidak sengaja (detik). */
  cooldown: number
  /** Sisa cooldown hazard (detik). */
  hazardT: number
  /** Sedang dilempar hazard: lompatan tidak dipotong walau tombol lompat dilepas. */
  launched: boolean
  /** Detik sprint di tanah sejak guncangan terakhir (sprint.ts). */
  jostleT: number
}

export type ImpactKind = 'land' | 'wall' | 'hazard' | 'slam' | 'jostle'

/** Satu benturan. add = damage yang ditambahkan (0 = benturan ringan / masih cooldown). */
export interface Impact {
  kind: ImpactKind
  speed: number
  add: number
  x: number
  y: number
}

/** Keadaan kurir sebelum langkah fisika (untuk mengukur kecepatan mendarat/menabrak). */
export interface Before {
  vx: number
  vy: number
  onGround: boolean
}

export function makeRelic(): Relic {
  return { damage: 0, wasted: 0, shards: 0, cooldown: 0, hazardT: 0, launched: false, jostleT: 0 }
}

export function getArtifactState(damage: number): ArtifactState {
  const s = config.delivery.states
  if (damage >= s.shattered) return 'SHATTERED'
  if (damage >= s.critical) return 'CRITICAL'
  if (damage >= s.cracked) return 'CRACKED'
  if (damage >= s.chipped) return 'CHIPPED'
  return 'PRISTINE'
}

/** Damage dasar untuk kecepatan mendarat tertentu (0 bila di bawah ambang terendah). */
export function impactDamage(speed: number): number {
  for (const step of config.delivery.relic.impacts) if (speed >= step.speed) return step.add
  return 0
}

/** True selama lemparan hazard masih naik (dipakai sebagai jumpHeld supaya tidak dipotong). */
export function launching(r: Relic, b: PlatformBody): boolean {
  if (b.vy >= 0) r.launched = false
  return r.launched
}

export function before(b: PlatformBody): Before {
  return { vx: b.vx, vy: b.vy, onGround: b.onGround }
}

/** Tile pijakan: tengah kaki dulu, lalu ujung kiri/kanan (berdiri di tepi). */
function footTile(map: TileMap, b: PlatformBody): string {
  const y = b.y + b.h + 1
  for (const x of [b.x + b.w / 2, b.x + 2, b.x + b.w - 2]) if (solidAt(map, x, y)) return charAt(map, x, y)
  return '.'
}

function touchesHazard(map: TileMap, b: PlatformBody): boolean {
  const pts = [
    [b.x + 2, b.y + b.h + 1], [b.x + b.w - 2, b.y + b.h + 1],
    [b.x - 1, b.y + b.h - 4], [b.x + b.w + 1, b.y + b.h - 4],
    [b.x + b.w / 2, b.y - 1],
  ]
  return pts.some(([x, y]) => charAt(map, x!, y!) === '^')
}

/**
 * Ukur benturan kurir setelah stepPlatformer dan terapkan ke relik.
 * shards = level punya soket: '=' jadi batu altar (banting = kepingan) dan damage lain dihitung
 * terbuang. Tanpa soket (tutorial): '=' = batu oranye biasa (tabel + bonus), tidak ada "terbuang".
 */
export function stepRelic(r: Relic, b: PlatformBody, map: TileMap, prev: Before, dt: number, shards = true): Impact | null {
  const D = config.delivery
  const R = D.relic
  r.cooldown = Math.max(0, r.cooldown - dt)
  r.hazardT = Math.max(0, r.hazardT - dt)
  const cx = b.x + b.w / 2

  // Hazard selalu melempar kurir ke atas (lebih tinggi dari lompatan, jadi selalu bisa keluar);
  // damage hanya bila cooldown hazard habis.
  if (touchesHazard(map, b)) {
    b.vy = -R.hazardBounce
    b.onGround = false
    r.launched = true
    const add = r.hazardT > 0 ? 0 : R.hazardAdd
    if (add > 0) r.hazardT = R.hazardCooldown
    return hurt(r, { kind: 'hazard', speed: R.hazardBounce, add, x: cx, y: b.y + b.h }, shards)
  }

  if (b.onGround && !prev.onGround && prev.vy > 0) {
    const speed = Math.min(DEFAULT_TUNING.maxFall, prev.vy + DEFAULT_TUNING.gravity * dt)
    const y = b.y + b.h
    const foot = footTile(map, b)
    if (foot === '=' && shards) {
      if (speed < D.slamSpeed) return { kind: 'land', speed, add: 0, x: cx, y }
      const add = Math.min(D.shardCost, 100 - r.damage)
      r.damage += add
      r.shards++
      return { kind: 'slam', speed, add, x: cx, y }
    }
    const add = r.cooldown > 0 ? 0 : applySurface(impactDamage(speed), surfaceAt(map, cx, y + 1))
    return hurt(r, { kind: 'land', speed, add, x: cx, y }, shards)
  }

  // Tabrak dinding hanya dihitung di level bersoket (tutorial cukup mengajarkan jatuhan).
  if (shards && b.hitWall !== 0 && !b.onGround && Math.abs(prev.vx) >= R.wallSpeed) {
    const add = r.cooldown > 0 ? 0 : R.wallAdd
    return hurt(r, { kind: 'wall', speed: Math.abs(prev.vx), add, x: b.hitWall > 0 ? b.x + b.w : b.x, y: b.y + b.h / 2 }, shards)
  }
  return null
}

export function hurt(r: Relic, hit: Impact, counts: boolean, cooldown = true): Impact {
  hit.add = Math.min(hit.add, 100 - r.damage)
  if (hit.add <= 0) return hit
  r.damage += hit.add
  if (counts) r.wasted += hit.add
  if (cooldown) r.cooldown = config.delivery.impactCooldown
  return hit
}

/** Kepingan yang masih harus dibuat untuk soket kosong yang tersisa. */
export function shardsNeeded(r: Relic, emptySockets: number): number {
  return Math.max(0, emptySockets - r.shards)
}

/** True bila relik tidak cukup lagi: damage + kepingan yang masih harus dibuat akan menghancurkannya. */
export function relicShort(r: Relic, emptySockets: number): boolean {
  const D = config.delivery
  return r.damage + shardsNeeded(r, emptySockets) * D.shardCost >= D.states.shattered
}

/** True bila kepingan sudah cukup untuk soket kosong dan satu banting lagi akan menghancurkan relik. */
export function slamShatters(r: Relic, emptySockets: number): boolean {
  const D = config.delivery
  return emptySockets <= r.shards && r.damage + D.shardCost >= D.states.shattered
}

/**
 * Titik pusat kotak setinggi h yang alasnya menempel di dasar tile spawn (bukan melayang di
 * tengah tile), supaya level tidak dimulai dengan "benturan" kecil.
 */
export function restingSpawn(p: { x: number; y: number }, h: number): { x: number; y: number } {
  return { x: p.x, y: p.y + config.delivery.tile / 2 - h / 2 - 0.01 }
}

/** Apakah kotak sudah keluar layar (jatuh ke lubang, dsb.). */
export function outOfView(b: PlatformBody, margin = 40): boolean {
  const { w, h } = config.view
  const cx = b.x + b.w / 2
  const cy = b.y + b.h / 2
  return cx < -margin || cx > w + margin || cy < -margin || cy > h + margin
}

/** Pindahkan kotak ke titik (pusat) dan hentikan geraknya. */
export function placeAt(b: PlatformBody, cx: number, cy: number): void {
  b.x = cx - b.w / 2
  b.y = cy - b.h / 2
  b.vx = 0
  b.vy = 0
  b.onGround = false
}
