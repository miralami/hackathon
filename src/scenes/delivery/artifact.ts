import { config } from '../../config'
import { approach, clamp } from '../../core/math'
import { draw } from '../../systems/draw'
import { centerOf, makePlatformBody, moveAndCollide } from '../../systems/platformer'
import type { PlatformBody } from '../../systems/platformer'
import { rectSolid } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import { ui } from '../../systems/ui'

/** Artefak kaca: kotak dengan gravitasi, pantul kecil, damage dari benturan. */
export interface Artifact {
  body: PlatformBody
  damage: number
  held: boolean
  /** Sisa cooldown damage (detik). */
  cooldown: number
}

export function makeArtifact(cx: number, cy: number): Artifact {
  const s = config.delivery.artifact.size
  return { body: makePlatformBody(cx, cy, s, s), damage: 0, held: false, cooldown: 0 }
}

/** Damage untuk kecepatan jatuh tertentu (0 bila di bawah ambang terendah). */
export function impactDamage(speed: number): number {
  for (const step of config.delivery.impacts) if (speed >= step.speed) return step.add
  return 0
}

/**
 * Satu langkah fisika saat artefak tidak dipegang.
 * Mengembalikan damage yang baru saja ditambahkan (0 bila tidak ada).
 */
export function stepArtifact(a: Artifact, map: TileMap, dt: number): number {
  const t = config.delivery.artifact
  const b = a.body
  a.cooldown = Math.max(0, a.cooldown - dt)

  b.vy = Math.min(t.maxFall, b.vy + t.gravity * dt)
  if (b.onGround) b.vx = approach(b.vx, 0, t.friction * dt)
  const fallSpeed = b.vy
  moveAndCollide(b, map, dt)
  if (!b.onGround || fallSpeed <= 0) return 0

  // Menyentuh lantai/platform: pantul kecil + damage dari kecepatan jatuh.
  if (fallSpeed > t.minBounce) b.vy = -fallSpeed * t.bounce
  const add = a.cooldown > 0 ? 0 : impactDamage(fallSpeed)
  if (add > 0) {
    a.damage = clamp(a.damage + add, 0, 100)
    a.cooldown = config.delivery.impactCooldown
  }
  return add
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

/** Lepas artefak. Bila posisi depan masuk tembok, taruh di tengah kurir. */
export function release(a: Artifact, courier: PlatformBody, map: TileMap): void {
  const b = a.body
  if (rectSolid(map, b.x, b.y, b.w, b.h)) {
    const c = centerOf(courier)
    b.x = c.x - b.w / 2
    b.y = c.y - b.h / 2
  }
  a.held = false
  b.onGround = false
  a.cooldown = 0
}

export function canPickUp(a: Artifact, courier: PlatformBody): boolean {
  const ac = centerOf(a.body)
  const cc = centerOf(courier)
  return Math.hypot(ac.x - cc.x, ac.y - cc.y) <= config.delivery.artifact.pickupRange
}

/** HUD: angka damage + bar 0-100 dengan zona terima ditandai. (x,y) = kiri-atas bar. */
export function drawDamageMeter(ctx: CanvasRenderingContext2D, dmg: number, x: number, y: number): void {
  const p = config.palette
  const { accept, texts, colors } = config.delivery
  const w = 260
  const h = 14
  ui.text(ctx, `${texts.damage} ${dmg}`, x, y - 18, { size: 18, weight: 'bold', color: p.fg })
  const fill = dmg < accept.min ? colors.glass : dmg <= accept.max ? p.accent : p.danger
  ui.bar(ctx, x, y, w, h, dmg / 100, { fill, radius: 2 })
  const zx = x + (w * accept.min) / 100
  const zw = (w * (accept.max + 1 - accept.min)) / 100
  ctx.strokeStyle = p.good
  ctx.lineWidth = 2
  ctx.strokeRect(zx, y - 3, zw, h + 6)
  ui.text(ctx, `${accept.min}-${accept.max}`, zx + zw / 2, y + h + 16, { size: 11, color: p.good, align: 'center' })
}

export function drawArtifact(ctx: CanvasRenderingContext2D, a: Artifact): void {
  const b = a.body
  const glass = config.delivery.colors.glass
  draw.glow(ctx, b.x + b.w / 2, b.y + b.h / 2, 26, glass, 0.45)
  ctx.fillStyle = 'rgba(143, 211, 255, 0.35)'
  ctx.fillRect(b.x, b.y, b.w, b.h)
  ctx.strokeStyle = glass
  ctx.lineWidth = 2
  ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2)
  ctx.fillStyle = glass
  ctx.fillRect(b.x + 4, b.y + 4, 3, 3)
}
