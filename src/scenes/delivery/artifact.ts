import { config } from '../../config'
import { approach, clamp } from '../../core/math'
import { centerOf, makePlatformBody, moveAndCollide } from '../../systems/platformer'
import type { PlatformBody } from '../../systems/platformer'
import { rectSolid } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import { applySurface, surfaceAt } from './surfaces'
import type { ArtifactState } from './types'

/** Pemilik: Lead (#1). Artefak kaca: gravitasi, pantul kecil, damage dari benturan. */
export interface Artifact {
  body: PlatformBody
  damage: number
  held: boolean
  /** Sisa cooldown damage (detik). */
  cooldown: number
}

/** Satu benturan. add = damage yang ditambahkan (0 = benturan ringan / masih cooldown). */
export interface Impact {
  speed: number
  add: number
  x: number
  y: number
}

export function makeArtifact(cx: number, cy: number): Artifact {
  const s = config.delivery.artifact.size
  return { body: makePlatformBody(cx, cy, s, s), damage: 0, held: false, cooldown: 0 }
}

export function getArtifactState(damage: number): ArtifactState {
  const s = config.delivery.states
  if (damage >= s.shattered) return 'SHATTERED'
  if (damage >= s.critical) return 'CRITICAL'
  if (damage >= s.cracked) return 'CRACKED'
  if (damage >= s.chipped) return 'CHIPPED'
  return 'PRISTINE'
}

/** Damage dasar untuk kecepatan impact tertentu (0 bila di bawah ambang terendah). */
export function impactDamage(speed: number): number {
  for (const step of config.delivery.impacts) if (speed >= step.speed) return step.add
  return 0
}

/** Satu langkah fisika saat artefak tidak dipegang. Mengembalikan benturan bila ada. */
export function stepArtifact(a: Artifact, map: TileMap, dt: number): Impact | null {
  const t = config.delivery.artifact
  const b = a.body
  a.cooldown = Math.max(0, a.cooldown - dt)

  b.vy = Math.min(t.maxFall, b.vy + t.gravity * dt)
  b.vx = clamp(b.vx, -t.maxVx, t.maxVx)
  if (b.onGround) b.vx = approach(b.vx, 0, t.friction * dt)
  const fallSpeed = b.vy
  moveAndCollide(b, map, dt)
  if (!b.onGround || fallSpeed <= t.minBounce) return null

  // Menyentuh lantai/platform: pantul kecil + damage dari kecepatan jatuh.
  b.vy = -fallSpeed * t.bounce
  const x = b.x + b.w / 2
  const y = b.y + b.h
  const base = a.cooldown > 0 ? 0 : impactDamage(fallSpeed)
  const add = applySurface(base, surfaceAt(map, x, y + 1))
  if (add > 0) {
    a.damage = clamp(a.damage + add, 0, 100)
    a.cooldown = config.delivery.impactCooldown
  }
  return { speed: fallSpeed, add, x, y }
}

/** Posisi artefak saat dipegang: menempel di depan kurir. */
export function holdAt(a: Artifact, courier: PlatformBody, facing: number): void {
  const c = centerOf(courier)
  const b = a.body
  b.x = c.x + facing * (courier.w / 2 + b.w / 2 + 2) - b.w / 2
  b.y = c.y - b.h / 2
  b.vx = 0
  b.vy = 0
}

/** Lepas artefak (mewarisi sebagian vx kurir). Bila posisi depan masuk tembok, taruh di tengah kurir. */
export function release(a: Artifact, courier: PlatformBody, map: TileMap): void {
  const b = a.body
  if (rectSolid(map, b.x, b.y, b.w, b.h)) {
    const c = centerOf(courier)
    b.x = c.x - b.w / 2
    b.y = c.y - b.h / 2
  }
  b.vx = courier.vx * config.delivery.carry.inheritVx
  a.held = false
  b.onGround = false
  a.cooldown = 0
}

export function canPickUp(a: Artifact, courier: PlatformBody): boolean {
  const ac = centerOf(a.body)
  const cc = centerOf(courier)
  return Math.hypot(ac.x - cc.x, ac.y - cc.y) <= config.delivery.artifact.pickupRange
}
