import { TAU } from '../core/math'

/**
 * Gambar prosedural siap pakai. Semua fungsi murni (tidak menyimpan state
 * kecuali cache sprite glow), aman dipanggil ribuan kali per frame.
 * Glow memakai sprite gradien ter-cache, JAUH lebih murah dari shadowBlur.
 */

const glowCache = new Map<string, HTMLCanvasElement>()
const GLOW_RES = 64

/** '#rrggbb' -> 'rgba(r,g,b,a)'. Warna non-hex dikembalikan apa adanya. */
export function withAlpha(color: string, a: number): string {
  if (color[0] !== '#' || (color.length !== 7 && color.length !== 4)) return color
  const full =
    color.length === 4 ? `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}` : color
  const n = parseInt(full.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

function glowSprite(color: string): HTMLCanvasElement {
  let c = glowCache.get(color)
  if (c) return c
  c = document.createElement('canvas')
  c.width = c.height = GLOW_RES
  const g = c.getContext('2d')!
  const h = GLOW_RES / 2
  const grad = g.createRadialGradient(h, h, 0, h, h, h)
  grad.addColorStop(0, withAlpha(color, 0.9))
  grad.addColorStop(0.25, withAlpha(color, 0.35))
  grad.addColorStop(1, withAlpha(color, 0))
  g.fillStyle = grad
  g.fillRect(0, 0, GLOW_RES, GLOW_RES)
  glowCache.set(color, c)
  return c
}

/** Pendar lembut (additive). `r` = radius pendar, bukan radius objek. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1): void {
  if (alpha <= 0 || r <= 0) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = Math.min(1, alpha)
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2)
  ctx.restore()
}

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0, r), 0, TAU)
  ctx.fill()
}

export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, width = 2): void {
  ctx.strokeStyle = stroke
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0, r), 0, TAU)
  ctx.stroke()
}

function polyPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, sides: number, rot: number): void {
  ctx.beginPath()
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * TAU
    const px = x + Math.cos(a) * r
    const py = y + Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

/** Poligon beraturan. sides < 3 digambar sebagai lingkaran. */
export function poly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  sides: number,
  rot: number,
  fill?: string,
  stroke?: string,
  width = 2,
): void {
  if (sides < 3) {
    if (fill) circle(ctx, x, y, r, fill)
    if (stroke) ring(ctx, x, y, r, stroke, width)
    return
  }
  polyPath(ctx, x, y, r, sides, rot)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke()
  }
}

export function star(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  inner: number,
  points: number,
  rot: number,
  fill: string,
): void {
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = rot + (i / (points * 2)) * TAU
    if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
    else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}

/** Segitiga "kapal" menghadap `angle`. */
export function ship(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number, fill: string): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.beginPath()
  ctx.moveTo(r * 1.35, 0)
  ctx.lineTo(-r * 0.9, r * 0.85)
  ctx.lineTo(-r * 0.45, 0)
  ctx.lineTo(-r * 0.9, -r * 0.85)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

export function line(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: string,
  width = 2,
): void {
  ctx.strokeStyle = stroke
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

/** Bentuk bercahaya: glow + isi. Pola paling umum untuk entitas neon. */
export function neon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  sides: number,
  rot: number,
  color: string,
  core?: string,
): void {
  glow(ctx, x, y, r * 2.6, color, 0.55)
  poly(ctx, x, y, r, sides, rot, color)
  if (core) poly(ctx, x, y, r * 0.45, sides, rot, core)
}

export const draw = { withAlpha, glow, circle, ring, poly, star, ship, line, neon }
