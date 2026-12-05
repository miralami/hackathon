import { config } from '../../config'
import type { Rect } from '../../systems/collision'
import { drawTiles, isSolid, parseLevel } from '../../systems/tilemap'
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

/**
 * Grid latar + tile. Permukaan dibedakan dengan warna DAN pola (tetap terbaca di 320x180
 * dan bagi buta warna): plate = pita oranye + baut, foam = gelombang mint, hazard = garis miring merah.
 */
export function drawLevel(ctx: CanvasRenderingContext2D, level: DeliveryLevel): void {
  const c = config.delivery.colors
  // Grid latar 1px: detail halus ini yang paling terlihat pecah saat resolusi turun.
  const { w, h } = config.view
  ctx.fillStyle = c.backdrop
  for (let x = 0; x < w; x += 30) ctx.fillRect(x, 0, 1, h)
  for (let y = 0; y < h; y += 30) ctx.fillRect(0, y, w, 1)
  const map = level.map
  drawTiles(ctx, map, (g, ch, x, y, s) => {
    const open = !isSolid(map, x / s, y / s - 1)
    if (ch === '=') drawPlate(g, x, y, s, open)
    else if (ch === '~') drawFoam(g, x, y, s, open)
    else if (ch === '^') drawHazard(g, x, y, s)
    else {
      g.fillStyle = c.floor
      g.fillRect(x, y, s, s)
      if (open) {
        g.fillStyle = c.floorTop
        g.fillRect(x, y, s, 2)
      }
    }
  })
}

function drawPlate(g: CanvasRenderingContext2D, x: number, y: number, s: number, open: boolean): void {
  const c = config.delivery.colors
  g.fillStyle = c.plateDark
  g.fillRect(x, y, s, s)
  g.fillStyle = c.plate
  if (open) g.fillRect(x, y, s, 8)
  g.fillRect(x + 4, y + 14, 5, 5)
  g.fillRect(x + s - 9, y + 14, 5, 5)
}

function drawFoam(g: CanvasRenderingContext2D, x: number, y: number, s: number, open: boolean): void {
  const c = config.delivery.colors
  g.fillStyle = c.foamDark
  g.fillRect(x, y, s, s)
  g.fillStyle = c.foam
  if (open) {
    g.fillRect(x, y + 4, s, 6)
    g.beginPath()
    for (let i = 0; i < 3; i++) g.arc(x + s / 6 + (i * s) / 3, y + 5, s / 6, Math.PI, 0)
    g.fill()
  }
  g.fillRect(x + 6, y + 18, 6, 6)
  g.fillRect(x + s - 12, y + 18, 6, 6)
}

function drawHazard(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const c = config.delivery.colors
  g.fillStyle = c.hazardDark
  g.fillRect(x, y, s, s)
  g.save()
  g.beginPath()
  g.rect(x, y, s, s)
  g.clip()
  g.fillStyle = c.hazard
  g.beginPath()
  for (let k = -s; k < s; k += 12) {
    g.moveTo(x + k, y + s)
    g.lineTo(x + k + 6, y + s)
    g.lineTo(x + k + 6 + s, y)
    g.lineTo(x + k + s, y)
  }
  g.fill()
  g.restore()
}
