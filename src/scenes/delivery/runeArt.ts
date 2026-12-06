import { config } from '../../config'
import { events } from '../../core/events'
import { draw } from '../../systems/draw'
import { tileAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import type { ReceiverState } from './receiver'
import portalUrl from '../../../art/export/portal.png'
import altarStoneUrl from '../../../art/export/shard_altar.png'
import socketUrl from '../../../art/export/stone_socket.png'
import wallUrl from '../../../art/export/rune_wall.png'

/**
 * Pemilik: Art (#4). Segel, soket, dan altar gambar tim (Piskel).
 * rune_wall.png (32x256): tutup 0-15, badan rune 16-247 (diulang sesuai panjang), alas 248-255. Satu deret segel
 * '|' digambar sebagai satu tiang utuh dari tile pertamanya; deret mendatar (trapdoor) diputar 90 derajat.
 * Segel terbuka ':' = tiang yang sama, transparan. portal.png: 8 frame 32x48 berputar, digambar 2x rata bawah zona
 * altar dengan cahaya warna keadaan (diam ungu, scan biru, terima hijau, tolak merah).
 * stone_socket.png: 10 frame 32x32 digambar 2x rata bawah tile: kosong 0/1 berdenyut (tanda masukkan), terisi =
 * pemasangan 2-5 sekali sejak pertama terlihat terisi, lalu aktif 6-9 berulang.
 * shard_altar.png (batu altar '='): 8 frame 32x48 digambar 1x rata bawah tile (alas tugu = permukaan pijakan):
 * kepingan melayang 0-5, kilat 6 lalu kosong 7 sebentar setelah dibanting ('shard:gain' di dekatnya).
 */
function load(url: string): HTMLImageElement {
  const img = new Image()
  img.src = url
  return img
}
const IMG = { wall: load(wallUrl), portal: load(portalUrl), socket: load(socketUrl), altarStone: load(altarStoneUrl) }
const ready = (img: HTMLImageElement): boolean => img.complete && img.naturalWidth > 0
const CAP = 16
const BASE = 8
const BODY = 256 - CAP - BASE

/** Tiang selebar 32 (x -1..31 lokal) dan sepanjang `len` mulai y = 0 lokal. */
function pillar(g: CanvasRenderingContext2D, len: number): void {
  const img = IMG.wall
  g.drawImage(img, 0, 0, 32, CAP, -1, 0, 32, CAP)
  for (let y = CAP; y < len - BASE; y += BODY) {
    const h = Math.min(BODY, len - BASE - y)
    g.drawImage(img, 0, CAP, 32, h, -1, y, 32, h)
  }
  g.drawImage(img, 0, 256 - BASE, 32, BASE, -1, len - BASE, 32, BASE)
}

/** Segel '|' / ':' sebagai tiang rune. True = tile ini sudah ditangani (termasuk tile lanjutan deret). */
export function drawRuneSeal(g: CanvasRenderingContext2D, map: TileMap, ch: string, x: number, y: number, s: number): boolean {
  const T = config.delivery.tiles
  if ((ch !== T.seal && ch !== T.sealOpen) || !ready(IMG.wall)) return false
  const c = Math.round(x / s)
  const r = Math.round(y / s)
  const side = tileAt(map, c - 1, r) === ch || tileAt(map, c + 1, r) === ch
  const vertical = tileAt(map, c, r - 1) === ch || tileAt(map, c, r + 1) === ch || !side
  // Hanya tile pertama deret yang menggambar; sisanya cukup dilewati.
  if (vertical ? tileAt(map, c, r - 1) === ch : tileAt(map, c - 1, r) === ch) return true
  let n = 1
  while (tileAt(map, vertical ? c : c + n, vertical ? r + n : r) === ch) n++
  g.save()
  g.imageSmoothingEnabled = false
  if (ch === T.sealOpen) g.globalAlpha *= 0.25
  if (vertical) g.translate(x, y)
  else {
    g.translate(x, y + s)
    g.rotate(-Math.PI / 2)
  }
  pillar(g, n * s)
  g.restore()
  return true
}

const LIGHT = ['#b48cf0', '#8fd3ff', '#9be15d', '#ff6b5b']

export function drawPortalArt(g: CanvasRenderingContext2D, r: ReceiverState, t: number): boolean {
  if (!ready(IMG.portal)) return false
  let i = 0
  if (r.scanT > 0) i = 1
  else if (r.result && r.resultT > 0) i = r.result === 'accepted' ? 2 : 3
  const z = r.zone
  const cx = Math.round(z.x + z.w / 2)
  const bottom = Math.round(z.y + z.h)
  draw.glow(g, cx, bottom - 52, 50, LIGHT[i]!, i === 0 ? 0.25 + 0.08 * Math.sin(t * 2) : 0.5)
  const f = Math.floor(t * (r.scanT > 0 ? 20 : 10)) % 8
  g.imageSmoothingEnabled = false
  g.drawImage(IMG.portal, f * 32, 0, 32, 48, cx - 32, bottom - 96, 64, 96)
  if (i > 1) draw.glow(g, cx, bottom - 52, 30, LIGHT[i]!, 0.35)
  return true
}

/** Waktu (detik level) soket pertama kali terlihat terisi, per peta; peta baru tiap level/ulang. */
const filledAt = new WeakMap<TileMap, Map<number, number>>()

export function drawStoneSocket(g: CanvasRenderingContext2D, map: TileMap, ch: string, x: number, y: number, s: number, t: number): boolean {
  const T = config.delivery.tiles
  if ((ch !== T.socket && ch !== T.socketFilled) || !ready(IMG.socket)) return false
  let f = Math.floor(t / 0.6) % 2
  if (ch === T.socketFilled) {
    let seen = filledAt.get(map)
    if (!seen) filledAt.set(map, (seen = new Map()))
    const key = Math.round(y / s) * map.cols + Math.round(x / s)
    if (!seen.has(key)) seen.set(key, t)
    const age = t - seen.get(key)!
    f = age < 0.4 ? 2 + Math.floor(age / 0.1) : 6 + (Math.floor((age - 0.4) / 0.15) % 4)
    draw.glow(g, x + s / 2, y + s - 22, 30, config.delivery.colors.shard, 0.3)
  }
  g.imageSmoothingEnabled = false
  g.drawImage(IMG.socket, f * 32, 0, 32, 32, Math.round(x + s / 2 - 32), Math.round(y + s - 64), 64, 64)
  return true
}

/** Banting terakhir (posisi dunia + waktu nyata) untuk kilat tugu altar. */
let slam = { x: -1e9, y: -1e9, at: -1e9 }

/** Dipanggil bindArt: catat banting supaya tugu yang dibanting berkilat lalu kosong sebentar. */
export function bindShardAltar(): () => void {
  return events.on('shard:gain', ({ x, y }) => {
    slam = { x, y, at: performance.now() }
  })
}

export function drawShardAltar(g: CanvasRenderingContext2D, ch: string, x: number, y: number, s: number, t: number): boolean {
  if (ch !== '=' || !ready(IMG.altarStone)) return false
  const c = Math.round(x / s)
  let f = (Math.floor(t / 0.13) + c * 2) % 6
  const since = (performance.now() - slam.at) / 1000
  // Hanya tugu di bawah kaki kurir saat banting (kaki = tepi atas tile ini).
  if (Math.floor(slam.x / s) === c && Math.abs(slam.y - y) < s && since < 0.7) f = since < 0.15 ? 6 : 7
  g.imageSmoothingEnabled = false
  g.drawImage(IMG.altarStone, f * 32, 0, 32, 48, Math.round(x + s / 2 - 16), Math.round(y + s - 48), 32, 48)
  return true
}
