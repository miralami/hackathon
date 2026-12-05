import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import { postfx } from '../../systems/postfx'
import { isSolid } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import type { ReceiverState } from './receiver'
import altarUrl from '../../../art/export/altar.png'
import bgUrl from '../../../art/export/bg_flat.png'
import courierUrl from '../../../art/export/courier.png'
import relicUrl from '../../../art/export/relic.png'
import tilesUrl from '../../../art/export/tiles.png'

/**
 * Pemilik: Art (#4). Sprite pixel-art dari art/export (sumber: art/src/*.aseprite, lihat art/README.md).
 * 1 px art = 2 px game. Setiap fungsi mengembalikan false bila gambar belum termuat, supaya
 * pemanggil tetap memakai gambar prosedural lama sebagai cadangan.
 */
const SCALE = 2

function load(url: string): HTMLImageElement {
  const img = new Image()
  img.src = url
  return img
}
const IMG = { altar: load(altarUrl), bg: load(bgUrl), courier: load(courierUrl), relic: load(relicUrl), tiles: load(tilesUrl) }
const ready = (img: HTMLImageElement): boolean => img.complete && img.naturalWidth > 0

/** Gambar frame ke-i (0-based) dari spritesheet horizontal. */
function frame(g: CanvasRenderingContext2D, img: HTMLImageElement, i: number, fw: number, fh: number, x: number, y: number, flip = false): void {
  g.imageSmoothingEnabled = false
  const w = fw * SCALE
  const h = fh * SCALE
  if (!flip) {
    g.drawImage(img, i * fw, 0, fw, fh, Math.round(x), Math.round(y), w, h)
    return
  }
  g.save()
  g.translate(Math.round(x) + w, Math.round(y))
  g.scale(-1, 1)
  g.drawImage(img, i * fw, 0, fw, fh, 0, 0, w, h)
  g.restore()
}

/** Pilih frame dari daftar durasi (detik) secara berulang. */
function pick(frames: readonly number[], durs: readonly number[], t: number): number {
  const total = durs.reduce((a, b) => a + b, 0)
  let m = t % total
  for (let i = 0; i < frames.length; i++) {
    if (m < durs[i]!) return frames[i]!
    m -= durs[i]!
  }
  return frames[0]!
}

/**
 * Dipanggil index.ts saat scene masuk: bloom global (gaya neon menu) membuat pixel-art pucat,
 * jadi dimatikan selama delivery. Mengembalikan fungsi untuk memulihkan.
 */
export function bindArt(): () => void {
  const prev = postfx.bloom
  postfx.bloom = false
  return () => {
    postfx.bloom = prev
  }
}

/** True bila tileset sudah termuat (level.ts melewati grid latar prosedural). */
export const tilesReady = (): boolean => ready(IMG.tiles)

// ---- latar ----
export function drawBackgroundArt(g: CanvasRenderingContext2D): boolean {
  if (!ready(IMG.bg)) return false
  g.imageSmoothingEnabled = false
  g.drawImage(IMG.bg, 0, 0, config.view.w, config.view.h)
  return true
}

// ---- tile ----
const TILE = {
  grass_top: 0, grass_left: 1, grass_right: 2, grass_single: 3, dirt: 4, dirt_left: 5, dirt_right: 6,
  dirt_bottom: 7, dirt_alt: 8, altar_stone: 9, foam: 10, hazard: 11, socket_empty: 12, socket_filled: 13,
  bridge_closed: 14, bridge_open: 15, seal_closed: 16, seal_open: 17,
} as const

function tileIndex(map: TileMap, ch: string, c: number, r: number): number {
  const T = config.delivery.tiles
  const special: Record<string, number> = {
    '=': TILE.altar_stone, '~': TILE.foam, '^': TILE.hazard,
    [T.socket]: TILE.socket_empty, [T.socketFilled]: TILE.socket_filled,
    [T.bridge]: TILE.bridge_closed, [T.bridgeOpen]: TILE.bridge_open,
    [T.seal]: TILE.seal_closed, [T.sealOpen]: TILE.seal_open,
  }
  if (ch in special) return special[ch]!
  if (ch !== '#') return -1
  const up = !isSolid(map, c, r - 1)
  const left = !isSolid(map, c - 1, r)
  const right = !isSolid(map, c + 1, r)
  if (up) return left && right ? TILE.grass_single : left ? TILE.grass_left : right ? TILE.grass_right : TILE.grass_top
  if (left) return TILE.dirt_left
  if (right) return TILE.dirt_right
  if (!isSolid(map, c, r + 1)) return TILE.dirt_bottom
  return (c * 7 + r * 3) % 9 === 0 ? TILE.dirt_alt : TILE.dirt
}

/** Tile di (x, y) dunia, ukuran s. False = tidak dikenal / belum termuat. */
export function drawTileArt(g: CanvasRenderingContext2D, map: TileMap, ch: string, x: number, y: number, s: number): boolean {
  if (!ready(IMG.tiles)) return false
  const i = tileIndex(map, ch, Math.round(x / s), Math.round(y / s))
  if (i < 0) return false
  g.imageSmoothingEnabled = false
  g.drawImage(IMG.tiles, i * 15, 0, 15, 15, x, y, s, s)
  return true
}

// ---- kurir (16x16; idle 0-3, run 4-9, jump 10, fall 11) ----
export function drawCourierArt(g: CanvasRenderingContext2D, b: PlatformBody, facing: number, t: number): boolean {
  if (!ready(IMG.courier)) return false
  let i: number
  if (!b.onGround) i = b.vy < 0 ? 10 : 11
  else if (Math.abs(b.vx) > 20) i = pick([4, 5, 6, 7, 8, 9], [0.08, 0.08, 0.08, 0.08, 0.08, 0.08], t)
  else i = pick([0, 1, 2, 3], [0.22, 0.22, 0.22, 0.12], t)
  const w = 16 * SCALE
  frame(g, IMG.courier, i, 16, 16, b.x + b.w / 2 - w / 2, b.y + b.h - w, facing < 0)
  return true
}

// ---- relik di punggung (13x13; pristine 0-1, chipped 2, cracked 3, critical 4) ----
export function drawRelicArt(g: CanvasRenderingContext2D, b: PlatformBody, facing: number, dmg: number, t: number): boolean {
  if (!ready(IMG.relic)) return false
  const s = config.delivery.states
  const i = dmg >= s.critical ? 4 : dmg >= s.cracked ? 3 : dmg >= s.chipped ? 2 : pick([0, 1], [1.2, 0.15], t)
  const size = 13 * SCALE
  const cx = b.x + b.w / 2 - facing * (b.w / 2 + 2)
  const cy = b.y + 8 + Math.round(Math.sin(t * 4) * 0.6)
  frame(g, IMG.relic, i, 13, 13, cx - size / 2, cy - size / 2)
  return true
}

// ---- altar (64x56; idle 0-1, scan 2-5, accept 6-7, reject 8-9) ----
export function drawAltarArt(g: CanvasRenderingContext2D, r: ReceiverState, t: number): boolean {
  if (!ready(IMG.altar)) return false
  let i: number
  if (r.scanT > 0) i = pick([2, 3, 4, 5], [0.09, 0.09, 0.09, 0.09], t)
  else if (r.result && r.resultT > 0) i = r.result === 'accepted' ? pick([6, 7], [0.15, 0.15], t) : pick([8, 9], [0.12, 0.12], t)
  else i = pick([0, 1], [0.3, 0.3], t)
  const z = r.zone
  frame(g, IMG.altar, i, 64, 56, z.x + z.w / 2 - 64, z.y + z.h - 56 * SCALE)
  return true
}
