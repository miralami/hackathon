import { clamp } from '../core/math'

export interface Circle {
  x: number
  y: number
  r: number
}

/** x,y = sudut kiri atas. */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export function circleCircle(a: Circle, b: Circle): boolean {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const rr = a.r + b.r
  return dx * dx + dy * dy <= rr * rr
}

export function circleRect(c: Circle, r: Rect): boolean {
  const nx = clamp(c.x, r.x, r.x + r.w)
  const ny = clamp(c.y, r.y, r.y + r.h)
  const dx = c.x - nx
  const dy = c.y - ny
  return dx * dx + dy * dy <= c.r * c.r
}

export function rectRect(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export function pointRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h
}

export function pointCircle(px: number, py: number, c: Circle): boolean {
  const dx = px - c.x
  const dy = py - c.y
  return dx * dx + dy * dy <= c.r * c.r
}

/** Dorong kedua lingkaran saling menjauh sampai tidak overlap lagi. */
export function resolveCircle(a: Circle, b: Circle): void {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const d = Math.hypot(dx, dy)
  const overlap = a.r + b.r - d
  if (overlap <= 0) return
  const nx = d > 0.0001 ? dx / d : 1
  const ny = d > 0.0001 ? dy / d : 0
  a.x -= nx * overlap * 0.5
  a.y -= ny * overlap * 0.5
  b.x += nx * overlap * 0.5
  b.y += ny * overlap * 0.5
}

/** Broadphase grid sederhana. Id dipilih pemanggil (mis. index array). */
export class SpatialHash {
  private readonly cell: number
  private buckets = new Map<string, number[]>()

  constructor(cellSize = 64) {
    this.cell = Math.max(8, cellSize)
  }

  clear(): void {
    this.buckets.clear()
  }

  insert(id: number, x: number, y: number): void {
    const key = this.key(x, y)
    const bucket = this.buckets.get(key)
    if (bucket) bucket.push(id)
    else this.buckets.set(key, [id])
  }

  query(x: number, y: number, out: number[] = []): number[] {
    out.length = 0
    const bucket = this.buckets.get(this.key(x, y))
    if (bucket) for (const id of bucket) out.push(id)
    return out
  }

  private key(x: number, y: number): string {
    return `${Math.floor(x / this.cell)},${Math.floor(y / this.cell)}`
  }
}
