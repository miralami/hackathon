import { config } from '../config'

/** Font sistem bergaya fantasi (serif klasik); tanpa file font eksternal. */
export const FONT_STACK = "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, 'Times New Roman', serif"

const fontOf = (size: number, weight: 'normal' | 'bold'): string =>
  `${weight === 'bold' ? '700' : '400'} ${size}px ${FONT_STACK}`

function roundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2))
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r)
    return
  }
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export interface TextOpts {
  size?: number
  color?: string
  align?: 'left' | 'center' | 'right'
  baseline?: 'top' | 'middle' | 'bottom' | 'alphabetic'
  weight?: 'normal' | 'bold'
  alpha?: number
  shadow?: string | false
  /** Garis tepi gelap supaya terbaca di atas pixel-art (default: tinta ungu gelap; false = tanpa). */
  outline?: string | false
}

export function text(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  opts: TextOpts = {},
): void {
  const size = opts.size ?? 16
  ctx.save()
  ctx.font = fontOf(size, opts.weight ?? 'normal')
  ctx.fillStyle = opts.color ?? config.palette.fg
  ctx.textAlign = opts.align ?? 'left'
  ctx.textBaseline = opts.baseline ?? 'middle'
  ctx.globalAlpha = Math.max(0, Math.min(1, opts.alpha ?? 1))
  if (opts.outline !== false) {
    ctx.lineJoin = 'round'
    ctx.lineWidth = Math.max(2.5, size * 0.16)
    ctx.strokeStyle = opts.outline ?? '#1b1028'
    ctx.strokeText(str, x, y)
  }
  if (opts.shadow) {
    ctx.shadowColor = opts.shadow
    ctx.shadowBlur = 8
  }
  ctx.fillText(str, x, y)
  ctx.restore()
}

export interface PanelOpts {
  fill?: string
  border?: string
  radius?: number
  alpha?: number
}

export function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: PanelOpts = {},
): void {
  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, opts.alpha ?? 1))
  roundedPath(ctx, x, y, w, h, opts.radius ?? 12)
  ctx.fillStyle = opts.fill ?? 'rgba(10,14,26,0.72)'
  ctx.fill()
  if (opts.border) {
    ctx.lineWidth = 1
    ctx.strokeStyle = opts.border
    ctx.stroke()
  }
  ctx.restore()
}

export interface BarOpts {
  bg?: string
  fill?: string
  border?: string
  radius?: number
}

/** value 0..1 (otomatis di-clamp). */
export function bar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  value: number,
  opts: BarOpts = {},
): void {
  const v = Math.max(0, Math.min(1, value))
  const radius = opts.radius ?? h / 2
  ctx.save()
  roundedPath(ctx, x, y, w, h, radius)
  ctx.fillStyle = opts.bg ?? 'rgba(255,255,255,0.10)'
  ctx.fill()

  if (v > 0) {
    const fw = Math.max(h, w * v)
    roundedPath(ctx, x, y, fw, h, radius)
    ctx.fillStyle = opts.fill ?? config.palette.accent
    ctx.fill()
  }

  if (opts.border) {
    roundedPath(ctx, x, y, w, h, radius)
    ctx.lineWidth = 1
    ctx.strokeStyle = opts.border
    ctx.stroke()
  }
  ctx.restore()
}

export interface ButtonOpts {
  fill?: string
  hoverFill?: string
  border?: string
  textColor?: string
  radius?: number
  size?: number
}

export function button(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  hovered: boolean,
  opts: ButtonOpts = {},
): void {
  const radius = opts.radius ?? 12
  ctx.save()
  roundedPath(ctx, x, y, w, h, radius)
  ctx.fillStyle = hovered
    ? (opts.hoverFill ?? 'rgba(62,240,200,0.18)')
    : (opts.fill ?? 'rgba(10,14,26,0.78)')
  ctx.fill()
  ctx.lineWidth = hovered ? 2 : 1
  ctx.strokeStyle = hovered ? (opts.border ?? config.palette.accent) : 'rgba(255,255,255,0.16)'
  ctx.stroke()
  ctx.restore()

  text(ctx, label, x + w / 2, y + h / 2 + 1, {
    size: opts.size ?? 18,
    weight: 'bold',
    align: 'center',
    baseline: 'middle',
    color: opts.textColor ?? config.palette.fg,
  })
}

export function measure(
  ctx: CanvasRenderingContext2D,
  str: string,
  size = 16,
  weight: 'normal' | 'bold' = 'normal',
): number {
  ctx.save()
  ctx.font = fontOf(size, weight)
  const width = ctx.measureText(str).width
  ctx.restore()
  return width
}

export interface DialogOpts {
  width?: number
  padding?: number
  alpha?: number
  nameColor?: string
  lineHeight?: number
}

/** Kotak dialog naratif. Mengembalikan tinggi kotak yang dipakai. */
export function dialog(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  speaker: string,
  lines: string[],
  opts: DialogOpts = {},
): number {
  const width = opts.width ?? 620
  const pad = opts.padding ?? 16
  const lineH = opts.lineHeight ?? 22
  const head = speaker ? 24 : 0
  const boxH = pad * 2 + head + lines.length * lineH

  panel(ctx, x, y, width, boxH, {
    alpha: opts.alpha ?? 0.9,
    border: 'rgba(255,255,255,0.12)',
  })
  if (speaker) {
    text(ctx, speaker, x + pad, y + pad + 6, {
      size: 12,
      weight: 'bold',
      color: opts.nameColor ?? config.palette.accent,
      baseline: 'middle',
    })
  }
  let cy = y + pad + head + lineH / 2
  for (const line of lines) {
    text(ctx, line, x + pad, cy, {
      size: 15,
      color: config.palette.fg,
      baseline: 'middle',
    })
    cy += lineH
  }
  return boxH
}

export const ui = { text, panel, bar, button, measure, dialog }
