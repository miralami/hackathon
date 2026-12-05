import { config } from '../config'
import { input } from '../core/input'
import { rand } from '../core/math'
import { scenes } from '../core/scene'
import type { Scene } from '../core/scene'
import { audio } from '../systems/audio'
import { pointRect } from '../systems/collision'
import type { Rect } from '../systems/collision'
import { draw } from '../systems/draw'
import * as fx from '../systems/fantasy'
import { divider, frame, goldText, scroll, UI, vine } from '../systems/fantasy'
import { screenBorder } from '../systems/fantasyDeco'
import { ui } from '../systems/ui'
import { drawBackgroundArt, drawRelicIcon } from './delivery/art'
import { DeliveryScene } from './delivery'

const BTN_W = 260
const BTN_H = 52

interface Dot {
  x: number
  y: number
  r: number
  speed: number
  alpha: number
}

export class MenuScene implements Scene {
  private time = 0
  private dots: Dot[] = []

  constructor() {
    for (let i = 0; i < 46; i++) {
      this.dots.push({
        x: rand(0, config.view.w),
        y: rand(0, config.view.h),
        r: rand(0.8, 2.4),
        speed: rand(6, 22),
        alpha: rand(0.08, 0.3),
      })
    }
  }

  enter(): void {
    audio.startMusic()
  }

  update(dt: number): void {
    this.time += dt
    if (input.wasPressed('Enter', 'Space')) this.start()
    if (!input.mousePressed) return
    const { x, y } = input.pos
    if (pointRect(x, y, this.muteRect())) {
      audio.toggleMute()
      audio.sfx('ui')
    } else if (pointRect(x, y, this.playRect())) this.start()
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h } = config.view
    const t = this.time
    if (!drawBackgroundArt(ctx)) {
      ctx.fillStyle = UI.panel
      ctx.fillRect(0, 0, w, h)
    }
    // Hutan digelapkan ke arah tepi (vinyet hangat) supaya judul dan tombol menonjol.
    const shade = ctx.createRadialGradient(w / 2, h * 0.45, 80, w / 2, h * 0.5, w * 0.62)
    shade.addColorStop(0, 'rgba(14, 9, 6, 0.25)')
    shade.addColorStop(1, 'rgba(14, 9, 6, 0.85)')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, w, h)
    this.drawMotes(ctx, w, h)
    screenBorder(ctx, w, h, t)

    // Kristal relik di puncak judul.
    const ry = 58 + Math.sin(t * 1.6) * 4
    draw.glow(ctx, w / 2, ry, 60, UI.gem, 0.4 + 0.1 * Math.sin(t * 2.2))
    drawRelicIcon(ctx, w / 2, ry, 1, t)

    // Plakat kayu di belakang judul.
    frame(ctx, w / 2 - 230, 88, 460, 120, 0.78)
    vine(ctx, w / 2 - 220, w / 2 - 60, 90, 3, t, 2)
    vine(ctx, w / 2 + 60, w / 2 + 220, 90, 6, t, 2)
    const [first, ...rest] = config.title.split(' ')
    goldText(ctx, first ?? config.title, w / 2, 122, 60)
    goldText(ctx, rest.join(' '), w / 2, 180, 60)
    divider(ctx, w / 2, 218, 420)
    ui.text(ctx, config.subtitle.toUpperCase(), w / 2, 240, { size: 15, weight: 'bold', color: UI.parchment, align: 'center' })

    scroll(ctx, w / 2 - 320, 262, 640, 50)
    config.lore.forEach((line, i) => {
      ui.text(ctx, line, w / 2, 278 + i * 19, { size: 13, color: UI.scrollInk, align: 'center', outline: false })
    })

    const play = this.playRect()
    const mute = this.muteRect()
    fx.button(ctx, play.x, play.y, play.w, play.h, config.texts.play, pointRect(input.pos.x, input.pos.y, play), 24, t)
    fx.button(ctx, mute.x, mute.y, mute.w, mute.h, audio.muted ? config.texts.muteOff : config.texts.muteOn, pointRect(input.pos.x, input.pos.y, mute), 15, t)

    ui.text(ctx, config.texts.menuHint, w / 2, h - 56, { size: 13, color: UI.muted, align: 'center', alpha: 0.9 })
    ui.text(ctx, config.texts.credits, w / 2, h - 38, { size: 11, color: UI.muted, align: 'center', alpha: 0.75 })
  }

  private start(): void {
    audio.sfx('ui')
    scenes.fadeTo(new DeliveryScene())
  }

  private playRect(): Rect {
    const { w, h } = config.view
    return { x: w / 2 - BTN_W / 2, y: 336, w: BTN_W, h: BTN_H }
  }

  private muteRect(): Rect {
    const play = this.playRect()
    return { x: config.view.w / 2 - 90, y: play.y + 70, w: 180, h: 40 }
  }

  /** Kunang-kunang emas/teal yang naik pelan sambil bergoyang. */
  private drawMotes(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save()
    this.dots.forEach((dot, i) => {
      const y = (((dot.y - this.time * dot.speed) % h) + h) % h
      const x = dot.x + Math.sin(this.time * 0.8 + i) * 12
      const a = dot.alpha * 2.4 * (0.6 + 0.4 * Math.sin(this.time * 3 + i * 1.7))
      ctx.globalAlpha = Math.max(0, Math.min(1, a))
      ctx.fillStyle = i % 3 === 0 ? UI.gem : UI.goldHi
      const s = dot.r > 1.8 ? 3 : 2
      ctx.fillRect(Math.round(x), Math.round(y), s, s)
    })
    ctx.restore()
  }
}
