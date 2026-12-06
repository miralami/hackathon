import { config } from '../config'
import { input } from '../core/input'
import { scenes } from '../core/scene'
import type { Scene } from '../core/scene'
import { audio } from '../systems/audio'
import { pointRect } from '../systems/collision'
import type { Rect } from '../systems/collision'
import { draw } from '../systems/draw'
import * as fx from '../systems/fantasy'
import { divider, goldText, scroll, UI } from '../systems/fantasy'
import { ui } from '../systems/ui'
import { drawBackdrop } from './backdrop'
import { drawCourierPortrait, drawRelicFrame } from './delivery/art'
import { drawDamageMeter, shardIcon } from './delivery/hud'
import { drawUiSprite } from '../systems/uiOvergrown'
import { MenuScene } from './menu'

const SCROLL: Rect = { x: 126, y: 116, w: 708, h: 238 }
const TEXT_X = 312

/** Pemilik: Lead (#1). The Almanac: aturan permainan per halaman (teks di config.delivery.almanac). */
export class AlmanacScene implements Scene {
  private time = 0
  private page = 0

  update(dt: number): void {
    this.time += dt
    if (input.wasPressed('Escape', 'Backspace')) return this.back()
    if (input.wasPressed('ArrowLeft', 'KeyA')) this.turn(-1)
    if (input.wasPressed('ArrowRight', 'KeyD', 'Enter', 'Space')) this.turn(1)
    if (!input.mousePressed) return
    const { x, y } = input.pos
    if (pointRect(x, y, this.backRect())) this.back()
    else if (pointRect(x, y, this.arrowRect(-1))) this.turn(-1)
    else if (pointRect(x, y, this.arrowRect(1))) this.turn(1)
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h } = config.view
    const t = this.time
    const pages = config.delivery.almanac
    const p = pages[this.page]!
    drawBackdrop(ctx, t)
    goldText(ctx, config.texts.almanacTitle, w / 2, 62, 42)
    divider(ctx, w / 2, 94, 420)

    scroll(ctx, SCROLL.x, SCROLL.y, SCROLL.w, SCROLL.h)
    this.drawIcon(ctx, p.icon, SCROLL.x + 98, SCROLL.y + SCROLL.h / 2 - 4, t)
    const ink = { color: UI.scrollInk, outline: false } as const
    ui.text(ctx, p.title.toUpperCase(), TEXT_X, SCROLL.y + 44, { ...ink, size: 23, weight: 'bold' })
    p.lines.forEach((line, i) => ui.text(ctx, line, TEXT_X, SCROLL.y + 88 + i * 29, { ...ink, size: 15 }))
    if (p.icon === 'meter') drawDamageMeter(ctx, 75, 6, TEXT_X, SCROLL.y + 188)

    const hover = (r: Rect): boolean => pointRect(input.pos.x, input.pos.y, r)
    const prev = this.arrowRect(-1)
    const next = this.arrowRect(1)
    if (this.page > 0) fx.button(ctx, prev.x, prev.y, prev.w, prev.h, '<', hover(prev), 20, t)
    if (this.page < pages.length - 1) fx.button(ctx, next.x, next.y, next.w, next.h, '>', hover(next), 20, t)
    goldText(ctx, `${this.page + 1} / ${pages.length}`, w / 2, prev.y + prev.h / 2, 20)
    const back = this.backRect()
    fx.button(ctx, back.x, back.y, back.w, back.h, config.texts.back, hover(back), 18, t)
    ui.text(ctx, config.texts.almanacHint, w / 2, h - 38, { size: 12, color: UI.muted, align: 'center', alpha: 0.9 })
  }

  /** Gambar kecil per halaman: 100% aset tim (crystal_relic, courier) + skrip Aseprite (ui_overgrown). */
  private drawIcon(ctx: CanvasRenderingContext2D, icon: string, x: number, y: number, t: number): void {
    const c = config.delivery.colors
    const bob = Math.sin(t * 2) * 3
    if (icon === 'relic') {
      draw.glow(ctx, x, y + bob, 48, '#c9b4ff', 0.38)
      if (!drawRelicFrame(ctx, x, y + bob, -1, 3, t)) shardIcon(ctx, x, y + bob, 26, c.shard)
    } else if (icon === 'shard') {
      draw.glow(ctx, x, y + bob, 44, '#c9b4ff', 0.38)
      if (!drawUiSprite(ctx, 'socket_filled', x, y + bob, 2.2)) {
        shardIcon(ctx, x - 16, y + 8 + bob, 16, c.shard)
        shardIcon(ctx, x + 14, y - 6 + bob, 22, c.shard)
      }
    } else if (icon === 'crack') {
      draw.glow(ctx, x, y, 44, '#c9b4ff', 0.34)
      if (!drawRelicFrame(ctx, x, y, 3, 3, t)) shardIcon(ctx, x, y, 26, c.wasted)
    } else if (icon === 'meter') {
      draw.glow(ctx, x, y + bob, 46, UI.danger, 0.36)
      if (!drawRelicFrame(ctx, x, y + bob, 4, 3, t)) shardIcon(ctx, x, y + bob, 26, UI.danger)
    } else if (icon === 'keys') {
      if (!drawCourierPortrait(ctx, x, y + 4, t)) goldText(ctx, 'E', x, y, 46)
    } else {
      goldText(ctx, 'E', x, y, 46)
    }
  }

  private turn(dir: number): void {
    const next = this.page + dir
    if (next < 0 || next >= config.delivery.almanac.length) return
    this.page = next
    audio.sfx('ui')
  }

  private back(): void {
    audio.sfx('ui')
    scenes.fadeTo(new MenuScene())
  }

  private arrowRect(dir: number): Rect {
    const s = 40
    return { x: config.view.w / 2 + (dir < 0 ? -96 - s : 96), y: 372, w: s, h: s }
  }

  private backRect(): Rect {
    return { x: config.view.w / 2 - 90, y: 426, w: 180, h: 42 }
  }
}
