import { config } from '../config'
import { input } from '../core/input'
import { scenes } from '../core/scene'
import type { Scene } from '../core/scene'
import { audio } from '../systems/audio'
import { pointRect } from '../systems/collision'
import type { Rect } from '../systems/collision'
import * as fx from '../systems/fantasy'
import { bannerText, divider, frame, goldText, UI } from '../systems/fantasy'
import { ui } from '../systems/ui'
import { drawUiSprite } from '../systems/uiOvergrown'
import { drawBackdrop } from './backdrop'
import { DeliveryScene } from './delivery'
import { loadProgress, rankOf } from './delivery/progress'
import type { Progress } from './delivery/progress'
import { MenuScene } from './menu'

/** Grid 2x3 (maks 3 kolom) supaya 6 level tetap lega, bertekstur penuh, dan tidak gepeng; lebih dari 6 level = 5 kolom x 2 baris (kartu menyempit). */
const COLS = 3
const colsFor = (n: number): number => (n > 6 ? Math.ceil(n / 2) : Math.min(COLS, n))
const CARD_W = 244
const CARD_H = 140
const GAP_X = 22
const GAP_Y = 16
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

export class LevelSelectScene implements Scene {
  private time = 0
  private progress: Progress = loadProgress()
  private selected = 0

  enter(): void {
    this.progress = loadProgress()
    this.selected = Math.min(this.progress.unlocked - 1, config.delivery.levels.length - 1)
  }

  update(dt: number): void {
    this.time += dt
    const n = config.delivery.levels.length
    if (input.wasPressed('Escape', 'Backspace')) return this.back()
    if (input.wasPressed('ArrowLeft', 'KeyA')) this.move(-1)
    if (input.wasPressed('ArrowRight', 'KeyD')) this.move(1)
    if (input.wasPressed('ArrowUp', 'KeyW')) this.move(-colsFor(config.delivery.levels.length))
    if (input.wasPressed('ArrowDown', 'KeyS')) this.move(colsFor(config.delivery.levels.length))
    const { x, y } = input.pos
    for (let i = 0; i < n; i++) if (pointRect(x, y, this.cardRect(i)) && this.isOpen(i)) this.selected = i
    if (input.wasPressed('Enter', 'Space')) return this.start(this.selected)
    if (!input.mousePressed) return
    if (pointRect(x, y, this.backRect())) return this.back()
    for (let i = 0; i < n; i++) if (pointRect(x, y, this.cardRect(i)) && this.isOpen(i)) return this.start(i)
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h } = config.view
    const t = this.time
    drawBackdrop(ctx, t)
    goldText(ctx, config.texts.levelsTitle, w / 2, 58, 38)
    divider(ctx, w / 2, 88, 360)
    config.delivery.levels.forEach((def, i) => this.drawCard(ctx, i, def.name))
    const back = this.backRect()
    fx.button(ctx, back.x, back.y, back.w, back.h, config.texts.back, pointRect(input.pos.x, input.pos.y, back), 17, t)
    ui.text(ctx, config.texts.levelsHint, w / 2, h - 38, { size: 12, color: UI.muted, align: 'center', alpha: 0.9 })
  }

  private drawCard(ctx: CanvasRenderingContext2D, i: number, name: string): void {
    const r = this.cardRect(i)
    const open = this.isOpen(i)
    const sel = open && i === this.selected
    const cx = r.x + r.w / 2
    const lift = sel ? Math.sin(this.time * 3) * 2 - 3 : 0
    const y = r.y + lift
    frame(ctx, r.x, y, r.w, r.h, open ? 0.96 : 0.56, sel ? UI.goldHi : UI.gem)

    const fit = (str: string, size: number, weight: 'normal' | 'bold' = 'normal'): number =>
      Math.min(size, Math.floor((size * (r.w - 42)) / Math.max(1, ui.measure(ctx, str, size, weight))))

    goldText(ctx, NUMERALS[i] ?? String(i + 1), cx, y + 36, 32, sel, open ? 1 : 0.45)
    ui.text(ctx, name.toUpperCase(), cx, y + 66, {
      size: fit(name.toUpperCase(), 15, 'bold'), weight: 'bold', color: open ? UI.parchment : UI.muted, align: 'center',
    })
    divider(ctx, cx, y + 86, r.w - 64, open ? 0.95 : 0.35)

    if (!open) {
      bannerText(ctx, config.texts.locked, cx, y + 112, 16, UI.muted)
      return
    }
    const best = this.progress.best[i]
    if (best == null) {
      ui.text(ctx, config.texts.notDelivered, cx, y + 112, { size: 12, color: UI.muted, align: 'center' })
    } else {
      const rank = rankOf(best)
      const col = best === 0 ? UI.goldHi : best <= 10 ? '#c9b4ff' : UI.muted
      const seal = best === 0 ? 'seal_gold' : best <= 10 ? 'seal_rune' : 'seal_stone'
      drawUiSprite(ctx, seal, r.x + r.w - 30, y + 32, 0.46)
      bannerText(ctx, rank.name, cx, y + 107, fit(rank.name, 15, 'bold'), col)
      ui.text(ctx, `${config.texts.bestWasted} ${best}`, cx, y + 125, { size: 11, color: UI.parchment, align: 'center' })
    }
  }

  private isOpen(i: number): boolean {
    return i < this.progress.unlocked
  }

  private move(dir: number): void {
    const next = this.selected + dir
    if (next < 0 || !this.isOpen(next) || next >= config.delivery.levels.length) return
    this.selected = next
    audio.sfx('ui')
  }

  private start(i: number): void {
    if (!this.isOpen(i)) return
    audio.sfx('ui')
    scenes.fadeTo(new DeliveryScene(i))
  }

  private back(): void {
    audio.sfx('ui')
    scenes.fadeTo(new MenuScene())
  }

  private cardRect(i: number): Rect {
    const n = config.delivery.levels.length
    const cols = colsFor(n)
    const cw = Math.min(CARD_W, Math.floor((config.view.w - 80 - (cols - 1) * GAP_X) / cols))
    const rows = Math.ceil(n / cols)
    const col = i % cols
    const row = Math.floor(i / cols)
    const rowCount = row === rows - 1 ? n - row * cols : cols
    const totalW = rowCount * cw + (rowCount - 1) * GAP_X
    const startY = rows === 1 ? 175 : 112
    return {
      x: Math.round(config.view.w / 2 - totalW / 2 + col * (cw + GAP_X)),
      y: startY + row * (CARD_H + GAP_Y),
      w: cw,
      h: CARD_H,
    }
  }

  private backRect(): Rect {
    return { x: config.view.w / 2 - 90, y: 422, w: 180, h: 42 }
  }
}
