export type Ease = (t: number) => number

export interface TweenHandle {
  cancel(): void
  readonly done: boolean
}

interface Tween {
  target: Record<string, number>
  from: Record<string, number>
  to: Record<string, number>
  keys: string[]
  elapsed: number
  duration: number
  ease: Ease
  alive: boolean
  onDone?: () => void
}

const linear: Ease = (t) => t

class TweensImpl {
  private list: Tween[] = []

  /** Animasi properti numerik dari nilai sekarang ke nilai tujuan. */
  to(
    target: Record<string, number>,
    props: Record<string, number>,
    duration: number,
    ease: Ease = linear,
  ): TweenHandle {
    const keys = Object.keys(props)
    if (duration <= 0) {
      for (const k of keys) target[k] = props[k]!
      return { cancel: () => {}, done: true }
    }
    const from: Record<string, number> = {}
    for (const k of keys) from[k] = target[k] ?? 0
    const tw: Tween = {
      target,
      from,
      to: { ...props },
      keys,
      elapsed: 0,
      duration,
      ease,
      alive: true,
    }
    this.list.push(tw)
    return {
      cancel: () => {
        tw.alive = false
      },
      get done() {
        return !tw.alive
      },
    }
  }

  delay(seconds: number, onDone?: () => void): TweenHandle {
    const tw: Tween = {
      target: {},
      from: {},
      to: {},
      keys: [],
      elapsed: 0,
      duration: Math.max(0.0001, seconds),
      ease: linear,
      alive: true,
      onDone,
    }
    this.list.push(tw)
    return {
      cancel: () => {
        tw.alive = false
      },
      get done() {
        return !tw.alive
      },
    }
  }

  update(dt: number): void {
    if (this.list.length === 0) return
    for (let i = this.list.length - 1; i >= 0; i--) {
      const tw = this.list[i]!
      if (!tw.alive) {
        this.remove(i)
        continue
      }
      tw.elapsed += dt
      const k = Math.min(1, tw.elapsed / tw.duration)
      const e = tw.ease(k)
      for (const key of tw.keys) {
        const a = tw.from[key] ?? 0
        const b = tw.to[key] ?? 0
        tw.target[key] = a + (b - a) * e
      }
      if (k >= 1) {
        tw.alive = false
        tw.onDone?.()
        this.remove(i)
      }
    }
  }

  clear(): void {
    for (const tw of this.list) tw.alive = false
    this.list.length = 0
  }

  get count(): number {
    return this.list.length
  }

  private remove(index: number): void {
    const last = this.list.pop()!
    if (index < this.list.length) this.list[index] = last
  }
}

export const tweens = new TweensImpl()
