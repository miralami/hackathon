import { config } from '../../config'
import type { Rect } from '../../systems/collision'
import { draw } from '../../systems/draw'
import type { PlatformBody } from '../../systems/platformer'
import { drawTiles, parseLevel } from '../../systems/tilemap'
import type { Point, TileMap } from '../../systems/tilemap'

/** Level Fragile Delivery: peta tile + titik spawn + kotak zona receiver. */
export interface DeliveryLevel {
  map: TileMap
  courier: Point
  artifact: Point
  receiver: Rect
}

export function loadLevel(rows: readonly string[] = config.delivery.level): DeliveryLevel {
  const size = config.delivery.tile
  const map = parseLevel(rows, size, '#')
  const courier = map.spawns.P?.[0] ?? { x: 75, y: 465 }
  const artifact = map.spawns.A?.[0] ?? { x: courier.x + 60, y: courier.y }
  return { map, courier, artifact, receiver: zoneOf(map.spawns.R ?? [], size) }
}

/** Kotak pembungkus semua tile 'R' (titik spawn = pusat tile). */
function zoneOf(points: Point[], size: number): Rect {
  if (points.length === 0) return { x: config.view.w - 150, y: config.view.h - 150, w: 120, h: 90 }
  const half = size / 2
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const p of points) {
    x0 = Math.min(x0, p.x - half)
    y0 = Math.min(y0, p.y - half)
    x1 = Math.max(x1, p.x + half)
    y1 = Math.max(y1, p.y + half)
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

export function inZone(zone: Rect, x: number, y: number): boolean {
  return x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h
}

export function drawLevel(ctx: CanvasRenderingContext2D, level: DeliveryLevel): void {
  const c = config.delivery.colors
  // Grid latar 1px: detail halus ini yang paling terlihat pecah saat resolusi turun.
  const { w, h } = config.view
  ctx.fillStyle = c.backdrop
  for (let x = 0; x < w; x += 30) ctx.fillRect(x, 0, 1, h)
  for (let y = 0; y < h; y += 30) ctx.fillRect(0, y, w, 1)
  drawTiles(ctx, level.map, (g, _ch, x, y, s) => {
    g.fillStyle = c.floor
    g.fillRect(x, y, s, s)
    g.fillStyle = c.floorTop
    g.fillRect(x, y, s, 2)
  })
}

/** Mesin receiver: kotak besar abu-abu. scan 0..1 = progres pemindaian. */
export function drawReceiver(ctx: CanvasRenderingContext2D, zone: Rect, scan: number, light: string): void {
  const c = config.delivery.colors
  const pad = 6
  ctx.fillStyle = c.receiver
  ctx.fillRect(zone.x - pad, zone.y - 28, zone.w + pad * 2, zone.h + 28)
  ctx.fillStyle = c.receiverDark
  ctx.fillRect(zone.x, zone.y, zone.w, zone.h)
  // Lampu status di kepala mesin.
  draw.glow(ctx, zone.x + zone.w / 2, zone.y - 15, 34, light, 0.6)
  ctx.fillStyle = light
  ctx.fillRect(zone.x + zone.w / 2 - 14, zone.y - 20, 28, 10)
  if (scan > 0) {
    const y = zone.y + zone.h * (1 - scan)
    ctx.fillStyle = 'rgba(143, 211, 255, 0.18)'
    ctx.fillRect(zone.x, y, zone.w, zone.y + zone.h - y)
    ctx.fillStyle = c.glass
    ctx.fillRect(zone.x, y, zone.w, 2)
  }
}

/** Kurir: kotak teal dengan "mata" ke arah hadap. */
export function drawCourier(ctx: CanvasRenderingContext2D, b: PlatformBody, facing: number): void {
  ctx.fillStyle = config.delivery.colors.courier
  ctx.fillRect(b.x, b.y, b.w, b.h)
  ctx.fillStyle = config.palette.bg
  ctx.fillRect(b.x + b.w / 2 + facing * 4 - 2, b.y + 5, 4, 4)
}
