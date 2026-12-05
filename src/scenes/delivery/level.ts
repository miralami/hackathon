import { config } from '../../config'
import type { Rect } from '../../systems/collision'
import { drawTiles, parseLevel } from '../../systems/tilemap'
import type { Point, TileMap } from '../../systems/tilemap'

/** Pemilik: Level (#2). Muat level dari config.delivery.levels dan gambar tile-nya. */
export interface DeliveryLevel {
  map: TileMap
  courier: Point
  artifact: Point
  receiver: Rect
}

export function levelCount(): number {
  return config.delivery.levels.length
}

export function loadLevel(index: number): DeliveryLevel {
  const D = config.delivery
  const def = D.levels[Math.max(0, Math.min(index, D.levels.length - 1))]!
  // Tile padat ('#=~^') tetap tersimpan di peta, jadi bisa digambar dan dibaca surfaceAt.
  const map = parseLevel(def.rows, D.tile, D.solid)
  const courier = map.spawns.P?.[0] ?? { x: 75, y: 465 }
  const artifact = map.spawns.A?.[0] ?? { x: courier.x + 60, y: courier.y }
  return { map, courier, artifact, receiver: zoneOf(map.spawns.R ?? [], D.tile) }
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

/** Grid latar + tile. TODO #2: bentuk/warna berbeda untuk '=' plate, '~' foam, '^' hazard. */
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
