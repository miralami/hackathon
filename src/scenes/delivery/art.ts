import { config } from '../../config'
import { events } from '../../core/events'
import { draw } from '../../systems/draw'
import type { PlatformBody } from '../../systems/platformer'
import { postfx } from '../../systems/postfx'
import { isSolid, tileAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import type { Rect } from '../../systems/collision'
import { drawBridgeTile, drawPortal } from './artfx'
import { drawBridgeArt } from './bridgeArt'
import { drawLayeredBackground } from './backgroundArt'
import { bindShardAltar, drawPortalArt, drawRuneSeal, drawShardAltar, drawStoneSocket } from './runeArt'
import type { ReceiverState } from './receiver'
import altarUrl from '../../../art/export/altar.png'
import bgUrl from '../../../art/export/bg_flat.png'
import courierUrl from '../../../art/export/courier.png'
import crystalsUrl from '../../../art/export/crystals.png'
import decorUrl from '../../../art/export/decor.png'
import forestUrl from '../../../art/export/forest_sheet.png'
import grassUrl from '../../../art/export/grass_front.png'
import socketUrl from '../../../art/export/socket.png'
import { drawRelicPng, drawRelicSprite } from './relicArt'
import relicBigUrl from '../../../art/export/relic_big.png'
import relicUrl from '../../../art/export/relic.png'
import tilesUrl from '../../../art/export/tiles.png'

/**
 * Pemilik: Art (#4). Urutan sumber per fungsi: sprite Piskel tim -> skrip Aseprite / aset lokal ->
 * gambar prosedural lama. Bebas aset AI generatif.
 */

function load(url: string): HTMLImageElement {
  const img = new Image()
  img.src = url
  return img
}
const IMG = {
  altar: load(altarUrl), bg: load(bgUrl), courier: load(courierUrl), crystals: load(crystalsUrl),
  decor: load(decorUrl), forest: load(forestUrl), grass: load(grassUrl), socket: load(socketUrl),
  relic: load(relicUrl), relicBig: load(relicBigUrl), tiles: load(tilesUrl),
}
const ready = (img: HTMLImageElement): boolean => img.complete && img.naturalWidth > 0

const anim = { pendingPlace: false, pendingHurt: false, placeUntil: 0, hurtUntil: 0, landUntil: 0, wasGround: true }
function bindCourierAnim(): () => void {
  const offs = [
    events.on('shard:place', () => { anim.pendingPlace = true }),
    events.on('receiver:result', ({ result }) => { if (result === 'accepted') anim.pendingPlace = true }),
    events.on('artifact:impact', ({ add }) => { if (add > 0) anim.pendingHurt = true }),
  ]
  return () => offs.forEach((off) => off())
}
function courierPose(b: PlatformBody, t: number): { hurt: boolean; place: boolean; land: boolean } {
  if (anim.pendingPlace) { anim.placeUntil = t + 0.4; anim.pendingPlace = false }
  if (anim.pendingHurt) { anim.hurtUntil = t + 0.35; anim.pendingHurt = false }
  if (b.onGround && !anim.wasGround) anim.landUntil = t + 0.12
  anim.wasGround = b.onGround
  return { hurt: anim.hurtUntil > t, place: anim.placeUntil > t, land: anim.landUntil > t }
}

const FOREST_DECOR = [
  [329, 92, 72, 50], [257, 75, 45, 66], [83, 73, 74, 66], [84, 155, 71, 60],
] as const
function drawForestDecor(g: CanvasRenderingContext2D, k: number, x: number, y: number, flip: boolean): void {
  if (!ready(IMG.forest)) return
  const [sx, sy, sw, sh] = FOREST_DECOR[k % FOREST_DECOR.length]!
  g.imageSmoothingEnabled = false
  if (!flip) { g.drawImage(IMG.forest, sx, sy, sw, sh, Math.round(x - sw / 2), Math.round(y - sh), sw, sh); return }
  g.save()
  g.translate(Math.round(x - sw / 2) + sw, Math.round(y - sh))
  g.scale(-1, 1)
  g.drawImage(IMG.forest, sx, sy, sw, sh, 0, 0, sw, sh)
  g.restore()
}

/** Gambar frame ke-i (0-based) dari spritesheet horizontal. */
function frame(g: CanvasRenderingContext2D, img: HTMLImageElement, i: number, fw: number, fh: number, x: number, y: number, flip = false, scale = 1): void {
  g.imageSmoothingEnabled = false
  const w = fw * scale
  const h = fh * scale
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
  const off = bindCourierAnim()
  const offAltar = bindShardAltar()
  return () => {
    postfx.bloom = prev
    off()
    offAltar()
  }
}

/** True bila tileset sudah termuat (level.ts melewati grid latar prosedural). */
export const tilesReady = (): boolean => ready(IMG.tiles)

// ---- latar ----
export function drawBackgroundArt(g: CanvasRenderingContext2D): boolean {
  if (drawLayeredBackground(g)) return true
  if (!ready(IMG.bg)) return false
  g.imageSmoothingEnabled = false
  g.drawImage(IMG.bg, 0, 0, config.view.w, config.view.h)
  return true
}

// ---- tile ----
const TILE = {
  grass_top: 0, grass_left: 1, grass_right: 2, grass_single: 3, dirt: 4, dirt_left: 5, dirt_right: 6,
  dirt_bottom: 7, dirt_alt: 8, altar_stone: 9, foam: 10, hazard: 11, socket_empty: 12, socket_filled: 13,
  bridge_closed: 14, bridge_open: 15, seal_closed: 16, seal_open: 17, seal_plain: 18,
} as const

/**
 * Tanah untuk autotile: hanya tile tanah sungguhan. Segel, soket, dan jembatan TIDAK dihitung, supaya
 * rumput tetap tumbuh di bawah segel/soket dan pilar tidak terpotong jadi tiang batu terpisah.
 */
const GROUND = '#=~^'
const ground = (map: TileMap, c: number, r: number): boolean => GROUND.includes(tileAt(map, c, r))

function tileIndex(map: TileMap, ch: string, c: number, r: number): number {
  const T = config.delivery.tiles
  const special: Record<string, number> = {
    '=': TILE.altar_stone, '~': TILE.foam, '^': TILE.hazard,
    [T.socket]: TILE.socket_empty, [T.socketFilled]: TILE.socket_filled,
    [T.bridge]: TILE.bridge_closed, [T.bridgeOpen]: TILE.bridge_open,
    [T.seal]: TILE.seal_closed, [T.sealOpen]: TILE.seal_open,
  }
  // Segel: rune hanya di baris genap supaya dinding bata tidak penuh rune berulang.
  if (ch === T.seal && r % 2 === 1) return TILE.seal_plain
  if (ch in special) return special[ch]!
  if (ch !== '#') return -1
  const up = !ground(map, c, r - 1)
  const left = !ground(map, c - 1, r)
  const right = !ground(map, c + 1, r)
  if (up) return left && right ? TILE.grass_single : left ? TILE.grass_left : right ? TILE.grass_right : TILE.grass_top
  if (left) return TILE.dirt_left
  if (right) return TILE.dirt_right
  if (!ground(map, c, r + 1)) return TILE.dirt_bottom
  return (c * 7 + r * 3) % 9 === 0 ? TILE.dirt_alt : TILE.dirt
}

/** Tile di (x, y) dunia, ukuran s. False = tidak dikenal / belum termuat. */
export function drawTileArt(g: CanvasRenderingContext2D, map: TileMap, ch: string, x: number, y: number, s: number, t = 0): boolean {
  if (drawBridgeArt(g, map, ch, x, y, s, t)) return true
  if (!ready(IMG.tiles)) return false
  const T = config.delivery.tiles
  if (drawStoneSocket(g, map, ch, x, y, s, t)) return true
  if ((ch === T.socket || ch === T.socketFilled) && ready(IMG.socket)) {
    // Soket = ancient idol 48x48 rata bawah tile; kosong frame 0, terisi animasi frame 1-9.
    const f = ch === T.socket ? 0 : 1 + (Math.floor(t * 9) % 9)
    if (f > 0) draw.glow(g, x + s / 2, y + s - 16, 34, config.delivery.colors.shard, 0.35)
    // Idol 48 px lebih lebar dari tile: bila satu sisi bawahnya lubang, geser ke atas pijakan supaya
    // tidak menggantung (posisi soket untuk gameplay tetap di tile-nya).
    const c = Math.round(x / s)
    const r = Math.round(y / s)
    const solidL = isSolid(map, c - 1, r + 1)
    const solidR = isSolid(map, c + 1, r + 1)
    const nudge = solidL === solidR ? 0 : solidR ? 9 : -9
    frame(g, IMG.socket, f, 48, 48, x + s / 2 - 24 + nudge, y + s - 48)
    return true
  }
  if (ch === '^' && ready(IMG.crystals)) {
    // Duri = gugus kristal merah (crystals.png, 2 frame 32x32 rata bawah): berkilau bergantian per kolom,
    // kolom ganjil dicerminkan supaya deretan duri tidak seragam.
    const c = Math.round(x / s)
    frame(g, IMG.crystals, Math.floor(t * 2 + c * 0.7) % 2, 32, 32, x + s / 2 - 16, y + s - 32, c % 2 === 1)
    return true
  }
  if (drawRuneSeal(g, map, ch, x, y, s)) return true
  if (drawShardAltar(g, ch, x, y, s, t)) return true
  if (drawBridgeTile(g, map, ch, x, y, s, t)) return true
  const i = tileIndex(map, ch, Math.round(x / s), Math.round(y / s))
  if (i < 0) return false
  g.imageSmoothingEnabled = false
  g.drawImage(IMG.tiles, i * 30, 0, 30, 30, x, y, s, s)
  return true
}

// ---- dekorasi gaya High Forest (decor.png: 11 sel 64x64, rata bawah) ----
interface Decor { i: number; x: number; y: number; flip: boolean }
const decorCache = new WeakMap<TileMap, Decor[]>()
/** Karakter objek gameplay; dekorasi menjauh 1 kolom supaya objek tetap terbaca. */
const BUSY = '=~^oO%&|:'
/** Indeks decor.png: semua, dan yang pendek (rumput, jamur kecil, batu kecil). */
const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 100, 101, 102, 103]
const SMALL = [6, 7, 9]

function hash(a: number, b: number): number {
  let n = (a * 374761393 + b * 668265263) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function placeDecor(map: TileMap, avoid: Rect): Decor[] {
  const out: Decor[] = []
  const s = map.size
  let last = -9
  for (let r = 1; r < map.rows; r++) {
    for (let c = 1; c < map.cols - 1; c++) {
      if (tileAt(map, c, r) !== '#' || isSolid(map, c, r - 1)) continue
      if (isSolid(map, c - 1, r - 1) || isSolid(map, c + 1, r - 1) || !isSolid(map, c - 1, r) || !isSolid(map, c + 1, r)) continue
      // Objek gameplay di kolom yang sama = kosong; di kolom sebelah = hanya dekorasi kecil.
      const near = (dc: number): boolean => [-2, -1, 0, 1].some((dr) => BUSY.includes(tileAt(map, c + dc, r + dr)))
      if (near(0)) continue
      const x = c * s + s / 2
      if (x > avoid.x - s * 1.5 && x < avoid.x + avoid.w + s * 1.5 && r * s >= avoid.y) continue
      const h = hash(c, r)
      if (h < 0.12 || c - last < 2) continue
      last = c
      const pool = near(-1) || near(1) ? SMALL : ALL
      out.push({ i: pool[Math.floor(hash(r, c) * pool.length)]!, x: x + Math.round((h - 0.7) * 10), y: r * s + 4, flip: hash(c + 7, r) > 0.5 })
    }
  }
  // Lumut gantung di bawah langit-langit (tile padat dengan udara di bawah), menjauh dari objek.
  for (let c = 1; c < map.cols - 1; c++) {
    for (let r = 1; r < map.rows - 2; r++) {
      if (!isSolid(map, c, r) || isSolid(map, c, r + 1) || hash(c * 3, r) > 0.16) continue
      if ([0, 1, 2, 3].some((dr) => BUSY.includes(tileAt(map, c, r + 1 + dr)))) continue
      out.push({ i: 200, x: c * s + s / 2, y: (r + 1) * s, flip: false })
    }
  }
  return out
}

/** Tinggi rumput depan di atas permukaan tile (px). Collider tidak berubah: tetap di tepi tile. */
const GRASS_LIFT = 7

/**
 * Ujung rumput di depan kurir (dipanggil render.ts SETELAH kurir): rumput menjulang sedikit di atas
 * permukaan pijakan sehingga kaki tertutup, sementara pijakan tetap sejajar jembatan.
 */
export function drawGrassFront(g: CanvasRenderingContext2D, map: TileMap): void {
  if (!ready(IMG.grass)) return
  g.imageSmoothingEnabled = false
  const s = map.size
  for (let r = 1; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (tileAt(map, c, r) !== '#' || ground(map, c, r - 1)) continue
      const i = tileIndex(map, '#', c, r)
      if (i > 3) continue
      g.drawImage(IMG.grass, i * 30, 0, 30, 14, c * s, r * s - GRASS_LIFT, s, 14)
    }
  }
}

/** Lavender, bunga, pakis, jamur, batu lumut di atas tanah datar (kosmetik saja). */
export function drawDecorArt(g: CanvasRenderingContext2D, map: TileMap, avoid: Rect): void {
  if (!ready(IMG.decor)) return
  let list = decorCache.get(map)
  if (!list) decorCache.set(map, (list = placeDecor(map, avoid)))
  for (const d of list) {
    if (d.i === 200) continue
    else if (d.i >= 100) drawForestDecor(g, d.i - 100, d.x, d.y, d.flip)
    else frame(g, IMG.decor, d.i, 64, 64, d.x - 32, d.y - 64, d.flip)
  }
}

// ---- kurir Piskel (tim, 16x16 digambar 2x, menghadap kanan) ----
// Frame unik di sheet: idle 0 (0-1 kembar), lari 2 & 3 (2-7 berselang), lompat 8, jatuh 10, mendarat 12,
// kena 13. Karena banyak frame kembar, gerak ditambah lewat kode tanpa mengubah gambar: badan atas
// (baris 0-10) turun 1 art px bergantian saat diam dan lari, kaki (baris 11-15) tetap di tanah.
const COURIER_SPLIT = 11

function courierFrame(g: CanvasRenderingContext2D, i: number, x: number, y: number, flip: boolean, bob: number): void {
  const S = 2
  g.imageSmoothingEnabled = false
  g.save()
  if (flip) {
    g.translate(Math.round(x) + 16 * S, 0)
    g.scale(-1, 1)
    x = 0
  } else x = Math.round(x)
  y = Math.round(y)
  // kaki dulu, lalu badan atas (bila turun 1 px, menutup baris teratas kaki: tidak ada celah)
  g.drawImage(IMG.courier, i * 16, COURIER_SPLIT, 16, 16 - COURIER_SPLIT, x, y + COURIER_SPLIT * S, 16 * S, (16 - COURIER_SPLIT) * S)
  g.drawImage(IMG.courier, i * 16, 0, 16, COURIER_SPLIT, x, y + bob * S, 16 * S, COURIER_SPLIT * S)
  g.restore()
}

export function drawCourierArt(g: CanvasRenderingContext2D, b: PlatformBody, facing: number, t: number): boolean {
  if (!ready(IMG.courier)) return false
  const pose = courierPose(b, t)
  let i = 0
  let bob = 0
  if (pose.hurt) i = 13
  else if (pose.place || (b.onGround && pose.land)) i = 12
  else if (!b.onGround) i = b.vy < 0 ? 8 : 10
  else if (Math.abs(b.vx) > 20) {
    // 4 fase dari 2 gambar: kontak (atas), turun (bawah) - langkah berganti tiap 0,09 dtk
    const ph = Math.floor(t / 0.09) % 4
    i = ph < 2 ? 2 : 3
    bob = ph % 2
  } else bob = Math.floor(t / 0.45) % 2 // napas pelan
  courierFrame(g, i, b.x + b.w / 2 - 16, b.y + b.h - 32, facing < 0, bob)
  return true
}

/** Potret kurir Piskel tim (dipakai halaman Almanac Controls, bebas aset AI Gemini). */
export function drawCourierPortrait(g: CanvasRenderingContext2D, cx: number, cy: number, t: number): boolean {
  if (!ready(IMG.courier)) return false
  const ph = Math.floor(t / 0.14) % 4
  const i = ph < 2 ? 2 : 3
  const s = 4
  g.imageSmoothingEnabled = false
  g.drawImage(IMG.courier, i * 16, 0, 16, 16, Math.round(cx - 8 * s), Math.round(cy - 8 * s + (ph % 2) * 2), 16 * s, 16 * s)
  return true
}

/**
 * Posisi pusat relik: di depan dada, atau di atas kepala di antara kedua tangan saat naik melompat
 * (frame kurir 8-9: tangan di kolom 2-3 dan 13-14, baris 0-1 sprite 16x16 yang digambar 2x).
 * Perpindahan dada <-> kepala dihaluskan (animasi visual saja, maju dari selisih `t`; dipanggil sekali per frame).
 */
const LIFT_UP = 0.1
const LIFT_DOWN = 0.12
let lift = 0
let liftT = -1

export function relicHold(b: PlatformBody, facing: number, t: number): { x: number; y: number } {
  const up = !b.onGround && b.vy < 0
  const dt = liftT < 0 ? 0 : Math.min(Math.max(t - liftT, 0), 0.1)
  liftT = t
  lift = up ? Math.min(1, lift + dt / LIFT_UP) : Math.max(0, lift - dt / LIFT_DOWN)
  const k = lift * lift * (3 - 2 * lift)
  const cx = b.x + b.w / 2
  const chestX = cx + facing * 12
  const chestY = b.y + 9 + Math.sin(t * 4) * 0.6 * (1 - k)
  const headX = cx + facing
  const headY = b.y + b.h - 32 - 4
  return { x: Math.round(chestX + (headX - chestX) * k), y: Math.round(chestY + (headY - chestY) * k) }
}

// ---- relik kanonis: crystal_relic.png 16x16 gambar tim (relicArt.ts), lalu relic.png 24x24 sebagai cadangan ----
export function relicFrameFor(dmg: number, t = 0): number {
  const s = config.delivery.states
  if (dmg >= s.shattered) return 5
  if (dmg >= s.critical) return 4
  if (dmg >= s.cracked) return 3
  if (dmg >= s.chipped) return 2
  return pick([0, 1], [1.2, 0.15], t)
}

export function drawRelicArt(g: CanvasRenderingContext2D, b: PlatformBody, facing: number, dmg: number, t: number): boolean {
  const p = relicHold(b, facing, t)
  const s = config.delivery.states
  const state = dmg >= s.critical ? 4 : dmg >= s.cracked ? 3 : dmg >= s.chipped ? 2 : 0
  if (drawRelicSprite(g, p.x, p.y, state, t, 1)) return true
  if (!ready(IMG.relic)) return false
  frame(g, IMG.relic, relicFrameFor(dmg, t), 24, 24, p.x - 12, p.y - 12)
  return true
}

/** Gambar frame relik kanonis (0-5; -1 = utuh berkilau) memakai crystal_relic.png gambar tim dulu. */
export function drawRelicFrame(g: CanvasRenderingContext2D, cx: number, cy: number, f: number, scale = 2, t = 0): boolean {
  if (drawRelicPng(g, cx, cy, f, t, scale)) return true
  if (f < 0 && ready(IMG.relicBig)) {
    const size = Math.round(48 * scale)
    g.imageSmoothingEnabled = false
    g.drawImage(IMG.relicBig, Math.round(cx - size / 2), Math.round(cy - size / 2), size, size)
    return true
  }
  if (ready(IMG.relic)) {
    const idx = f < 0 ? pick([0, 1], [1.2, 0.15], t) : Math.max(0, Math.min(5, f))
    const s = Math.max(1, Math.round(scale))
    frame(g, IMG.relic, idx, 24, 24, cx - 12 * s, cy - 12 * s, false, s)
    return true
  }
  return false
}

// ---- altar (132x104; idle 0, scan 1, accept 2, reject 3) ----
export function drawAltarArt(g: CanvasRenderingContext2D, r: ReceiverState, t: number): boolean {
  if (drawPortalArt(g, r, t)) return true
  if (!ready(IMG.altar)) return false
  let i = 0
  if (r.scanT > 0) i = 1
  else if (r.result && r.resultT > 0) i = r.result === 'accepted' ? 2 : 3
  const z = r.zone
  // Tengah zona, tetapi tepi kanan tidak melewati zona (dinding tanah di kanan altar).
  const x0 = Math.min(z.x + z.w / 2 - 66, z.x + z.w - 132)
  const cx = x0 + 66
  draw.glow(g, cx, z.y + z.h - 30, 46, ALTAR_LIGHT[i]!, i === 0 ? 0.25 + 0.08 * Math.sin(t * 2) : 0.45)
  // Pusaran portal di celah antar-pilar (sprite: celah x 36-96, y 32-104), di belakang sprite.
  drawPortal(g, cx, z.y + z.h - 104 + 66, 29, 35, ALTAR_LIGHT[i]!, r.scanT > 0 ? t * 3 : t)
  frame(g, IMG.altar, i, 132, 104, x0, z.y + z.h - 104)
  return true
}
const ALTAR_LIGHT = ['#b48cf0', '#8fd3ff', '#9be15d', '#ff6b5b']

/** Relik besar (layar judul): crystal_relic.png gambar tim, fallback relic_big.png. */
export function drawRelicIcon(g: CanvasRenderingContext2D, cx: number, cy: number, scale: number, t: number): boolean {
  if (drawRelicPng(g, cx, cy, -1, t, scale * 2)) return true
  if (ready(IMG.relicBig)) {
    const size = Math.round(48 * scale)
    g.imageSmoothingEnabled = false
    g.drawImage(IMG.relicBig, Math.round(cx - size / 2), Math.round(cy - size / 2), size, size)
    return true
  }
  return false
}
