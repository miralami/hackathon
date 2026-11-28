import { TAU, rand } from '../core/math'

export interface ParticleOptions {
  x: number
  y: number
  count?: number
  color?: string
  /** Kecepatan maksimum; tiap partikel dapat 0.35x..1x. */
  speed?: number
  /** Arah tengah kerucut (radian). */
  angle?: number
  /** Lebar kerucut (radian), default 2*PI. */
  spread?: number
  life?: number
  size?: number
  /** Redaman eksponensial per detik. */
  drag?: number
  gravity?: number
  shape?: 'dot' | 'spark'
}

type Kind = 'dot' | 'spark' | 'ring'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
  drag: number
  gravity: number
  kind: Kind
  grow: number
}

const makeParticle = (): Particle => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  life: 0,
  maxLife: 1,
  size: 1,
  color: '#ffffff',
  drag: 0,
  gravity: 0,
  kind: 'dot',
  grow: 0,
})

/** Pool partikel: tidak ada alokasi di hot loop. */
export class ParticleSystem {
  private active: Particle[] = []
  private free: Particle[] = []

  constructor(capacity = 1200) {
    for (let i = 0; i < capacity; i++) this.free.push(makeParticle())
  }

  get live(): number {
    return this.active.length
  }

  burst(opts: ParticleOptions): void {
    const count = Math.max(1, Math.floor(opts.count ?? 8))
    const speed = opts.speed ?? 180
    const spread = opts.spread ?? TAU
    const base = opts.angle ?? 0
    const life = opts.life ?? 0.5
    const size = opts.size ?? 3
    const color = opts.color ?? '#ffffff'
    const kind: Kind = opts.shape === 'spark' ? 'spark' : 'dot'

    for (let i = 0; i < count; i++) {
      const p = this.free.pop()
      if (!p) return
      const a = base + (Math.random() - 0.5) * spread
      const sp = speed * rand(0.35, 1)
      p.x = opts.x
      p.y = opts.y
      p.vx = Math.cos(a) * sp
      p.vy = Math.sin(a) * sp
      p.maxLife = p.life = life * rand(0.7, 1.15)
      p.size = size * rand(0.7, 1.2)
      p.color = color
      p.drag = opts.drag ?? 4
      p.gravity = opts.gravity ?? 0
      p.kind = kind
      p.grow = 0
      this.active.push(p)
    }
  }

  /** Satu partikel kecil, untuk jejak peluru / thruster. */
  trail(x: number, y: number, color: string, size = 2): void {
    const p = this.free.pop()
    if (!p) return
    p.x = x
    p.y = y
    p.vx = rand(-30, 30)
    p.vy = rand(-30, 30)
    p.maxLife = p.life = rand(0.18, 0.34)
    p.size = size
    p.color = color
    p.drag = 3
    p.gravity = 0
    p.kind = 'dot'
    p.grow = 0
    this.active.push(p)
  }

  /** Gelombang lingkaran mengembang, untuk shockwave / twist. */
  ring(x: number, y: number, color: string, radius = 8): void {
    const p = this.free.pop()
    if (!p) return
    p.x = x
    p.y = y
    p.vx = 0
    p.vy = 0
    p.maxLife = p.life = 0.42
    p.size = radius
    p.color = color
    p.drag = 0
    p.gravity = 0
    p.kind = 'ring'
    p.grow = 110
    this.active.push(p)
  }

  update(dt: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i]!
      p.life -= dt
      if (p.life <= 0) {
        this.recycle(i)
        continue
      }
      if (p.kind === 'ring') continue
      const damp = Math.exp(-p.drag * dt)
      p.vx *= damp
      p.vy *= damp
      p.vy += p.gravity * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.active.length === 0) return
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const p of this.active) {
      const t = Math.max(0, Math.min(1, p.life / p.maxLife))
      ctx.globalAlpha = t
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size + (1 - t) * p.grow, 0, TAU)
        ctx.stroke()
      } else if (p.kind === 'spark') {
        ctx.strokeStyle = p.color
        ctx.lineWidth = Math.max(1, p.size * 0.6)
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03)
        ctx.stroke()
      } else {
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (0.4 + t * 0.6), 0, TAU)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  clear(): void {
    for (const p of this.active) this.free.push(p)
    this.active.length = 0
  }

  private recycle(index: number): void {
    const last = this.active.pop()!
    if (index < this.active.length) this.active[index] = last
    this.free.push(last)
  }
}

export const particles = new ParticleSystem()
