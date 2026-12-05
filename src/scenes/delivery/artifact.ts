import { config } from '../../config'
import { approach, clamp } from '../../core/math'
import { centerOf, makePlatformBody, moveAndCollide } from '../../systems/platformer'
import type { PlatformBody } from '../../systems/platformer'
import { rectSolid, solidAt } from '../../systems/tilemap'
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
  /** y titik kontak benturan terakhir yang memberi damage (cooldown hanya meredam pantulan di sana). */
  hitY: number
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
  return { body: makePlatformBody(cx, cy, s, s), damage: 0, held: false, cooldown: 0, hitY: 0 }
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
  const vx0 = b.vx
  const vy0 = b.vy
  moveAndCollide(b, map, dt)

  // Kecepatan sepanjang normal tiap sisi yang ditabrak: lantai, langit-langit, dinding.
  const floor = b.onGround && vy0 > 0 ? vy0 : 0
  const ceiling = !b.onGround && vy0 < 0 && b.vy === 0 ? -vy0 : 0
  const wall = b.hitWall !== 0 ? Math.abs(vx0) : 0
  if (floor > t.minBounce || ceiling > t.minBounce) b.vy = -vy0 * t.bounce
  if (wall > t.minBounce) b.vx = -vx0 * t.bounce
  // Titik tengah di atas udara (menggantung di tepi ledge): dorong ke sisi kosong supaya jatuh.
  if (b.onGround && !solidAt(map, b.x + b.w / 2, b.y + b.h + 1)) {
    const side = solidAt(map, b.x, b.y + b.h + 1) ? 1 : -1
    b.vx = side * Math.max(Math.abs(b.vx), t.tipSpeed)
  }
  const speed = Math.max(floor, ceiling, wall)
  if (speed <= t.minBounce) return null

  // Titik kontak (untuk surfaceAt dan efek) di sisi benturan terkuat.
  let x = b.x + b.w / 2
  let y = b.y + b.h / 2
  let sx = 0
  let sy = 0
  if (speed === wall) {
    x = b.hitWall > 0 ? b.x + b.w : b.x
    sx = b.hitWall
  } else {
    y = speed === floor ? b.y + b.h : b.y
    sy = speed === floor ? 1 : -1
  }
  // Cooldown hanya meredam pantulan di permukaan yang sama. Jatuh lagi ke permukaan yang lebih
  // rendah (misalnya terpeleset dari tepi undakan) adalah benturan baru dan tetap dihitung.
  const echo = a.cooldown > 0 && y <= a.hitY + 2
  const base = echo ? 0 : impactDamage(speed)
  const add = applySurface(base, surfaceAt(map, x + sx, y + sy))
  if (add > 0) {
    a.damage = clamp(a.damage + add, 0, 100)
    a.cooldown = config.delivery.impactCooldown
    a.hitY = y
  }
  return { speed, add, x, y }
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

/**
 * Posisi artefak saat dipegang: menempel di depan kurir. Bila menembus tembok/platform,
 * geser mundur ke arah kurir (di dalam kotak kurir pasti kosong, jadi selalu ketemu).
 */
export function holdAt(a: Artifact, courier: PlatformBody, facing: number, map: TileMap): void {
  const c = centerOf(courier)
  const b = a.body
  const home = c.x - b.w / 2
  b.x = home + facing * (courier.w / 2 + b.w / 2 + 2)
  b.y = c.y - b.h / 2
  while (rectSolid(map, b.x, b.y, b.w, b.h) && Math.abs(b.x - home) > 1) b.x -= facing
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
