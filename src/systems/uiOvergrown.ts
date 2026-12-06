import sheetUrl from '../../art/export/ui_overgrown.png'
import atlas from '../../art/export/ui_overgrown.json'
import { draw } from './draw'
import { UI } from './fantasy'

/**
 * Pemuat & renderer aset UI bertekstur penuh (art/export/ui_overgrown.png + ui_overgrown.json).
 * Semua interior 9-slice DI-TILE (tidak pernah di-stretch) agar serat kayu & kertas perkamen
 * selalu tajam di segala ukuran, dan tanpa bug globalCompositeOperation 'source-atop'.
 */
export type OvergrownKey = keyof typeof atlas.frames
type R4 = readonly [number, number, number, number]

const IMG = new Image()
IMG.src = sheetUrl
export const overgrownReady = (): boolean => IMG.complete && IMG.naturalWidth > 0

const R = Math.round
const rectOf = (k: OvergrownKey): R4 => atlas.frames[k].rect as unknown as R4

function blit(
  ctx: CanvasRenderingContext2D, r: R4,
  dx: number, dy: number, dw: number, dh: number, fx = false, fy = false,
): void {
  if (dw <= 0 || dh <= 0) return
  ctx.imageSmoothingEnabled = false
  const [sx, sy, sw, sh] = r
  const x = R(dx), y = R(dy), w = R(dw), h = R(dh)
  if (!fx && !fy) {
    ctx.drawImage(IMG, sx, sy, sw, sh, x, y, w, h)
    return
  }
  ctx.save()
  ctx.translate(fx ? x + w : x, fy ? y + h : y)
  ctx.scale(fx ? -1 : 1, fy ? -1 : 1)
  ctx.drawImage(IMG, sx, sy, sw, sh, 0, 0, w, h)
  ctx.restore()
}

/** Ubin wilayah sumber secara tajam tanpa regangan pada area (dx, dy, dw, dh). */
function tileRect(
  ctx: CanvasRenderingContext2D, r: R4,
  dx: number, dy: number, dw: number, dh: number, scale = 1,
): void {
  if (dw <= 0 || dh <= 0) return
  const [sx, sy, sw, sh] = r
  const tw = Math.max(1, R(sw * scale))
  const th = Math.max(1, R(sh * scale))
  ctx.save()
  ctx.beginPath()
  ctx.rect(R(dx), R(dy), R(dw), R(dh))
  ctx.clip()
  ctx.imageSmoothingEnabled = false
  for (let y = R(dy); y < dy + dh; y += th) {
    for (let x = R(dx); x < dx + dw; x += tw) {
      ctx.drawImage(IMG, sx, sy, sw, sh, x, y, tw, th)
    }
  }
  ctx.restore()
}

/** 9-slice dengan isi tengah & tepi DI-TILE (tidak pernah melar jadi blob!). */
function tiledNineSlice(
  ctx: CanvasRenderingContext2D, r: R4, ins: readonly [number, number, number, number],
  x: number, y: number, w: number, h: number, scale = 1,
): void {
  const [sx, sy, sw, sh] = r
  const [l, t, rr, b] = ins
  const L = R(l * scale), T = R(t * scale), Rr = R(rr * scale), B = R(b * scale)
  const mw = sw - l - rr
  const mh = sh - t - b
  const iw = Math.max(0, w - L - Rr)
  const ih = Math.max(0, h - T - B)
  // Interior kayu / perkamen di-tile mulus
  tileRect(ctx, [sx + l, sy + t, mw, mh], x + L, y + T, iw, ih, scale)
  // Tepi atas/bawah/kiri/kanan di-tile
  tileRect(ctx, [sx + l, sy, mw, t], x + L, y, iw, T, scale)
  tileRect(ctx, [sx + l, sy + sh - b, mw, b], x + L, y + h - B, iw, B, scale)
  tileRect(ctx, [sx, sy + t, l, mh], x, y + T, L, ih, scale)
  tileRect(ctx, [sx + sw - rr, sy + t, rr, mh], x + w - Rr, y + T, Rr, ih, scale)
  // 4 sudut utuh 1:1
  blit(ctx, [sx, sy, l, t], x, y, L, T)
  blit(ctx, [sx + sw - rr, sy, rr, t], x + w - Rr, y, Rr, T)
  blit(ctx, [sx, sy + sh - b, l, b], x, y + h - B, L, B)
  blit(ctx, [sx + sw - rr, sy + sh - b, rr, b], x + w - Rr, y + h - B, Rr, B)
}

/** Panel kayu gelap & batu berlumut (bark_panel): tajam di segala ukuran, aksen bersih tanpa halo. */
export function drawBarkPanel(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
  alpha = 0.94, accent?: string,
): boolean {
  if (!overgrownReady() || w < 52 || h < 46) return false
  x = R(x); y = R(y); w = R(w); h = R(h)
  ctx.save()
  ctx.globalAlpha = alpha
  tiledNineSlice(ctx, rectOf('bark_panel'), [22, 22, 22, 22], x, y, w, h, 1)
  if (accent && accent !== UI.gem) {
    // Bingkai cahaya halus tepat di lis emas dalam (tidak pernah keluar dari panel!)
    ctx.strokeStyle = accent
    ctx.lineWidth = 2
    ctx.globalAlpha = Math.min(0.85, alpha)
    ctx.strokeRect(x + 15, y + 15, w - 30, h - 30)
  }
  ctx.restore()
  return true
}

/** Gulungan perkamen tua bertekstur dengan penggulung kayu berlumut (Almanac), bebas garis sambungan. */
export function drawScrollArt(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha = 0.98,
): boolean {
  if (!overgrownReady() || w < 80 || h < 54) return false
  x = R(x); y = R(y); w = R(w); h = R(h)
  const [sx, sy, sw, sh] = rectOf('scroll')
  // Ambil inset lebih dalam (38px kiri/kanan) agar penggulung kayu + sulur sudut utuh 1:1 dan kertas tengah mulus
  const l = 38, t = 22, rr = 38, b = 22
  const padX = 24, padY = 14
  const dx = x - padX, dy = y - padY, dw = w + padX * 2, dh = h + padY * 2
  const iw = Math.max(0, dw - l - rr)
  const ih = Math.max(0, dh - t - b)
  const mw = sw - l - rr
  const mh = sh - t - b
  ctx.save()
  ctx.globalAlpha = alpha
  // Kertas tengah diregangkan mulus (tanpa jahitan ubin vertikal); pinggiran atas/bawah & roller tetap tajam!
  blit(ctx, [sx + l, sy + t, mw, mh], dx + l, dy + t, iw, ih)
  blit(ctx, [sx + l, sy, mw, t], dx + l, dy, iw, t)
  blit(ctx, [sx + l, sy + sh - b, mw, b], dx + l, dy + dh - b, iw, b)
  tileRect(ctx, [sx, sy + t, l, mh], dx, dy + t, l, ih, 1)
  tileRect(ctx, [sx + sw - rr, sy + t, rr, mh], dx + dw - rr, dy + t, rr, ih, 1)
  blit(ctx, [sx, sy, l, t], dx, dy, l, t)
  blit(ctx, [sx + sw - rr, sy, rr, t], dx + dw - rr, dy, rr, t)
  blit(ctx, [sx, sy + sh - b, l, b], dx, dy + dh - b, l, b)
  blit(ctx, [sx + sw - rr, sy + sh - b, rr, b], dx + dw - rr, dy + dh - b, rr, b)
  ctx.restore()
  return true
}

/** Plakat kayu berlumut 3-slice (stage nameplate di kanan atas HUD). */
export function drawPlaqueArt(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha = 0.96,
): boolean {
  if (!overgrownReady() || w < 56 || h < 28) return false
  const [sx, sy, sw, sh] = rectOf('stage_plaque')
  const [l, rr] = atlas.frames.stage_plaque.slice3
  const k = h / sh
  const L = R(l * k), Rr = R(rr * k)
  ctx.save()
  ctx.globalAlpha = alpha
  blit(ctx, [sx, sy, l, sh], x, y, L, h)
  blit(ctx, [sx + sw - rr, sy, rr, sh], x + w - Rr, y, Rr, h)
  tileRect(ctx, [sx + l, sy, sw - l - rr, sh], x + L, y, Math.max(0, w - L - Rr), h, k)
  ctx.restore()
  return true
}

/** Gambar frame tunggal terpusat di (cx, cy). */
export function drawUiSprite(
  ctx: CanvasRenderingContext2D, key: OvergrownKey, cx: number, cy: number,
  scale = 1, flipX = false, flipY = false,
): boolean {
  if (!overgrownReady()) return false
  const r = rectOf(key)
  const w = r[2] * scale
  const h = r[3] * scale
  blit(ctx, r, cx - w / 2, cy - h / 2, w, h, flipX, flipY)
  return true
}

/** Gambar hud_bar (kiri-atas di x,y) dan kembalikan geometri tepat Vessel & track bar. */
export function drawHudBarArt(ctx: CanvasRenderingContext2D, x: number, y: number): boolean {
  if (!overgrownReady()) return false
  const r = rectOf('hud_bar')
  blit(ctx, r, x, y, r[2], r[3])
  return true
}

export const HUD_BAR_GEO = {
  w: atlas.frames.hud_bar.rect[2]!,
  h: atlas.frames.hud_bar.rect[3]!,
  vessel: atlas.frames.hud_bar.vessel as unknown as readonly [number, number, number],
  bar: atlas.frames.hud_bar.bar as unknown as readonly [number, number, number, number],
}

/** Tombol batu kotak / panah < > berlumut (pengganti stonePanel saat tombol sempit). */
export function drawSquareStone(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
  kind: 'left' | 'right' | 'key', hovered: boolean, t = 0,
): boolean {
  if (!overgrownReady()) return false
  const dy = hovered ? -2 : 0
  if (hovered) draw.glow(ctx, x + w / 2, y + h / 2 + dy, Math.max(w, h) * 0.9, UI.gold, 0.22 + 0.06 * Math.sin(t * 6))
  const key: OvergrownKey = kind === 'left' ? 'arrow_left' : kind === 'right' ? 'arrow_right' : 'keycap_stone'
  blit(ctx, rectOf(key), x, y + dy, w, h)
  return true
}

/** Strip pembatas akar emas berdaun (root_border_h, 24px ramping — tidak menabrak teks). */
export function drawRootDivider(
  ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, alpha = 1,
): boolean {
  if (!overgrownReady() || w < 36) return false
  const r = rectOf('root_border_h')
  const iw = r[2], ih = r[3]
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.beginPath()
  ctx.rect(R(cx - w / 2), R(y - ih / 2), R(w), ih)
  ctx.clip()
  for (let n = -3; n <= 3; n++) blit(ctx, r, cx - iw / 2 + n * iw, y - ih / 2, iw, ih)
  ctx.restore()
  return true
}

/** Strip akar berdaun sepanjang sisi layar (atas/bawah atau kiri/kanan diputar 90°). */
export function drawRootEdge(
  ctx: CanvasRenderingContext2D, x: number, y: number, len: number, vertical = false, flip = false,
): boolean {
  if (!overgrownReady()) return false
  const r = rectOf('root_border_h')
  const iw = r[2], ih = r[3]
  ctx.save()
  if (vertical) {
    ctx.translate(R(x), R(y))
    ctx.rotate(Math.PI / 2)
    ctx.beginPath()
    ctx.rect(0, -ih / 2, R(len), ih)
    ctx.clip()
    for (let px = 0; px < len + iw; px += iw) blit(ctx, r, px, -ih / 2, iw, ih, false, flip)
  } else {
    ctx.beginPath()
    ctx.rect(R(x), R(y), R(len), ih)
    ctx.clip()
    for (let px = R(x); px < x + len + iw; px += iw) blit(ctx, r, px, y, iw, ih, false, flip)
  }
  ctx.restore()
  return true
}

/** Tirai lumut gantung lebat (hanging_moss) di sepanjang tepi atas/kanopi. */
export function drawMossCanopy(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, scale = 1, alpha = 1, flipX = false,
): boolean {
  if (!overgrownReady()) return false
  const r = rectOf('hanging_moss')
  const iw = R(r[2] * scale), ih = R(r[3] * scale)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.beginPath()
  ctx.rect(R(x), R(y), R(w), ih)
  ctx.clip()
  for (let px = R(x); px < x + w + iw; px += iw) blit(ctx, r, px, y, iw, ih, flipX, false)
  ctx.restore()
  return true
}
