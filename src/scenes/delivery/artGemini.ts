import { config } from '../../config'
import { events } from '../../core/events'
import { draw } from '../../systems/draw'
import type { PlatformBody } from '../../systems/platformer'
import type { TileMap } from '../../systems/tilemap'
import type { ReceiverState } from './receiver'
import atlas from '../../../art/export/gemini_atlas.json'
import courierUrl from '../../../art/export/courier_full.png'
import iconsUrl from '../../../art/export/icons.png'
import objectsUrl from '../../../art/export/level_objects.png'
import farUrl from '../../../art/export/parallax_far.png'
import midUrl from '../../../art/export/parallax_mid.png'
import nearUrl from '../../../art/export/parallax_near.png'
import { drawRelicPng } from './relicArt'
import crystalUrl from '../../../art/export/relic_crystal.png'
import statesUrl from '../../../art/export/relic_states.png'
import forestUrl from '../../../art/export/forest_sheet.png'

/**
 * Pemilik: Art (#4). Sprite hasil Gemini (aset AI) yang dibersihkan art/tools/clean_raw.py, plus
 * potongan world/relic dari forest_sheet.png. Semua digambar 1 art px = 1 px layar (kecuali parallax 2x),
 * imageSmoothing off, posisi dibulatkan. Setiap fungsi mengembalikan false bila gambar belum termuat
 * sehingga art.ts jatuh ke aset lama.
 *
 * Belum dipasang (Pivot 2 belum dikerjakan), sudah diekspor dan ada di gemini_atlas.json:
 * - enemies.png: e_patroller0-3, e_drifter0-3, e_sentinel0-3 (38x35, rata bawah). Pakai
 *   gSprite('enemies', 'e_drifter' + frame, x, y) dengan (x, y) = titik bawah-tengah musuh.
 * - icons.png: i_double_jump, i_dash, i_wall_cling, i_warning (26x23) untuk HUD kemampuan.
 * - level_objects.png: o_oneway, o_fragile, o_spring, o_mover, o_shard, o_hangmoss untuk tile baru
 *   `-` `c` `u` `m`; gambar dengan gSprite('level_objects', nama, x, y) rata bawah-tengah tile.
 */
type Sheet = keyof typeof atlas.sheets
type Frame = { rect: number[]; anchor: number[] }

function load(url: string): HTMLImageElement {
  const img = new Image()
  img.src = url
  return img
}
const IMG: Record<string, HTMLImageElement> = {
  courier_full: load(courierUrl), icons: load(iconsUrl), level_objects: load(objectsUrl),
  parallax_far: load(farUrl), parallax_mid: load(midUrl), parallax_near: load(nearUrl),
  relic_crystal: load(crystalUrl), relic_states: load(statesUrl), forest: load(forestUrl),
}
const ok = (k: string): boolean => !!IMG[k] && IMG[k]!.complete && IMG[k]!.naturalWidth > 0
const R = Math.round

function frameOf(sheet: Sheet, name: string): Frame | null {
  const f = (atlas.sheets[sheet].frames as Record<string, Frame>)[name]
  return f ?? null
}

/** Gambar frame atlas dengan titik anchor-nya (bawah-tengah) di (x, y). */
export function gSprite(g: CanvasRenderingContext2D, sheet: Sheet, name: string, x: number, y: number, flip = false, scale = 1): boolean {
  const f = frameOf(sheet, name)
  if (!f || !ok(sheet)) return false
  const [sx, sy, sw, sh] = f.rect as [number, number, number, number]
  const [ax, ay] = f.anchor as [number, number]
  blit(g, IMG[sheet]!, sx, sy, sw, sh, x - ax * scale, y - ay * scale, sw * scale, sh * scale, flip)
  return true
}

function blit(g: CanvasRenderingContext2D, img: HTMLImageElement, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, flip = false): void {
  g.imageSmoothingEnabled = false
  if (!flip) {
    g.drawImage(img, sx, sy, sw, sh, R(dx), R(dy), dw, dh)
    return
  }
  g.save()
  g.translate(R(dx) + dw, R(dy))
  g.scale(-1, 1)
  g.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh)
  g.restore()
}

function cycle(frames: readonly number[], dur: number, t: number): number {
  return frames[Math.floor(t / dur) % frames.length]!
}

// ---------------------------------------------------------------- animasi kurir dari event
const anim = { pendingPlace: false, pendingHurt: false, placeUntil: 0, hurtUntil: 0, landUntil: 0, wasGround: true }

/** Dipanggil bindArt (enter scene): event yang memicu pose menaruh / kena hit. */
export function bindGemini(): () => void {
  const offs = [
    events.on('shard:place', () => { anim.pendingPlace = true }),
    events.on('receiver:result', ({ result }) => { if (result === 'accepted') anim.pendingPlace = true }),
    events.on('artifact:impact', ({ add }) => { if (add > 0) anim.pendingHurt = true }),
  ]
  return () => offs.forEach((off) => off())
}

/** Status pose dari gerak + event (dipakai kurir Gemini dan kurir Piskel di art.ts). */
export function courierPose(b: PlatformBody, t: number): { hurt: boolean; place: boolean; land: boolean } {
  if (anim.pendingPlace) { anim.placeUntil = t + 0.4; anim.pendingPlace = false }
  if (anim.pendingHurt) { anim.hurtUntil = t + 0.35; anim.pendingHurt = false }
  if (b.onGround && !anim.wasGround) anim.landUntil = t + 0.12
  anim.wasGround = b.onGround
  return { hurt: anim.hurtUntil > t, place: anim.placeUntil > t, land: anim.landUntil > t }
}

const COURIER = ['idle0', 'idle1', 'idle2', 'idle3', 'run0', 'run1', 'run2', 'run3', 'jump0', 'jump1', 'jump2', 'jump3', 'land', 'place', 'hurt', 'stumble']

/** Kurir courier_full 54x48 (kaki di anchor). Hitbox tidak berubah; pose dari gerak + event. */
export function gCourier(g: CanvasRenderingContext2D, b: PlatformBody, facing: number, t: number): boolean {
  if (!ok('courier_full')) return false
  const pose = courierPose(b, t)
  let i: number
  if (pose.hurt) i = 14
  else if (pose.place) i = 13
  else if (!b.onGround) i = b.vy < -260 ? 9 : b.vy < 0 ? 10 : 11
  else if (pose.land) i = 12
  // Siklus lari 3 frame (frame ke-4 baris lari adalah pose berdiri, tidak dipakai).
  else if (Math.abs(b.vx) > 20) i = cycle([4, 5, 6], 0.09, t)
  else i = cycle([0, 1, 2, 3], 0.22, t)
  return gSprite(g, 'courier_full', 'c_' + COURIER[i], b.x + b.w / 2, b.y + b.h, facing < 0)
}

/**
 * Kristal relik saja (tanpa cawan) dengan pusat di (x, y) dari relicHold (art.ts: dipegang di dada,
 * terangkat ke atas kepala saat melompat). pristine 0-1 berkilau, chipped 2, cracked 3, critical 4.
 */
export function gRelic(g: CanvasRenderingContext2D, x: number, y: number, dmg: number, t: number): boolean {
  if (!ok('relic_crystal')) return false
  const s = config.delivery.states
  const i = dmg >= s.critical ? 4 : dmg >= s.cracked ? 3 : dmg >= s.chipped ? 2 : (t % 1.4 < 0.15 ? 1 : 0)
  return gSprite(g, 'relic_crystal', 'crystal' + i, x, y + 10)
}

/** Relik utuh dengan cawan (layar judul, almanac, layar gagal). frame 0-5; -1 = pristine berkilau. */
export function gRelicState(g: CanvasRenderingContext2D, cx: number, cy: number, frame: number, t: number, scale = 1): boolean {
  const i = frame < 0 ? (t % 1.6 < 0.2 ? 1 : 0) : frame
  const f = frameOf('relic_states', 'relic' + i)
  if (!f) return false
  return gSprite(g, 'relic_states', 'relic' + i, cx, cy + (f.rect[3]! * scale) / 2, false, scale)
}

// ---------------------------------------------------------------- altar
/** forest_sheet relic.portal (70x72), cahaya keadaan lewat glow: diam ungu, scan biru, terima hijau, tolak merah. */
const PORTAL = [405, 147, 70, 72] as const
export function gAltar(g: CanvasRenderingContext2D, r: ReceiverState, t: number): boolean {
  if (!ok('forest')) return false
  let i = 0
  if (r.scanT > 0) i = 1
  else if (r.result && r.resultT > 0) i = r.result === 'accepted' ? 2 : 3
  const z = r.zone
  const x0 = Math.min(z.x + z.w / 2 - 35, z.x + z.w - 70)
  const y0 = z.y + z.h - 72
  const col = ['#b48cf0', '#8fd3ff', '#9be15d', '#ff6b5b'][i]!
  draw.glow(g, x0 + 35, y0 + 40, 54, col, i === 0 ? 0.3 + 0.08 * Math.sin(t * 2) : 0.55)
  blit(g, IMG.forest!, PORTAL[0], PORTAL[1], PORTAL[2], PORTAL[3], x0, y0, 70, 72)
  if (i > 0) draw.glow(g, x0 + 35, y0 + 40, 26, col, 0.35 + 0.15 * Math.sin(t * 8))
  return true
}

// ---------------------------------------------------------------- tile objek level
/** Objek level dari level_objects (rata bawah-tengah tile). Soket tetap ancient idol di art.ts. */
export function gTile(g: CanvasRenderingContext2D, map: TileMap, ch: string, x: number, y: number, s: number, t: number): boolean {
  if (!ok('level_objects')) return false
  const T = config.delivery.tiles
  const c = R(x / s)
  const cx = x + s / 2
  const by = y + s
  if (ch === '=') return gSprite(g, 'level_objects', 'o_altarstone', cx, by)
  if (ch === '~') return gSprite(g, 'level_objects', 'o_moss', cx, by)
  if (ch === '^') return gSprite(g, 'level_objects', 'o_redcrystal', cx, by)
  if (ch === T.bridge || ch === T.bridgeOpen) {
    // Jembatan bersambung: potong per kolom 30 px; tertutup = versi hantu yang berkedip.
    const name = ch === T.bridge ? 'o_bridge_ghost' : 'o_bridge'
    const f = frameOf('level_objects', name)!
    const off = c % 2 === 0 ? 0 : Math.max(0, f.rect[2]! - s)
    if (ch === T.bridge) g.globalAlpha = 0.45 + 0.2 * Math.sin(t * 3 + c)
    blit(g, IMG.level_objects!, f.rect[0]! + off, f.rect[1]!, s, f.rect[3]!, x, y - 2, s, f.rect[3]!)
    g.globalAlpha = 1
    return true
  }
  if (ch === T.seal || ch === T.sealOpen) {
    // Segel per tile: prasasti rune (tertutup) / pintu batu terbelah samar (terbuka).
    const f = frameOf('level_objects', ch === T.seal ? 'o_seal_closed' : 'o_seal_open')!
    const h = Math.min(s, f.rect[3]!)
    if (ch === T.sealOpen) g.globalAlpha = 0.3
    blit(g, IMG.level_objects!, f.rect[0]!, f.rect[1]! + f.rect[3]! - h, f.rect[2]!, h, cx - f.rect[2]! / 2, y + s - h, f.rect[2]!, h)
    g.globalAlpha = 1
    return true
  }
  return false
}

// ---------------------------------------------------------------- latar parallax
/** 3 lapis parallax (2x). Tanpa kamera, lapis diam; lapis dekat digelapkan supaya tidak bersaing dengan tile. */
export function gBackground(g: CanvasRenderingContext2D): boolean {
  if (!ok('parallax_far') || !ok('parallax_mid') || !ok('parallax_near')) return false
  const { w, h } = config.view
  g.imageSmoothingEnabled = false
  g.fillStyle = '#16233a'
  g.fillRect(0, 0, w, h)
  const far = IMG.parallax_far!
  const mid = IMG.parallax_mid!
  const near = IMG.parallax_near!
  g.drawImage(far, 0, 0, far.width, far.height, 0, 150, far.width * 2, far.height * 2)
  g.fillStyle = '#0c111a'
  g.fillRect(0, 290 + mid.height * 2 - 4, w, h)
  g.drawImage(mid, 0, 0, mid.width, mid.height, 0, 290, mid.width * 2, mid.height * 2)
  g.globalAlpha = 0.75
  g.drawImage(near, 0, 0, near.width, near.height, 0, h - near.height * 2, near.width * 2, near.height * 2)
  g.globalAlpha = 1
  return true
}

// ---------------------------------------------------------------- dekor tambahan (forest_sheet, 1x)
/** Potongan forest_sheet world/relic untuk dekor: jamur cyan, tiang rune, akar, dolmen. */
export const FOREST_DECOR = [
  [329, 92, 72, 50], [257, 75, 45, 66], [83, 73, 74, 66], [84, 155, 71, 60],
] as const
export function gForestDecor(g: CanvasRenderingContext2D, k: number, x: number, y: number, flip: boolean): boolean {
  if (!ok('forest')) return false
  const r = FOREST_DECOR[k % FOREST_DECOR.length]!
  blit(g, IMG.forest!, r[0], r[1], r[2], r[3], x - r[2] / 2, y - r[3], r[2], r[3], flip)
  return true
}

/** Lumut gantung (level_objects o_hangmoss) di bawah tile langit-langit; (x, y) = tepi bawah tile. */
export function gHangMoss(g: CanvasRenderingContext2D, x: number, y: number): boolean {
  const f = frameOf('level_objects', 'o_hangmoss')
  if (!f || !ok('level_objects')) return false
  blit(g, IMG.level_objects!, f.rect[0]!, f.rect[1]!, f.rect[2]!, f.rect[3]!, x - f.rect[2]! / 2, y - 4, f.rect[2]!, f.rect[3]!)
  return true
}

// ---------------------------------------------------------------- HUD + almanac
/** Ikon HUD dari icons.png (26x23), pusat di (x, y). name: shard | relic_life | double_jump | dash | wall_cling | warning. */
export function gIcon(g: CanvasRenderingContext2D, name: string, x: number, y: number): boolean {
  const f = frameOf('icons', 'i_' + name)
  if (!f) return false
  return gSprite(g, 'icons', 'i_' + name, x, y + f.rect[3]! / 2)
}

/** Ikon halaman almanac. False = biarkan almanac.ts menggambar versi prosedural. */
export function gAlmanacIcon(g: CanvasRenderingContext2D, icon: string, x: number, y: number, t: number): boolean {
  const bob = Math.sin(t * 2) * 3
  // Relik: relic.png (relicArt.ts), relic_states hanya cadangan.
  if (icon === 'relic') return drawRelicPng(g, x, y + bob, -1, t, 3) || gRelicState(g, x, y + bob, -1, t)
  if (icon === 'shard') {
    draw.glow(g, x, y + bob, 44, config.delivery.colors.shard, 0.35)
    return gSprite(g, 'level_objects', 'o_socket_filled', x, y + 30 + bob, false, 2)
  }
  if (icon === 'crack') return drawRelicPng(g, x, y, 3, t, 3) || gRelicState(g, x, y, 3, t)
  if (icon === 'meter') return drawRelicPng(g, x, y + bob, 4, t, 3) || gRelicState(g, x, y + bob, 4, t)
  if (icon === 'keys') return gSprite(g, 'courier_full', 'c_' + COURIER[cycle([4, 5, 6], 0.12, t)], x, y + 46, false, 2)
  return false
}
