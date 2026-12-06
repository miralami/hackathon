import { config } from '../../config'
import type { GameEvents } from '../../core/events'
import type { PlatformBody, PlatformTuning } from '../../systems/platformer'
import type { MoveInput } from './lag'

/**
 * Pemilik: Lead (#1). PIVOT 2: retak memberi kemampuan (RENCANA bagian PIVOT 2, angka USULAN_PIVOT2.md).
 * Kontrak 3: tipe, ambang buka, dan titik sambung ke index.ts. Fisika double jump/dash diisi prompt 12.
 * Damage tidak pernah turun dalam satu level, jadi kemampuan hanya terbuka (tanpa softlock).
 */
export type AbilityId = GameEvents['ability:unlock']['id']

export interface AbilityState {
  /** Level ini memakai kemampuan (config.delivery.levels[i].abilities). */
  enabled: boolean
  /** Kemampuan yang sudah terbuka. */
  active: Set<AbilityId>
  /** Double jump tersisa di lompatan ini. */
  airJumps: number
  /** Sisa waktu dash (detik); > 0 = sedang dash. */
  dashT: number
  /** Dash sudah dipakai di lompatan ini. */
  dashUsed: boolean
}

/** Hasil satu langkah: input setelah dikonsumsi kemampuan, dan kemampuan yang baru dipakai (untuk event). */
export interface AbilityStep {
  input: MoveInput
  used: AbilityId | null
}

const ORDER: readonly AbilityId[] = ['doubleJump', 'dash', 'wallCling']

export function makeAbilities(enabled: boolean): AbilityState {
  return { enabled, active: new Set(), airJumps: 0, dashT: 0, dashUsed: false }
}

/** Buka kemampuan yang ambangnya sudah dilewati damage. Mengembalikan id yang baru terbuka. */
export function unlockAbilities(a: AbilityState, damage: number): AbilityId[] {
  if (!a.enabled) return []
  const A = config.delivery.abilities
  const fresh = ORDER.filter((id) => !a.active.has(id) && damage >= A[id].at)
  for (const id of fresh) a.active.add(id)
  return fresh
}

/**
 * Dipanggil index.ts sebelum stepPlatformer. Kontrak 3: input diteruskan apa adanya.
 * Prompt 12:
 * - double jump: jumpPressed saat !onGround dan coyote habis -> vy = -jumpSpeed x speedMul, lalu kembalikan
 *   jumpPressed false (supaya tidak jadi jump buffer saat mendarat);
 * - dash: dashPressed saat !onGround -> dashT = dash.time, vx = arah x dash.speed;
 * - airJumps dan dashUsed direset saat onGround.
 */
export function stepAbilities(_a: AbilityState, _b: PlatformBody, inp: MoveInput, _facing: number, _dt: number): AbilityStep {
  return { input: inp, used: null }
}

/** Tuning fisika selama kemampuan aktif. Prompt 12: saat dashT > 0, gravitasi 0 dan maxSpeed = dash.speed. */
export function abilityTuning(_a: AbilityState, base: PlatformTuning): PlatformTuning {
  return base
}
