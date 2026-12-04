import { TAU, angleTo, rand } from '../../core/math'

/**
 * Si Bankir Maut: satu bos dengan serangan yang DIKOREOGRAFI per fase
 * (urutan tetap, bukan acak). Setiap putaran naik sedikit lebih cepat.
 */
export type BulletKind = 'coin' | 'note'
export interface Bullet { x: number; y: number; vx: number; vy: number; kind: BulletKind; grazed: boolean; alive: boolean }
export interface Stamp { x: number; y: number; t: number }

export const ARENA = { x: 30, y: 60, w: 680, h: 440 }
export const DESK = { x: 735, y: 150, w: 190, h: 170 }

interface Phase { name: string; quote: string; dur: number; tick(b: Banker, t: number, dt: number): void }

export class Banker {
  x = 830
  y = 175
  bullets: Bullet[] = []
  stamps: Stamp[] = []
  phase = 0
  phaseT = 0
  loop = 0
  cd = 0
  rot = 0
  target = { x: 0, y: 0 }

  get speed(): number {
    return 1 + this.loop * 0.15
  }

  get current(): Phase {
    return PHASES[this.phase]!
  }

  update(dt: number, px: number, py: number): void {
    this.target.x = px
    this.target.y = py
    this.phaseT += dt
    if (this.phaseT >= this.current.dur) {
      this.phaseT = 0
      this.cd = 0.6
      this.phase = (this.phase + 1) % PHASES.length
      if (this.phase === 0) this.loop++
    }
    this.cd -= dt
    this.current.tick(this, this.phaseT, dt)
    for (let i = this.stamps.length - 1; i >= 0; i--) {
      const s = this.stamps[i]!
      s.t -= dt
      if (s.t > 0) continue
      for (let k = 0; k < 12; k++) this.shoot(s.x, s.y, (k / 12) * TAU + s.x, 110, 'coin')
      this.stamps.splice(i, 1)
    }
  }

  shoot(x: number, y: number, a: number, speed: number, kind: BulletKind): void {
    const s = speed * this.speed
    this.bullets.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, kind, grazed: false, alive: true })
  }

  /** Mengembalikan true bila jeda sudah habis, lalu mengisi ulang jeda. */
  every(sec: number): boolean {
    if (this.cd > 0) return false
    this.cd += sec / this.speed
    return true
  }
}

const HAND = { x: 790, y: 215 }

const PHASES: Phase[] = [
  {
    name: 'Setoran Awal', quote: 'Silakan duduk. Kita mulai pelan-pelan.', dur: 7,
    tick(b, t) {
      if (!b.every(0.42)) return
      const a = angleTo(HAND.x, HAND.y, b.target.x, b.target.y)
      const sway = Math.sin(t * 3) * 0.25
      for (const o of [-0.12, 0, 0.12]) b.shoot(HAND.x, HAND.y, a + sway + o, 170, 'coin')
    },
  },
  {
    name: 'Bunga Majemuk', quote: 'Bunga berbunga. Indah, bukan?', dur: 8,
    tick(b, t, dt) {
      b.rot += dt * (2 + t * 0.45)
      if (!b.every(0.085)) return
      for (let k = 0; k < 2; k++) b.shoot(HAND.x, HAND.y, b.rot + k * Math.PI, 150, 'coin')
    },
  },
  {
    name: 'Audit Berkas', quote: 'Semua berkasmu akan kuperiksa.', dur: 8,
    tick(b, t) {
      if (!b.every(1.05)) return
      const gap = 260 + Math.sin(t * 1.3) * 150
      for (let y = 70; y < 495; y += 26) {
        if (Math.abs(y - gap) < 48) continue
        b.shoot(DESK.x - 10, y, Math.PI, 165, 'note')
      }
    },
  },
  {
    name: 'Stempel Penagihan', quote: 'Tanda tangan di sini. Dan di sini.', dur: 7,
    tick(b) {
      if (!b.every(0.85)) return
      b.stamps.push({ x: b.target.x + rand(-50, 50), y: b.target.y + rand(-50, 50), t: 0.8 })
    },
  },
]
