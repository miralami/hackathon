import { config } from '../../config'
import { events } from '../../core/events'
import { levelCount } from './level'
import { loadProgress } from './progress'

/**
 * Pemilik: Lead (#1). Satu run = satu DeliveryScene (dari level mulai sampai ending).
 * Mencatat damage terbuang per level saat level selesai; total menentukan ending (RENCANA.md Pivot 2).
 * Ulang level menimpa catatan level itu, jadi hanya hasil clear terakhir yang dihitung.
 */
export interface RunTally {
  /** Terbuang per level; null = belum selesai di run ini (dan tidak ada skor tersimpan). */
  wasted: Array<number | null>
  /** True bila angka level itu diambil dari skor terbaik tersimpan (run dimulai setelah level itu). */
  fromBest: boolean[]
}

export type Ending = (typeof config.delivery.texts.endings)[number]

/** Run baru. Level sebelum `startIndex` (mulai dari Level Selection) memakai skor terbaik tersimpan. */
export function createRun(startIndex: number): RunTally {
  const best = loadProgress().best
  const n = levelCount()
  const wasted = Array.from({ length: n }, (_, i) => (i < startIndex ? best[i] ?? 0 : null))
  const fromBest = Array.from({ length: n }, (_, i) => i < startIndex)
  return { wasted, fromBest }
}

export function bindRun(run: RunTally): () => void {
  return events.on('level:clear', ({ index, wasted }) => {
    run.wasted[index] = wasted
    run.fromBest[index] = false
  })
}

export function runTotal(run: RunTally): number {
  return run.wasted.reduce<number>((sum, w) => sum + (w ?? 0), 0)
}

export function endingOf(total: number): Ending {
  const list = config.delivery.texts.endings
  return list.find((e) => total <= e.maxWasted) ?? list[list.length - 1]!
}
