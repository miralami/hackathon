import { config } from '../../config'
import { input } from '../../core/input'
import { moveX } from '../../systems/modifiers'

/**
 * Pemilik: Lead (#1). Retak mengubah aturan (brief "90%: kontrol terasa terganggu"): di CRITICAL input gerak
 * tertunda beberapa frame. Antrean FIFO; tekan-sekali (lompat) tetap terjaga, hanya datang terlambat.
 */
export interface MoveInput {
  x: number
  jumpPressed: boolean
  jumpHeld: boolean
  sprint: boolean
  /** SHIFT baru ditekan (Pivot 2: dash di udara, abilities.ts). */
  dashPressed: boolean
}

const NEUTRAL: MoveInput = { x: 0, jumpPressed: false, jumpHeld: false, sprint: false, dashPressed: false }

export class InputLag {
  private queue: MoveInput[] = []

  /** frames = 0: tanpa tunda (antrean dikosongkan). Saat tunda mulai, beberapa frame pertama netral. */
  step(raw: MoveInput, frames: number): MoveInput {
    if (frames <= 0) {
      this.queue.length = 0
      return raw
    }
    this.queue.push(raw)
    while (this.queue.length > frames + 1) this.queue.shift()
    return this.queue.length > frames ? this.queue.shift()! : NEUTRAL
  }
}

/** Baca input gerak frame ini, tertunda bila relik CRITICAL (config.delivery.crackFx.criticalLag). */
export function readMoveInput(lag: InputLag, damage: number, dt: number): MoveInput {
  const D = config.delivery
  const frames = damage >= D.states.critical ? Math.round(D.crackFx.criticalLag / dt) : 0
  return lag.step({
    x: moveX(),
    jumpPressed: input.wasPressed('Space', 'KeyW', 'ArrowUp'),
    jumpHeld: input.isDown('Space', 'KeyW', 'ArrowUp'),
    sprint: input.isDown('ShiftLeft', 'ShiftRight'),
    dashPressed: input.wasPressed('ShiftLeft', 'ShiftRight'),
  }, frames)
}
