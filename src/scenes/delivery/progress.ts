import { config } from '../../config'
import { events } from '../../core/events'
import { readJSON, writeJSON } from '../../core/storage'
import { levelCount } from './level'

/**
 * Pemilik: Lead (#1). Progres tersimpan (localStorage lewat core/storage, aman bila diblokir):
 * jumlah level terbuka dan damage terbuang terbaik per level (untuk peringkat di Level Selection).
 */
export interface Progress {
  /** Level terbuka (1 = hanya L1). */
  unlocked: number
  /** Terbuang terbaik per level; null = belum pernah selesai. */
  best: Array<number | null>
}

const KEY = 'fragile-delivery:progress'

export function loadProgress(): Progress {
  const p = readJSON<Partial<Progress>>(KEY, {})
  const n = levelCount()
  const unlocked = Math.max(1, Math.min(n, Number(p.unlocked) || 1))
  const best = Array.from({ length: n }, (_, i) => (typeof p.best?.[i] === 'number' ? p.best[i]! : null))
  return { unlocked, best }
}

/** Catat level selesai: buka level berikutnya, simpan terbuang terkecil. */
export function recordClear(index: number, wasted: number): void {
  const p = loadProgress()
  p.unlocked = Math.min(levelCount(), Math.max(p.unlocked, index + 2))
  const prev = p.best[index]
  p.best[index] = prev == null ? wasted : Math.min(prev, wasted)
  writeJSON(KEY, p)
}

/** Peringkat dari terbuang (sama dengan layar clear). */
export function rankOf(wasted: number): { name: string; line: string } {
  const ranks = config.delivery.texts.ranks
  return ranks.find((r) => wasted <= r.maxWasted) ?? ranks[ranks.length - 1]!
}

export function bindProgress(): () => void {
  return events.on('level:clear', ({ index, wasted }) => recordClear(index, wasted))
}
