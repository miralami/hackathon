import { FONT_STACK } from './ui'
import * as uiArt from './uiArt'
import { drawScrollArt } from './uiOvergrown'

/**
 * Gaya UI fantasi Fragile Delivery (serasi dengan hutan High Forest): panel kayu gelap berbingkai
 * emas dengan ornamen sudut berdaun, gulungan perkamen untuk tujuan, tombol batu berlumut, sulur.
 * Panel/tombol/divider memakai aset pixel-art (uiArt.ts, forest_sheet.png) bila sudah termuat;
 * gambar prosedural di bawah tetap dipakai sebagai cadangan. Sulur, perkamen, dan teks tetap
 * prosedural. Sudut tajam dan garis 2px supaya serasi dengan pixel-art.
 */
export const UI = {
  ink: '#140c08',
  panel: '#2a1b12',
  panelHi: '#3e2a1b',
  grain: '#22160e',
  gold: '#f5c84a',
  goldHi: '#ffe9a0',
  goldDark: '#8a5a1e',
  parchment: '#f3e3b8',
  scrollInk: '#4a2c18',
  muted: '#cdb88f',
  leaf: '#5f9a35',
  leafDark: '#2f5a24',
  leafHi: '#9fd05a',
  stone: '#5d6b5a',
  stoneDark: '#3a4639',
  gem: '#8fd3ff',
  danger: '#ff6b5b',
  good: '#9be15d',
} as const

export const R = (v: number): number => Math.round(v)

/** Hash kecil deterministik untuk penempatan daun. */
export function h01(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/** Panel kayu gelap: tepi tinta, serat kayu, bingkai emas ganda, ornamen sudut emas + daun. */
export function frame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha = 0.92, gem: string = UI.gem): void {
  if (uiArt.frameArt(ctx, x, y, w, h, alpha, gem)) return
  x = R(x); y = R(y); w = R(w); h = R(h)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = UI.ink
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4)
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, UI.panelHi)
  g.addColorStop(1, UI.panel)
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = UI.grain
  for (let gy = y + 7; gy < y + h - 5; gy += 7) {
    const off = R(h01(gy, x) * w * 0.5)
    ctx.fillRect(x + 4, gy, w - 8, 1)
    ctx.fillRect(x + 4 + off, gy - 1, R(w * 0.25), 1)
  }
  ctx.globalAlpha = Math.min(1, alpha + 0.08)
  ctx.fillStyle = UI.goldDark
  ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y + h - 2, w, 2); ctx.fillRect(x, y, 2, h); ctx.fillRect(x + w - 2, y, 2, h)
  ctx.fillStyle = UI.gold
  ctx.fillRect(x + 4, y + 4, w - 8, 1); ctx.fillRect(x + 4, y + h - 5, w - 8, 1)
  ctx.fillRect(x + 4, y + 4, 1, h - 8); ctx.fillRect(x + w - 5, y + 4, 1, h - 8)
  corner(ctx, x, y, 1, 1, gem)
  corner(ctx, x + w, y, -1, 1, gem)
  corner(ctx, x, y + h, 1, -1, gem)
  corner(ctx, x + w, y + h, -1, -1, gem)
  ctx.restore()
}

/** Siku emas di sudut + daun kecil dan permata. sx/sy = arah ke dalam panel. */
function corner(ctx: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number, gem: string): void {
  leafAt(ctx, x - sx * 3, y + sy * 9, -sx, 0)
  leafAt(ctx, x + sx * 9, y - sy * 3, 0, -sy)
  ctx.fillStyle = UI.ink
  ctx.fillRect(Math.min(x - sx * 3, x + sx * 13), Math.min(y - sy * 3, y + sy * 3), 16, 6)
  ctx.fillRect(Math.min(x - sx * 3, x + sx * 3), Math.min(y - sy * 3, y + sy * 13), 6, 16)
  ctx.fillStyle = UI.gold
  ctx.fillRect(Math.min(x - sx * 2, x + sx * 12), Math.min(y - sy * 2, y + sy * 2), 14, 4)
  ctx.fillRect(Math.min(x - sx * 2, x + sx * 2), Math.min(y - sy * 2, y + sy * 12), 4, 14)
  ctx.fillStyle = UI.ink
  diamond(ctx, x + sx * 2, y + sy * 2, 5)
  ctx.fillStyle = gem
  diamond(ctx, x + sx * 2, y + sy * 2, 2.5)
}

/** Daun piksel 6x3 (dua warna) yang menjulur ke arah (dx, dy); k = skala (2 untuk bingkai layar). */
export function leafAt(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, k = 1): void {
  x = R(x); y = R(y)
  if (k !== 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(k, k)
    leafAt(ctx, 0, 0, dx, dy)
    ctx.restore()
    return
  }
  const horiz = dy === 0
  ctx.fillStyle = UI.ink
  if (horiz) ctx.fillRect(dx < 0 ? x - 7 : x, y - 2, 8, 5)
  else ctx.fillRect(x - 2, dy < 0 ? y - 7 : y, 5, 8)
  ctx.fillStyle = UI.leaf
  if (horiz) ctx.fillRect(dx < 0 ? x - 6 : x + 1, y - 1, 6, 3)
  else ctx.fillRect(x - 1, dy < 0 ? y - 6 : y + 1, 3, 6)
  ctx.fillStyle = UI.leafHi
  if (horiz) ctx.fillRect(dx < 0 ? x - 5 : x + 2, y - 1, 3, 1)
  else ctx.fillRect(x - 1, dy < 0 ? y - 5 : y + 2, 1, 3)
}

/** Sulur berdaun di sepanjang garis horizontal (x0..x1) pada y, bergoyang pelan. */
export function vine(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, seed = 0, t = 0, k = 1): void {
  ctx.save()
  ctx.fillStyle = UI.leafDark
  for (let x = x0; x < x1; x += 2) ctx.fillRect(R(x), R(y + Math.sin(x * 0.08 + seed) * 2 * k), 2 * k, 2 * k)
  for (let x = x0 + 6; x < x1 - 4; x += (9 + R(h01(x, seed) * 10)) * k) {
    const yy = y + Math.sin(x * 0.08 + seed) * 2 * k
    const up = h01(seed, x) > 0.5 ? -1 : 1
    leafAt(ctx, x + Math.sin(t * 1.5 + x) * 0.8, yy + up * 2 * k, 0, up, k)
  }
  ctx.restore()
}

/** Gulungan perkamen (Almanac): memakai aset perkamen bertekstur (uiOvergrown) dulu, fallback prosedural. */
export function scroll(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha = 0.96): void {
  if (drawScrollArt(ctx, x, y, w, h, alpha)) return
  x = R(x); y = R(y); w = R(w); h = R(h)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = UI.ink
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4)
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, '#f6e7c1')
  g.addColorStop(1, '#d9bf8a')
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = '#c4a46a'
  for (let i = 0; i < w; i += 11) ctx.fillRect(x + i, y + R(h01(i, y) * h), 3, 1)
  for (const ex of [x - 8, x + w - 4]) {
    ctx.fillStyle = UI.ink
    ctx.fillRect(ex - 2, y - 6, 16, h + 12)
    ctx.fillStyle = '#a77a45'
    ctx.fillRect(ex, y - 4, 12, h + 8)
    ctx.fillStyle = '#d9a866'
    ctx.fillRect(ex + 2, y - 4, 3, h + 8)
    ctx.fillStyle = '#6e4a26'
    ctx.fillRect(ex + 9, y - 4, 3, h + 8)
  }
  ctx.restore()
}

/** Tombol batu berlumut berbingkai emas; hover = lebih terang + panah emas bergoyang. */
export function button(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, hovered: boolean, size = 20, t = 0): void {
  if (uiArt.buttonArt(ctx, x, y, w, h, label, hovered, size, t)) return
  x = R(x); y = R(y)
  ctx.save()
  ctx.fillStyle = UI.ink
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6)
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, hovered ? '#7a8a74' : UI.stone)
  g.addColorStop(1, hovered ? '#4c5b4a' : UI.stoneDark)
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = 'rgba(20,12,8,0.35)'
  for (let i = 18; i < w - 10; i += 37) ctx.fillRect(x + i, y + 4 + R(h01(i, w) * (h - 14)), 7, 1)
  ctx.fillStyle = hovered ? UI.gold : UI.goldDark
  ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y + h - 2, w, 2); ctx.fillRect(x, y, 2, h); ctx.fillRect(x + w - 2, y, 2, h)
  ctx.restore()
  vine(ctx, x + 2, x + w * 0.3, y + 1, x * 0.1, t)
  vine(ctx, x + w * 0.7, x + w - 2, y + h - 1, x * 0.3 + 2, t)
  if (hovered) {
    const bob = Math.sin(t * 6) * 3
    ctx.fillStyle = UI.gold
    arrow(ctx, x - 18 - bob, y + h / 2, 1)
    arrow(ctx, x + w + 18 + bob, y + h / 2, -1)
  }
  goldText(ctx, label, x + w / 2, y + h / 2 + 1, size, hovered)
}

export function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y)
  ctx.closePath()
  ctx.fill()
}

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number): void {
  ctx.beginPath()
  ctx.moveTo(x + dir * 6, y); ctx.lineTo(x - dir * 6, y - 7); ctx.lineTo(x - dir * 6, y + 7)
  ctx.closePath()
  ctx.fill()
}

/** Teks bergradien (default emas) dengan garis tepi tinta dan bayangan jatuh. */
function fancyText(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, top: string, mid: string, bot: string, alpha: number, align: CanvasTextAlign): void {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.font = `700 ${size}px ${FONT_STACK}`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.fillStyle = UI.ink
  ctx.fillText(str, x + Math.max(1, size / 16), y + Math.max(2, size / 12))
  ctx.lineWidth = Math.max(3, size * 0.14)
  ctx.strokeStyle = UI.ink
  ctx.strokeText(str, x, y)
  const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2)
  g.addColorStop(0, top); g.addColorStop(0.5, mid); g.addColorStop(1, bot)
  ctx.fillStyle = g
  ctx.fillText(str, x, y)
  ctx.restore()
}

export function goldText(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, bright = false, alpha = 1, align: CanvasTextAlign = 'center'): void {
  fancyText(ctx, str, x, y, size, bright ? '#ffffff' : UI.goldHi, UI.gold, bright ? UI.gold : '#c98a2a', alpha, align)
}

/** Judul berwarna (mis. merah untuk gagal) dengan gaya sama seperti goldText. */
export function bannerText(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, color: string, alpha = 1): void {
  fancyText(ctx, str, x, y, size, '#ffffff', color, color, alpha, 'center')
}

/** Garis hias emas dengan permata di tengah dan daun di ujung. */
export function divider(ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, alpha = 1): void {
  if (uiArt.dividerArt(ctx, cx, y, w, alpha)) return
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = UI.ink
  ctx.fillRect(R(cx - w / 2 - 1), R(y - 2), R(w + 2), 4)
  ctx.fillStyle = UI.gold
  ctx.fillRect(R(cx - w / 2), R(y - 1), R(w), 2)
  leafAt(ctx, cx - w / 2 - 2, y, -1, 0)
  leafAt(ctx, cx + w / 2 + 2, y, 1, 0)
  ctx.fillStyle = UI.ink
  diamond(ctx, cx, y, 7)
  ctx.fillStyle = UI.gold
  diamond(ctx, cx, y, 5)
  ctx.fillStyle = UI.gem
  diamond(ctx, cx, y, 2.5)
  ctx.restore()
}

/** Lapisan gelap hangat untuk overlay layar. */
export function veil(ctx: CanvasRenderingContext2D, w: number, h: number, alpha: number): void {
  ctx.fillStyle = `rgba(14, 9, 6, ${alpha})`
  ctx.fillRect(0, 0, w, h)
}
