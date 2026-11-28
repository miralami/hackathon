import { events } from '../core/events'

export type ResourceName = 'lives' | 'bullets' | 'energy' | 'time'

interface Slot {
  value: number
  max: number
  initial: number
  /** true = berkurang sendiri tiap detik (hanya untuk 'time'). */
  countdown: boolean
}

/**
 * Counter global (nyawa, peluru, energi, waktu). Saat nilai menyentuh 0,
 * event `resource:empty` dipancarkan supaya scene bisa bereaksi.
 */
export class Resources {
  private slots = new Map<string, Slot>()

  define(name: string, value: number, max = Math.max(value, 1), countdown = false): void {
    this.slots.set(name, { value, max, initial: value, countdown })
  }

  has(name: string): boolean {
    return this.slots.has(name)
  }

  get(name: string): number {
    return this.slots.get(name)?.value ?? 0
  }

  max(name: string): number {
    return this.slots.get(name)?.max ?? 0
  }

  /** 0..1, aman untuk resource yang tidak terdefinisi. */
  ratio(name: string): number {
    const slot = this.slots.get(name)
    if (!slot || slot.max <= 0) return 0
    return slot.value / slot.max
  }

  set(name: string, value: number): number {
    const slot = this.slots.get(name)
    if (!slot) return 0
    const next = Math.min(slot.max, Math.max(0, value))
    const wasPositive = slot.value > 0
    slot.value = next
    events.emit('resource:changed', { name, value: next, max: slot.max })
    if (wasPositive && next <= 0) events.emit('resource:empty', { name })
    return next
  }

  add(name: string, delta: number): number {
    return this.set(name, this.get(name) + delta)
  }

  /** Kurangi resource; false kalau tidak cukup (tidak ada perubahan). */
  spend(name: string, amount = 1): boolean {
    const slot = this.slots.get(name)
    if (!slot || slot.value < amount) return false
    this.set(name, slot.value - amount)
    return true
  }

  /** Panggil tiap frame; hanya slot countdown (waktu) yang berubah. */
  tick(dt: number): void {
    for (const [name, slot] of this.slots) {
      if (!slot.countdown || slot.value <= 0) continue
      const before = Math.ceil(slot.value)
      slot.value = Math.max(0, slot.value - dt)
      if (Math.ceil(slot.value) !== before) {
        events.emit('resource:changed', { name, value: slot.value, max: slot.max })
      }
      if (slot.value <= 0) events.emit('resource:empty', { name })
    }
  }

  reset(): void {
    for (const slot of this.slots.values()) slot.value = slot.initial
  }

  get names(): string[] {
    return [...this.slots.keys()]
  }
}

export const resources = new Resources()
