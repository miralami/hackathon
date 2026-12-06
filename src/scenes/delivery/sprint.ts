import { config } from '../../config'
import { DEFAULT_TUNING } from '../../systems/platformer'
import type { PlatformBody, PlatformTuning } from '../../systems/platformer'
import { hurt } from './artifact'
import type { Impact, Relic } from './artifact'

/**
 * Pemilik: Lead (#1). Shift = sprint ceroboh (desain "integritas = mata uang"): kurir lebih cepat,
 * tapi selama berlari kencang di tanah relik terguncang dan retak (terbuang).
 * Jalan biasa = hati-hati, tidak pernah merusak.
 * Kecepatan sprint hanya di tanah (index.ts): di udara kembali ke kecepatan biasa, supaya lompatan
 * sprint tidak melewati celah jembatan tanpa kepingan.
 */
const SPRINT_TUNING: PlatformTuning = { ...DEFAULT_TUNING, maxSpeed: DEFAULT_TUNING.maxSpeed * config.delivery.sprint.speedMul }

export function sprintTuning(on: boolean): PlatformTuning {
  return on ? SPRINT_TUNING : DEFAULT_TUNING
}

/**
 * Tiap `sprint.interval` detik sprint di tanah lebih cepat dari jalan biasa: +`sprint.add` damage terbuang.
 * Timer reset saat berhenti sprint, jadi ketukan singkat Shift tidak merusak. Tidak memakai cooldown
 * benturan, jadi mendarat keras sesudahnya tetap dihitung.
 */
export function stepJostle(r: Relic, b: PlatformBody, on: boolean, dt: number, counts: boolean): Impact | null {
  const S = config.delivery.sprint
  if (!on || !b.onGround || Math.abs(b.vx) <= DEFAULT_TUNING.maxSpeed) {
    r.jostleT = 0
    return null
  }
  r.jostleT += dt
  if (r.jostleT < S.interval) return null
  r.jostleT -= S.interval
  return hurt(r, { kind: 'jostle', speed: Math.abs(b.vx), add: S.add, x: b.x + b.w / 2, y: b.y + b.h }, counts, false)
}
