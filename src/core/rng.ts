/** PRNG ber-seed (mulberry32). Dipakai untuk level / run yang bisa direproduksi. */

export interface Rng {
  /** 0 <= x < 1 */
  next(): number
  range(min: number, max: number): number
  int(min: number, max: number): number
  pick<T>(items: readonly T[]): T
  chance(p: number): boolean
  shuffle<T>(items: T[]): T[]
  /** Seed baru turunan dari rng ini (untuk sub-sistem). */
  fork(): Rng
}

export function makeRng(seed: number): Rng {
  let state = seed >>> 0

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const range = (min: number, max: number): number => min + next() * (max - min)

  return {
    next,
    range,
    int: (min, max) => Math.floor(range(min, max + 1)),
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)]!,
    chance: (p) => next() < p,
    shuffle: <T>(items: T[]): T[] => {
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1))
        const a = items[i]!
        items[i] = items[j]!
        items[j] = a
      }
      return items
    },
    fork: () => makeRng(Math.floor(next() * 0xffffffff)),
  }
}

/** Hash string -> uint32, untuk seed dari nama / tanggal. */
export function hashSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Seed harian: semua pemain mendapat variasi yang sama di hari yang sama. */
export function dailySeed(date = new Date()): number {
  return hashSeed(`${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`)
}

/** RNG global deterministik untuk dekorasi/level prosedural. */
export const rng = makeRng(1337)
