import { config } from '../config'
import { input } from '../core/input'
import { easeOutBack } from '../core/math'
import { scenes } from '../core/scene'
import type { Scene } from '../core/scene'
import { audio } from '../systems/audio'
import { pointRect } from '../systems/collision'
import type { Rect } from '../systems/collision'
import { juice } from '../systems/juice'
import { ui } from '../systems/ui'
import type { UpgradeDef } from '../systems/upgrades'

const CARD_W = 220
const CARD_H = 250
const GAP = 24

/**
 * Overlay pemilih kartu (generik). Scene di bawahnya tetap tergambar tapi
 * berhenti update. Dipakai untuk level-up; bisa dipakai ulang untuk toko,
 * pilihan cerita, dsb.
 *
 *   scenes.push(new UpgradeScene(deck.draft(3), (pick) => deck.pick(pick, stats)))
 */
export class UpgradeScene implements Scene {
  readonly overlay = true
  private t = 0
  private chosen = -1

  constructor(
    private choices: UpgradeDef[],
    private onPick: (def: UpgradeDef) => void,
    private title: string = config.texts.pickUpgrade,
  ) {}

  enter(): void {
    audio.sfx('levelup')
    juice.punch(0.05)
  }

  update(dt: number): void {
    this.t += dt
    if (this.chosen >= 0) {
      if (this.t > 0.25) this.finish()
      return
    }
    if (this.t < 0.35) return // cegah klik tak sengaja saat tembak
    const keys = ['Digit1', 'Digit2', 'Digit3', 'Digit4']
    for (let i = 0; i < this.choices.length; i++) {
      if (input.wasPressed(keys[i]!) || (input.mousePressed && pointRect(input.pos.x, input.pos.y, this.rect(i)))) {
        this.choose(i)
        return
      }
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h } = config.view
    const p = config.palette
    const intro = Math.min(1, this.t / 0.35)

    ctx.fillStyle = `rgba(3,4,8,${0.72 * intro})`
    ctx.fillRect(0, 0, w, h)
    ui.text(ctx, config.texts.levelUp, w / 2, 70, { size: 34, weight: 'bold', color: p.good, align: 'center', alpha: intro, shadow: p.good })
    ui.text(ctx, this.title, w / 2, 108, { size: 14, color: p.fg, align: 'center', alpha: 0.75 * intro })

    for (let i = 0; i < this.choices.length; i++) {
      const def = this.choices[i]!
      const r = this.rect(i)
      const k = easeOutBack(Math.max(0, Math.min(1, (this.t - i * 0.06) / 0.35)))
      const hover = this.chosen < 0 && pointRect(input.pos.x, input.pos.y, r)
      const picked = this.chosen === i
      const fade = this.chosen >= 0 && !picked ? 0.25 : 1
      const lift = hover ? -8 : 0

      ctx.save()
      ctx.globalAlpha = fade
      ctx.translate(r.x + r.w / 2, r.y + r.h / 2 + (1 - k) * 80 + lift)
      ctx.scale(picked ? 1.06 : 1, picked ? 1.06 : 1)
      ui.panel(ctx, -r.w / 2, -r.h / 2, r.w, r.h, {
        fill: hover || picked ? 'rgba(62,240,200,0.14)' : 'rgba(12,16,30,0.92)',
        border: hover || picked ? p.accent : 'rgba(255,255,255,0.14)',
        radius: 16,
      })
      ui.text(ctx, `${i + 1}`, -r.w / 2 + 18, -r.h / 2 + 22, { size: 12, color: p.dim, weight: 'bold' })
      ui.text(ctx, def.name, 0, -40, { size: 20, weight: 'bold', color: p.accent, align: 'center' })
      wrap(ctx, def.desc, 0, 8, r.w - 36)
      ctx.restore()
    }
    ui.text(ctx, config.texts.pickHint, w / 2, h - 40, { size: 12, color: p.dim, align: 'center', alpha: intro })
  }

  private choose(i: number): void {
    this.chosen = i
    this.t = 0
    audio.sfx('pickup', 1.3)
    juice.flash(config.palette.accent, 0.15, 0.2)
  }

  private finish(): void {
    const def = this.choices[this.chosen]
    scenes.pop()
    if (def) this.onPick(def)
  }

  private rect(i: number): Rect {
    const n = this.choices.length
    const total = n * CARD_W + (n - 1) * GAP
    return { x: (config.view.w - total) / 2 + i * (CARD_W + GAP), y: 150, w: CARD_W, h: CARD_H }
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number): void {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ui.measure(ctx, test, 14) > maxW && line) {
      lines.push(line)
      line = word
    } else line = test
  }
  if (line) lines.push(line)
  lines.forEach((l, i) => ui.text(ctx, l, x, y + i * 20, { size: 14, align: 'center', color: config.palette.fg, alpha: 0.85 }))
}
