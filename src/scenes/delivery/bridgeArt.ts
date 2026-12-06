import { config } from '../../config'
import { tileAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import appearUrl from '../../../art/export/bridge_appear.png'
import ghostUrl from '../../../art/export/bridge_ghost.png'

/**
 * Pemilik: Art (#4). Jembatan gambar tim (Piskel): bridge_ghost.png (4 frame 128x40) untuk '%'
 * dan bridge_appear.png (6 frame 128x40) untuk '&'. Tiap frame lebar 8 kolom 16 px, jadi satu deret
 * jembatan digambar sekali dari tile pertamanya lalu direntangkan selebar deret (seperti runeArt).
 */
const FW = 128
const FH = 40
const COL = 16
/** Baris papan jembatan dalam sprite: disejajarkan dengan permukaan tile (tempat kaki kurir). */
const DECK = 17
const GHOST_FRAMES = 4
const APPEAR_FRAMES = 6
const APPEAR_STEP = 0.12

function load(url: string): HTMLImageElement {
  const img = new Image()
  img.src = url
  return img
}
const IMG = { ghost: load(ghostUrl), appear: load(appearUrl) }
const ready = (img: HTMLImageElement): boolean => img.complete && img.naturalWidth > 0

/** Waktu (detik level) tiap deret jembatan pertama kali terlihat terbuka, per peta. */
const openedAt = new WeakMap<TileMap, Map<number, number>>()

/**
 * Gambar deret '%' / '&' dari tile pertamanya; tile lanjutan cukup ditandai tertangani.
 * '%' = hantu berkedip; '&' = animasi muncul sekali saat soket terisi lalu kayu penuh.
 */
export function drawBridgeArt(g: CanvasRenderingContext2D, map: TileMap, ch: string, x: number, y: number, s: number, t: number): boolean {
  const T = config.delivery.tiles
  if ((ch !== T.bridge && ch !== T.bridgeOpen) || !ready(IMG.ghost) || !ready(IMG.appear)) return false
  const c = Math.round(x / s)
  const r = Math.round(y / s)
  if (tileAt(map, c - 1, r) === ch) return true
  let n = 1
  while (tileAt(map, c + n, r) === ch) n++
  const open = ch === T.bridgeOpen
  let f: number
  if (open) {
    const key = r * map.cols + c
    let seen = openedAt.get(map)
    if (!seen) openedAt.set(map, (seen = new Map()))
    if (!seen.has(key)) seen.set(key, t)
    f = Math.min(APPEAR_FRAMES - 1, Math.floor((t - seen.get(key)!) / APPEAR_STEP))
  } else f = Math.floor(t * 7 + c * 0.6) % GHOST_FRAMES
  const scale = s / COL
  g.imageSmoothingEnabled = false
  g.drawImage(open ? IMG.appear : IMG.ghost, f * FW, 0, FW, FH, Math.round(x), Math.round(y - DECK * scale), Math.round(n * s), Math.round(FH * scale))
  return true
}
