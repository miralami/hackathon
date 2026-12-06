import { config } from '../../config'
import { draw } from '../../systems/draw'
import type { Rect } from '../../systems/collision'
import { drawTiles, isSolid, parseLevel } from '../../systems/tilemap'
import { drawDecorArt, drawTileArt, tilesReady } from './art'
import { floatingIssues, spacingIssues } from './spacing'
import type { Point, TileMap } from '../../systems/tilemap'

/** Pemilik: Level (#2). Muat level dari config.delivery.levels dan gambar tile-nya. */
export interface DeliveryLevel {
  map: TileMap
  courier: Point
  receiver: Rect
}

export function levelCount(): number {
  return config.delivery.levels.length
}

export function loadLevel(index: number): DeliveryLevel {
  const D = config.delivery
  const def = D.levels[Math.max(0, Math.min(index, D.levels.length - 1))]!
  if (import.meta.env.DEV) for (const issue of [...spacingIssues(def.rows), ...floatingIssues(def.rows)]) console.warn(`[level ${def.name}] ${issue}`)
  // Tile padat tetap tersimpan di peta; soket/jembatan disimpan lewat `keep` (dibaca seals.ts).
  const T = D.tiles
  const map = parseLevel(def.rows, D.tile, D.solid, T.socket + T.bridge)
  const courier = map.spawns.P?.[0] ?? { x: 75, y: 465 }
  return { map, courier, receiver: zoneOf(map.spawns.R ?? [], D.tile) }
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
 * dan bagi buta warna): batu altar = pita oranye + rune + cahaya, foam = gelombang mint, hazard = garis miring merah.
 */
export function drawLevel(ctx: CanvasRenderingContext2D, level: DeliveryLevel, time = 0): void {
  const c = config.delivery.colors
  // Grid latar 1px: detail halus ini yang paling terlihat pecah saat resolusi turun.
  const { w, h } = config.view
  const map = level.map
  if (!tilesReady()) {
    ctx.fillStyle = c.backdrop
    for (let x = 0; x < w; x += 30) ctx.fillRect(x, 0, 1, h)
    for (let y = 0; y < h; y += 30) ctx.fillRect(0, y, w, 1)
  }
  drawTiles(ctx, map, (g, ch, x, y, s) => {
    if (drawTileArt(g, map, ch, x, y, s, time)) return
    const open = !isSolid(map, x / s, y / s - 1)
    if (ch === '=') drawPlate(g, x, y, s, open, time)
    else if (ch === '~') drawFoam(g, x, y, s, open)
    else if (ch === '^') drawHazard(g, x, y, s)
    else if (drawSealTile(g, ch, x, y, s, time)) return
    else {
      g.fillStyle = c.floor
      g.fillRect(x, y, s, s)
      if (open) {
        g.fillStyle = c.floorTop
        g.fillRect(x, y, s, 2)
      }
    }
  })
  drawDecorArt(ctx, map, level.receiver)
}

/** Batu altar: oranye, rune berlian di tengah, cahaya berdenyut pelan di permukaan terbuka. */
function drawPlate(g: CanvasRenderingContext2D, x: number, y: number, s: number, open: boolean, t: number): void {
  const c = config.delivery.colors
  if (open) draw.glow(g, x + s / 2, y, 30, c.plate, 0.35 + 0.15 * Math.sin(t * 2.5))
  g.fillStyle = c.plateDark
  g.fillRect(x, y, s, s)
  g.fillStyle = c.plate
  if (open) g.fillRect(x, y, s, 8)
  g.beginPath()
  g.moveTo(x + s / 2, y + 11)
  g.lineTo(x + s / 2 + 6, y + 19)
  g.lineTo(x + s / 2, y + 27)
  g.lineTo(x + s / 2 - 6, y + 19)
  g.closePath()
  g.fill()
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

/**
 * Tile pivot. Bentuk tebal (>= 6px) supaya tetap terbaca di 320x180:
 * soket = pilar ungu dengan cincin (terisi = berlian kaca), jembatan tertutup = garis putus-putus,
 * jembatan terbuka = lantai ungu padat, segel = dinding ungu bergaris, segel terbuka = sisa samar.
 */
function drawSealTile(g: CanvasRenderingContext2D, ch: string, x: number, y: number, s: number, t: number): boolean {
  const T = config.delivery.tiles
  const c = config.delivery.colors
  if (ch === T.socket || ch === T.socketFilled) {
    g.fillStyle = c.socketDark
    g.fillRect(x + 7, y + s - 12, s - 14, 12)
    g.strokeStyle = c.socket
    g.lineWidth = 4
    g.beginPath()
    g.arc(x + s / 2, y + s / 2 - 2, 8, 0, Math.PI * 2)
    g.stroke()
    if (ch === T.socketFilled) {
      g.fillStyle = c.shard
      g.beginPath()
      g.moveTo(x + s / 2, y + s / 2 - 9)
      g.lineTo(x + s / 2 + 6, y + s / 2 - 2)
      g.lineTo(x + s / 2, y + s / 2 + 5)
      g.lineTo(x + s / 2 - 6, y + s / 2 - 2)
      g.fill()
    }
  } else if (ch === T.bridge) {
    g.fillStyle = c.bridge
    g.globalAlpha = 0.55 + 0.15 * Math.sin(t * 2 + x * 0.05)
    g.fillRect(x + 3, y, s / 2 - 3, 6)
    g.fillRect(x + s / 2 + 3, y, s / 2 - 6, 6)
    g.globalAlpha = 1
  } else if (ch === T.bridgeOpen) {
    g.fillStyle = c.sealDark
    g.fillRect(x, y, s, s)
    g.fillStyle = c.bridge
    g.fillRect(x, y, s, 6)
    g.fillRect(x + ((x / s) % 3) * 8 + 2, y + 12, 8, 4)
  } else if (ch === T.seal) {
    g.fillStyle = c.sealDark
    g.fillRect(x, y, s, s)
    g.fillStyle = c.seal
    g.fillRect(x + 6, y, 6, s)
    g.fillRect(x + s - 12, y, 6, s)
  } else if (ch === T.sealOpen) {
    g.fillStyle = c.seal
    g.globalAlpha = 0.18
    g.fillRect(x + 6, y + 4, 6, 8)
    g.fillRect(x + s - 12, y + 16, 6, 8)
    g.globalAlpha = 1
  } else return false
  return true
}
