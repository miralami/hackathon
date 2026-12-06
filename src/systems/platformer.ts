import { approach } from '../core/math'
import { rectSolid } from './tilemap'
import type { TileMap } from './tilemap'

/**
 * Kontroler platformer siap pakai: gravitasi, coyote time, jump buffer,
 * variable jump height, tabrakan tile per-sumbu. Gravitasi negatif = dunia
 * terbalik (tema "flip"/"different take" cukup membalik tanda).
 */

export interface PlatformBody {
  /** Kiri-atas kotak. */
  x: number
  y: number
  w: number
  h: number
  vx: number
  vy: number
  onGround: boolean
  hitWall: -1 | 0 | 1
  coyote: number
  jumpBuf: number
}

export interface PlatformTuning {
  gravity: number
  maxFall: number
  accel: number
  airAccel: number
  friction: number
  /** Gesekan di udara saat tidak ada input (px/s²); kecil supaya ketukan arah tidak melayang jauh. */
  airFriction: number
  maxSpeed: number
  jumpSpeed: number
  coyoteTime: number
  jumpBuffer: number
  /** Faktor vy saat tombol lompat dilepas lebih awal (0..1). */
  jumpCut: number
}

export const DEFAULT_TUNING: PlatformTuning = {
  gravity: 1900,
  maxFall: 900,
  accel: 3200,
  airAccel: 2000,
  friction: 2600,
  airFriction: 600,
  maxSpeed: 260,
  jumpSpeed: 640,
  coyoteTime: 0.09,
  jumpBuffer: 0.12,
  jumpCut: 0.45,
}

export interface PlatformInput {
  /** -1..1 */
  x: number
  jumpPressed: boolean
  jumpHeld: boolean
}

export function makePlatformBody(cx: number, cy: number, w: number, h: number): PlatformBody {
  return { x: cx - w / 2, y: cy - h / 2, w, h, vx: 0, vy: 0, onGround: false, hitWall: 0, coyote: 0, jumpBuf: 0 }
}

/** Satu langkah: input -> kecepatan -> gerak + tabrakan. Mengembalikan true saat melompat. */
export function stepPlatformer(
  b: PlatformBody,
  map: TileMap,
  inp: PlatformInput,
  t: PlatformTuning,
  dt: number,
): boolean {
  const up = t.gravity >= 0 ? -1 : 1

  const accel = b.onGround ? t.accel : t.airAccel
  if (inp.x !== 0) b.vx = approach(b.vx, inp.x * t.maxSpeed, accel * dt)
  else b.vx = approach(b.vx, 0, (b.onGround ? t.friction : t.airFriction) * dt)

  b.coyote = b.onGround ? t.coyoteTime : Math.max(0, b.coyote - dt)
  b.jumpBuf = inp.jumpPressed ? t.jumpBuffer : Math.max(0, b.jumpBuf - dt)

  let jumped = false
  if (b.jumpBuf > 0 && b.coyote > 0) {
    b.vy = up * t.jumpSpeed
    b.jumpBuf = 0
    b.coyote = 0
    jumped = true
  }
  // Lompatan pendek bila tombol dilepas saat masih naik.
  if (!inp.jumpHeld && b.vy * up > 0) b.vy *= 1 - (1 - t.jumpCut) * Math.min(1, dt * 30)

  b.vy += t.gravity * dt
  if (Math.abs(b.vy) > t.maxFall) b.vy = Math.sign(b.vy) * t.maxFall

  moveAndCollide(b, map, dt, up)
  return jumped
}

/** Gerak per-sumbu dengan langkah kecil supaya tidak menembus tile. */
export function moveAndCollide(b: PlatformBody, map: TileMap, dt: number, up = -1): void {
  b.hitWall = 0
  b.onGround = false
  const maxStep = map.size * 0.45

  let dx = b.vx * dt
  while (dx !== 0) {
    const s = Math.abs(dx) > maxStep ? Math.sign(dx) * maxStep : dx
    if (rectSolid(map, b.x + s, b.y, b.w, b.h)) {
      // Rapatkan ke dinding.
      const dir = Math.sign(s)
      while (!rectSolid(map, b.x + dir * 0.5, b.y, b.w, b.h)) b.x += dir * 0.5
      b.hitWall = dir as -1 | 1
      b.vx = 0
      break
    }
    b.x += s
    dx -= s
  }

  let dy = b.vy * dt
  while (dy !== 0) {
    const s = Math.abs(dy) > maxStep ? Math.sign(dy) * maxStep : dy
    if (rectSolid(map, b.x, b.y + s, b.w, b.h)) {
      const dir = Math.sign(s)
      while (!rectSolid(map, b.x, b.y + dir * 0.5, b.w, b.h)) b.y += dir * 0.5
      if (dir === -up) b.onGround = true
      b.vy = 0
      break
    }
    b.y += s
    dy -= s
  }
}

export function centerOf(b: PlatformBody): { x: number; y: number } {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 }
}
