import { config } from '../config'
import { input } from '../core/input'
import { scenes } from '../core/scene'
import type { Scene } from '../core/scene'
import { audio } from '../systems/audio'
import { pointRect } from '../systems/collision'
import type { Rect } from '../systems/collision'
import * as fx from '../systems/fantasy'
import { divider, frame, goldText, UI, veil } from '../systems/fantasy'
import { ui } from '../systems/ui'
import { LevelSelectScene } from './levelselect'
import { MenuScene } from './menu'

/**
 * Pemilik: Lead (#1). Jeda di atas level (overlay: level tetap digambar tapi tidak di-update, event tetap terpasang).
 * RESUME / RESTART LEVEL / LEVELS / MENU; Esc atau P = lanjut.
 */
export class PauseScene implements Scene {
  overlay = true
  private time = 0
  private focus = 0
  private lastMouse = { x: -1, y: -1 }

  constructor(private readonly onRestart: () => void) {}

  update(dt: number): void {
    this.time += dt
    if (input.wasPressed('Escape', 'KeyP')) return this.activate(0)
    const { x, y } = input.pos
    const over = this.buttonAt(x, y)
    if ((x !== this.lastMouse.x || y !== this.lastMouse.y) && over !== null) this.focus = over
    this.lastMouse = { x, y }
    const n = this.labels().length
    if (input.wasPressed('ArrowDown', 'KeyS')) this.moveFocus((this.focus + 1) % n)
    if (input.wasPressed('ArrowUp', 'KeyW')) this.moveFocus((this.focus + n - 1) % n)
    if (input.wasPressed('Enter', 'Space')) this.activate(this.focus)
    else if (input.mousePressed && over !== null) this.activate(over)
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h } = config.view
    const t = this.time
    veil(ctx, w, h, 0.72)
    frame(ctx, w / 2 - 178, 76, 356, 384, 0.97)
    goldText(ctx, config.texts.paused, w / 2, 124, 38)
    divider(ctx, w / 2, 158, 250)
    const labels = this.labels()
    this.rects().forEach((r, i) => fx.button(ctx, r.x, r.y, r.w, r.h, labels[i]!, this.focus === i, i === 0 ? 19 : 15, t))
    ui.text(ctx, config.texts.pauseHint, w / 2, 428, { size: 12, color: UI.muted, align: 'center' })
  }

  private labels(): string[] {
    const T = config.texts
    return [T.resume, T.restartLevel, T.levels, T.menu]
  }

  private moveFocus(i: number): void {
    this.focus = i
    audio.sfx('ui')
  }

  private activate(i: number): void {
    audio.sfx('ui')
    if (i === 0) scenes.pop()
    else if (i === 1) {
      scenes.pop()
      this.onRestart()
    } else if (i === 2) scenes.fadeTo(new LevelSelectScene())
    else scenes.fadeTo(new MenuScene())
  }

  private buttonAt(x: number, y: number): number | null {
    const rects = this.rects()
    for (let i = 0; i < rects.length; i++) if (pointRect(x, y, rects[i]!)) return i
    return null
  }

  private rects(): Rect[] {
    const cx = config.view.w / 2
    return [0, 1, 2, 3].map((i) => ({ x: cx - 120, y: 184 + i * 56, w: 240, h: 42 }))
  }
}
