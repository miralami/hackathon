export interface Vec2 {
  x: number
  y: number
}

export const TAU = Math.PI * 2

export const vec2 = (x = 0, y = 0): Vec2 => ({ x, y })

export const clamp = (v: number, min: number, max: number): number =>
  v < min ? min : v > max ? max : v

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

/** Lerp yang tidak bergantung frame rate. */
export const damp = (a: number, b: number, lambda: number, dt: number): number =>
  lerp(a, b, 1 - Math.exp(-lambda * dt))

export const approach = (v: number, target: number, delta: number): number => {
  if (v < target) return Math.min(v + delta, target)
  if (v > target) return Math.max(v - delta, target)
  return target
}

export const len = (x: number, y: number): number => Math.hypot(x, y)

export const dist = (ax: number, ay: number, bx: number, by: number): number =>
  Math.hypot(bx - ax, by - ay)

export const dist2 = (ax: number, ay: number, bx: number, by: number): number => {
  const dx = bx - ax
  const dy = by - ay
  return dx * dx + dy * dy
}

/** Vektor ternormalisasi (aman untuk vektor nol). */
export const norm = (x: number, y: number): Vec2 => {
  const l = Math.hypot(x, y) || 1
  return { x: x / l, y: y / l }
}

export const angleTo = (ax: number, ay: number, bx: number, by: number): number =>
  Math.atan2(by - ay, bx - ax)

export const rand = (min: number, max: number): number => min + Math.random() * (max - min)

export const randInt = (min: number, max: number): number =>
  Math.floor(min + Math.random() * (max - min + 1))

export const randSign = (): number => (Math.random() < 0.5 ? -1 : 1)

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3)
export const easeInCubic = (t: number): number => t * t * t
export const easeInOutQuad = (t: number): number =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
export const easeOutBack = (t: number): number => {
  const c = 1.70158
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2)
}
export const easeOutElastic = (t: number): number => {
  if (t === 0 || t === 1) return t
  const c = (2 * Math.PI) / 3
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c) + 1
}
