import { TAU } from '../../core/math'

/**
 * Gaya "tinta di kertas" prosedural: garis sedikit goyah dan bergetar
 * 8x per detik (efek boiling line animasi tangan). Tanpa aset.
 */
export const INK = {
  paper: '#efe4cc',
  paperDark: '#e2d3b3',
  ink: '#2a2420',
  faded: '#8a7b66',
  stamp: '#b8322a',
  gold: '#c08a1e',
  soul: '#3f7f8f',
}

let frame = 0
/** Dipanggil sekali per render: menentukan "frame gambar tangan" yang aktif. */
export function inkFrame(time: number): void {
  frame = Math.floor(time * 8)
}

/** Noise deterministik kecil dari (seed, frame, i). */
function jit(seed: number, i: number): number {
  const s = Math.sin(seed * 12.9898 + i * 78.233 + frame * 37.719) * 43758.5453
  return (s - Math.floor(s)) * 2 - 1
}

function stroke(ctx: CanvasRenderingContext2D, color: string, width: number): void {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
}

/** Garis goyah dari a ke b. */
export function inkLine(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, seed: number, color = INK.ink, width = 2, wob = 1.5): void {
  const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 18))
  ctx.beginPath()
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = ax + (bx - ax) * t + jit(seed, i) * wob
    const y = ay + (by - ay) * t + jit(seed + 7, i) * wob
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  stroke(ctx, color, width)
}

/** Lingkaran goyah; ujungnya sengaja tidak menutup rapi seperti coretan pena. */
export function inkCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number, color = INK.ink, width = 2, fill?: string): void {
  const n = Math.max(8, Math.round(r * 0.9))
  const wob = Math.min(2.2, r * 0.12)
  ctx.beginPath()
  for (let i = 0; i <= n + 1; i++) {
    const a = (i / n) * TAU + seed
    const rr = r + jit(seed, i % n) * wob
    const px = x + Math.cos(a) * rr
    const py = y + Math.sin(a) * rr
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  stroke(ctx, color, width)
}

/** Persegi panjang goyah (meja, struk, pilar). */
export function inkRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, color = INK.ink, width = 2, fill?: string): void {
  if (fill) {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, w, h)
  }
  inkLine(ctx, x, y, x + w, y, seed, color, width)
  inkLine(ctx, x + w, y, x + w, y + h, seed + 1, color, width)
  inkLine(ctx, x + w, y + h, x, y + h, seed + 2, color, width)
  inkLine(ctx, x, y + h, x, y, seed + 3, color, width)
}

/** Arsiran diagonal: memberi kesan bayangan pensil. */
export function hatch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, gap = 9, color = INK.faded): void {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  for (let i = -h; i < w; i += gap) inkLine(ctx, x + i, y + h, x + i + h, y, seed + i, color, 1, 0.8)
  ctx.restore()
}

/** Teks bergaya tulisan tangan (font serif miring + sedikit getar). */
export function inkText(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, color = INK.ink, align: CanvasTextAlign = 'center', seed = 0): void {
  ctx.save()
  ctx.font = `italic 600 ${size}px Georgia, 'Times New Roman', serif`
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.translate(x + jit(seed, 1) * 0.6, y + jit(seed, 2) * 0.6)
  ctx.rotate(jit(seed, 3) * 0.012)
  ctx.fillText(str, 0, 0)
  ctx.restore()
}
