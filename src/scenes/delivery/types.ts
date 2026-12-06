import type { PlatformBody } from '../../systems/platformer'
import type { AbilityState } from './abilities'
import type { Relic } from './artifact'
import type { EchoState } from './echo'
import type { Enemy } from './enemies'
import type { DeliveryLevel } from './level'
import type { ReceiverState } from './receiver'
import type { RunState } from './run'
import type { LooseShard } from './throw'
import type { Socket } from './seals'

/** Pemilik: Lead (#1). Kontrak data antara index.ts dan render/hud/screens. */

export type ArtifactState = 'PRISTINE' | 'CHIPPED' | 'CRACKED' | 'CRITICAL' | 'SHATTERED'

/**
 * intro   : nama level + hint, dunia diam (introTime detik, bisa dilewati)
 * play    : bermain
 * shatter : freeze sesaat setelah artefak pecah, lalu fail
 * clear   : level selesai (Enter = level berikutnya / ending)
 * fail    : gagal (Enter/R = ulang)
 * ending  : semua level selesai (Enter = menu)
 */
export type Phase = 'intro' | 'play' | 'shatter' | 'clear' | 'fail' | 'ending'

/** Snapshot read-only untuk render.ts, hud.ts, screens.ts. Hanya index.ts yang menulis. */
export interface DeliveryView {
  readonly level: DeliveryLevel
  readonly levelIndex: number
  readonly levelCount: number
  readonly levelName: string
  readonly levelHint: string
  readonly courier: PlatformBody
  readonly facing: number
  /** Relik di tas kurir: damage, wasted, kepingan. */
  readonly relic: Relic
  readonly artifactState: ArtifactState
  readonly receiver: ReceiverState
  readonly phase: Phase
  /** Detik sejak phase dimulai. */
  readonly phaseT: number
  /** Detik sejak level dimulai (untuk animasi). */
  readonly time: number
  /** Alasan gagal (teks), kosong bila tidak gagal. */
  readonly failReason: string
  /** Pivot: kepingan relik di tas (belum dipasang). */
  readonly shards: number
  /** Soket level (filled = sudah dipasang kepingan). */
  readonly sockets: readonly Socket[]
  /** Damage tidak sengaja (bukan dari kepingan). */
  readonly wasted: number
  /** True bila relik tidak cukup lagi untuk soket tersisa (lihat 'relic:warning'). */
  readonly warning: boolean
  /** True bila kepingan sudah cukup dan banting berikutnya menghancurkan relik (aturan tetap, hanya peringatan). */
  readonly enough: boolean
  /** Soket kosong dalam jangkauan E, atau null. */
  readonly nearSocket: Socket | null
  /** Pivot 2: kemampuan dari retak (abilities.ts). active kosong di level tanpa kemampuan. */
  readonly abilities: Readonly<AbilityState>
  /** Pivot 2: musuh di level (enemies.ts). */
  readonly enemies: readonly Enemy[]
  /** Pivot 2: Echo dari damage terbuang (echo.ts). */
  readonly echo: Readonly<EchoState>
  /** Kepingan yang dilempar (F) dan belum dipungut (throw.ts). */
  readonly loose: readonly LooseShard[]
  /** Pivot 2: par level, scar awal, waste run, dan ending (run.ts). */
  readonly run: Readonly<RunState>
}
