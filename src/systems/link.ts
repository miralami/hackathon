/**
 * Dua entitas terikat: jarak tetap (constraint posisional) atau pegas.
 * Semua fungsi memutasi body yang diberikan; tidak menyimpan state global.
 */

export interface LinkBody {
  x: number
  y: number
  vx: number
  vy: number
}

export function linkLength(a: LinkBody, b: LinkBody): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

export function linkCenter(a: LinkBody, b: LinkBody): { x: number; y: number } {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

/** Tarik/ dorong kedua body agar jaraknya = rest. strength 0..1 per panggilan. */
export function solveLink(a: LinkBody, b: LinkBody, rest: number, strength = 0.5): void {
  let dx = b.x - a.x
  let dy = b.y - a.y
  let d = Math.hypot(dx, dy)
  if (d < 0.0001) {
    dx = 1
    dy = 0
    d = 1
  }
  const diff = (d - rest) / d
  const k = Math.max(0, Math.min(1, strength)) * 0.5 * diff
  a.x += dx * k
  a.y += dy * k
  b.x -= dx * k
  b.y -= dy * k
}

/**
 * Pegas Hooke dengan redaman. Hanya mengubah velocity; panggil sebelum
 * integrate() supaya posisi ikut bergerak.
 */
export function applySpring(
  a: LinkBody,
  b: LinkBody,
  rest: number,
  stiffness = 12,
  damping = 2,
  dt = 1 / 60,
): void {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const d = Math.hypot(dx, dy) || 0.0001
  const nx = dx / d
  const ny = dy / d
  const stretch = d - rest
  const relV = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
  const force = stiffness * stretch + damping * relV
  a.vx += nx * force * dt
  a.vy += ny * force * dt
  b.vx -= nx * force * dt
  b.vy -= ny * force * dt
}

/** Garis penghubung untuk debug/visual. */
export function drawLink(
  ctx: CanvasRenderingContext2D,
  a: LinkBody,
  b: LinkBody,
  color: string,
  width = 2,
): void {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
  ctx.restore()
}
