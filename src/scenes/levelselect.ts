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
import { drawBackdrop } from './backdrop'
import { DeliveryScene } from './delivery'
import { loadProgress, rankOf } from './delivery/progress'
import type { Progress } from './delivery/progress'
import { MenuScene } from './menu'

/** Lebar kartu maksimum; menyempit bila level lebih banyak supaya semua kartu muat di layar. */
const CARD_W = 250
const CARD_H = 210
const GAP = 30
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']

/** Pemilik: Lead (#1). Pilih level yang sudah terbuka (progres di delivery/progress.ts). */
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
    goldText(ctx, config.texts.levelsTitle, w / 2, 78, 44)
    divider(ctx, w / 2, 112, 420)
    config.delivery.levels.forEach((def, i) => this.drawCard(ctx, i, def.name))
    const back = this.backRect()
    fx.button(ctx, back.x, back.y, back.w, back.h, config.texts.back, pointRect(input.pos.x, input.pos.y, back), 18, t)
    ui.text(ctx, config.texts.levelsHint, w / 2, h - 46, { size: 13, color: UI.muted, align: 'center', alpha: 0.9 })
  }

  private drawCard(ctx: CanvasRenderingContext2D, i: number, name: string): void {
    const r = this.cardRect(i)
    const open = this.isOpen(i)
    const sel = open && i === this.selected
    const cx = r.x + r.w / 2
    const lift = sel ? Math.sin(this.time * 3) * 2 - 4 : 0
    frame(ctx, r.x, r.y + lift, r.w, r.h, open ? 0.92 : 0.55, sel ? UI.goldHi : UI.gem)
    const y = r.y + lift
    // Ukuran teks menyusut bila kartu sempit (banyak level) supaya tidak keluar kartu.
    const fit = (str: string, size: number, weight: 'normal' | 'bold' = 'normal'): number =>
      Math.min(size, Math.floor((size * (r.w - 36)) / Math.max(1, ui.measure(ctx, str, size, weight))))
    goldText(ctx, NUMERALS[i] ?? String(i + 1), cx, y + 50, 48, sel, open ? 1 : 0.4)
    ui.text(ctx, name.toUpperCase(), cx, y + 100, { size: fit(name.toUpperCase(), 18, 'bold'), weight: 'bold', color: open ? UI.parchment : UI.muted, align: 'center' })
    divider(ctx, cx, y + 122, r.w - 60, open ? 1 : 0.4)
    if (!open) {
      bannerText(ctx, config.texts.locked, cx, y + 152, 22, UI.muted)
      ui.text(ctx, config.texts.lockedLine, cx, y + 180, { size: fit(config.texts.lockedLine, 12), color: UI.muted, align: 'center' })
      return
    }
    const best = this.progress.best[i]
    if (best == null) {
      ui.text(ctx, config.texts.notDelivered, cx, y + 156, { size: fit(config.texts.notDelivered, 14), color: UI.muted, align: 'center' })
    } else {
      const rank = rankOf(best)
      bannerText(ctx, rank.name, cx, y + 152, fit(rank.name, 20, 'bold'), best === 0 ? UI.goldHi : best <= 10 ? UI.gem : UI.muted)
      ui.text(ctx, `${config.texts.bestWasted} ${best}`, cx, y + 180, { size: 13, color: UI.parchment, align: 'center' })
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
    const cw = Math.min(CARD_W, Math.floor((config.view.w - 80 - (n - 1) * GAP) / n))
    const total = n * cw + (n - 1) * GAP
    return { x: config.view.w / 2 - total / 2 + i * (cw + GAP), y: 140, w: cw, h: CARD_H }
  }

  private backRect(): Rect {
    return { x: config.view.w / 2 - 90, y: 384, w: 180, h: 44 }
  }
}
