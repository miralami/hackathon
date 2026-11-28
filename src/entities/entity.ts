export interface Body {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  alive: boolean
}

export function makeBody(x: number, y: number, r: number): Body {
  return { x, y, vx: 0, vy: 0, r, alive: true }
}

/** Semi-implicit Euler + redaman eksponensial opsional. */
export function integrate(b: Body, dt: number, drag = 0): void {
  if (drag > 0) {
    const damp = Math.exp(-drag * dt)
    b.vx *= damp
    b.vy *= damp
  }
  b.x += b.vx * dt
  b.y += b.vy * dt
}

/** Buang entitas mati tanpa alokasi array baru. */
export function sweepDead<T extends { alive: boolean }>(list: T[]): void {
  let write = 0
  for (let i = 0; i < list.length; i++) {
    const item = list[i]!
    if (!item.alive) continue
    if (write !== i) list[write] = item
    write++
  }
  list.length = write
}

export function drawCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  glow?: string,
  glowBlur = 12,
): void {
  ctx.save()
  if (glow) {
    ctx.shadowColor = glow
    ctx.shadowBlur = glowBlur
  }
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
