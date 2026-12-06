import { config } from '../../config'
import type { GameEvents } from '../../core/events'
import { DEFAULT_TUNING } from '../../systems/platformer'
import type { PlatformBody, PlatformTuning } from '../../systems/platformer'
import type { MoveInput } from './lag'

/**
 * Pemilik: Lead (#1). PIVOT 2: retak memberi kemampuan (RENCANA bagian PIVOT 2, angka USULAN_PIVOT2.md).
 * Double jump (25) dan dash (50) di level ber-`abilities: true`; wall cling (75) belum (P2).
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
  /** Arah dash yang sedang berjalan (-1 | 1). */
  dashDir: number
  /** Kemampuan yang baru terbuka, untuk pemberitahuan HUD (abilityHud.ts); noticeT = sisa detik tampil. */
  notice: AbilityId | null
  noticeT: number
}

/** Hasil satu langkah: input setelah dikonsumsi kemampuan, dan kemampuan yang baru dipakai (untuk event). */
export interface AbilityStep {
  input: MoveInput
  used: AbilityId | null
}

const ORDER: readonly AbilityId[] = ['doubleJump', 'dash', 'wallCling']
const NOTICE_TIME = 3.5

export function makeAbilities(enabled: boolean): AbilityState {
  return { enabled, active: new Set(), airJumps: 0, dashT: 0, dashUsed: false, dashDir: 1, notice: null, noticeT: 0 }
}

/** Buka kemampuan yang ambangnya sudah dilewati damage. Mengembalikan id yang baru terbuka. */
export function unlockAbilities(a: AbilityState, damage: number): AbilityId[] {
  if (!a.enabled) return []
  const A = config.delivery.abilities
  const fresh = ORDER.filter((id) => !a.active.has(id) && damage >= A[id].at)
  for (const id of fresh) a.active.add(id)
  // Wall cling (75) belum ada (P2): terbuka di state, tapi tidak diumumkan.
  const shown = fresh.filter((id) => id !== 'wallCling')
  if (shown.length) {
    a.notice = shown[shown.length - 1]!
    a.noticeT = NOTICE_TIME
  }
  return fresh
}

/**
 * Dipanggil index.ts sebelum stepPlatformer (b masih keadaan frame lalu).
 * - Double jump: SPACE di udara setelah coyote habis -> vy = -jumpSpeed x speedMul, sekali per lompatan.
 *   jumpPressed dikembalikan false supaya tidak menjadi jump buffer saat mendarat.
 * - Dash: SHIFT baru ditekan di udara -> dash.speed ke arah input (atau hadap) selama dash.time, gravitasi 0
 *   (abilityTuning), sekali per lompatan. Di tanah SHIFT tetap sprint. Dash berhenti bila menabrak dinding.
 * - airJumps dan dashUsed diisi ulang saat di tanah.
 */
export function stepAbilities(a: AbilityState, b: PlatformBody, inp: MoveInput, facing: number, dt: number): AbilityStep {
  if (!a.enabled) return { input: inp, used: null }
  a.noticeT = Math.max(0, a.noticeT - dt)
  const A = config.delivery.abilities
  if (b.onGround) {
    a.airJumps = a.active.has('doubleJump') ? 1 : 0
    a.dashUsed = false
  }
  if (a.dashT > 0) a.dashT = b.hitWall === a.dashDir || b.onGround ? 0 : Math.max(0, a.dashT - dt)
  let out = inp
  let used: AbilityId | null = null
  if (inp.dashPressed && !b.onGround && !a.dashUsed && a.active.has('dash')) {
    a.dashUsed = true
    a.dashT = A.dash.time
    a.dashDir = Math.sign(inp.x) || facing || 1
    b.vx = a.dashDir * A.dash.speed
    b.vy = 0
    used = 'dash'
  } else if (inp.jumpPressed && !b.onGround && b.coyote <= dt && a.airJumps > 0 && a.dashT <= 0) {
    // coyote <= dt: stepPlatformer akan menghabiskannya frame ini, jadi lompatan biasa tidak terjadi.
    a.airJumps--
    b.vy = -DEFAULT_TUNING.jumpSpeed * A.doubleJump.speedMul
    out = { ...inp, jumpPressed: false }
    used = 'doubleJump'
  }
  if (a.dashT > 0) out = { ...out, x: a.dashDir, jumpPressed: false }
  return { input: out, used }
}

/** Tuning fisika selama dash: gravitasi 0 dan batas kecepatan = dash.speed (vx sudah diset stepAbilities). */
export function abilityTuning(a: AbilityState, base: PlatformTuning): PlatformTuning {
  if (a.dashT <= 0) return base
  return { ...base, gravity: 0, maxSpeed: config.delivery.abilities.dash.speed }
}
