import { events } from '../core/events'
import { input } from '../core/input'
import { clamp } from '../core/math'
import type { Palette } from '../config'

/**
 * Flag aturan yang dibaca scene. Menyalakan satu flag tidak boleh merusak
 * scene lain: semua efeknya lokal dan bisa dimatikan kembali.
 */
export interface Modifiers {
  /** Arah gerak dibalik (tema "out of control"). */
  invertControls: boolean
  /** Nyawa jadi 1 (tema "only one"). */
  oneLife: boolean
  /** Batas waktu dalam detik; 0 = tanpa batas. */
  timeLimit: number
  /** Dua warna dunia bertukar (tema "duality"). */
  worldFlip: boolean
  /** Skala dunia visual, 1 = normal (tema "growth"). */
  scaleWorld: number
  /** Putar ulang rekaman sebagai ghost (tema "loop"). */
  ghost: boolean
  /** Dua entitas terikat jarak (tema "joined"). */
  link: boolean
}

export type ToggleKey = 'invertControls' | 'oneLife' | 'worldFlip' | 'ghost' | 'link'

export const MODIFIER_DEFAULTS: Readonly<Modifiers> = {
  invertControls: false,
  oneLife: false,
  timeLimit: 0,
  worldFlip: false,
  scaleWorld: 1,
  ghost: false,
  link: false,
}

export const modifiers: Modifiers = { ...MODIFIER_DEFAULTS }

export function resetModifiers(): void {
  Object.assign(modifiers, MODIFIER_DEFAULTS)
}

/** Balik satu flag boolean dan kabari lewat event bus. */
export function toggleModifier(key: ToggleKey): boolean {
  modifiers[key] = !modifiers[key]
  events.emit('modifier:toggle', { key, value: modifiers[key] })
  return modifiers[key]
}

/**
 * Lapisan remap input. Scene WAJIB memakai ini, bukan input.axisX() langsung,
 * supaya tema "kontrol terbalik" cukup menyalakan satu flag.
 */
export function moveX(): number {
  const v = input.axisX()
  return modifiers.invertControls ? -v : v
}

export function moveY(): number {
  const v = input.axisY()
  return modifiers.invertControls ? -v : v
}

export function worldScale(): number {
  return clamp(modifiers.scaleWorld, 0.25, 4)
}

/** Warna dunia setelah worldFlip diterapkan. */
export function worldColors(p: Palette): { bg: string; fg: string; grid: string } {
  return modifiers.worldFlip
    ? { bg: p.fg, fg: p.bg, grid: p.accent2 }
    : { bg: p.bg, fg: p.fg, grid: p.grid }
}
