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
import { AlmanacScene } from './almanac'
import { DeliveryScene } from './delivery'
import { LevelSelectScene } from './levelselect'

const BTN_W = 260
const BTN_H = 46

/** Tombol menu: 0 PLAY, 1 LEVELS, 2 ALMANAC, 3 SOUND (urutan fokus keyboard). */
type Btn = 0 | 1 | 2 | 3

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
  private focus: Btn = 0
  private lastMouse = { x: -1, y: -1 }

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
    const { x, y } = input.pos
    // Mouse yang bergerak di atas tombol memindahkan fokus; keyboard memindahkan fokus tanpa mouse.
    const over = this.buttonAt(x, y)
    if ((x !== this.lastMouse.x || y !== this.lastMouse.y) && over !== null) this.focus = over
    this.lastMouse = { x, y }
    if (input.wasPressed('ArrowDown', 'KeyS')) this.moveFocus(this.focus === 0 ? 1 : 3)
    if (input.wasPressed('ArrowUp', 'KeyW')) this.moveFocus(this.focus === 3 ? 1 : 0)
    if (input.wasPressed('ArrowLeft', 'KeyA') && this.focus === 2) this.moveFocus(1)
    if (input.wasPressed('ArrowRight', 'KeyD') && this.focus === 1) this.moveFocus(2)
    if (input.wasPressed('Enter', 'Space')) this.activate(this.focus)
    else if (input.mousePressed && over !== null) this.activate(over)
  }

  private moveFocus(b: Btn): void {
    if (b === this.focus) return
    this.focus = b
    audio.sfx('ui')
  }

  private activate(b: Btn): void {
    audio.sfx('ui')
    if (b === 0) scenes.fadeTo(new DeliveryScene())
    else if (b === 1) scenes.fadeTo(new LevelSelectScene())
    else if (b === 2) scenes.fadeTo(new AlmanacScene())
    else audio.toggleMute()
  }

  private buttonAt(x: number, y: number): Btn | null {
    const rects = this.rects()
    for (let i = 0; i < rects.length; i++) if (pointRect(x, y, rects[i]!)) return i as Btn
    return null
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

    const labels = [config.texts.play, config.texts.levels, config.texts.almanac, audio.muted ? config.texts.muteOff : config.texts.muteOn]
    const sizes = [24, 18, 18, 15]
    this.rects().forEach((r, i) => fx.button(ctx, r.x, r.y, r.w, r.h, labels[i]!, this.focus === i, sizes[i], t))

    ui.text(ctx, config.texts.menuHint, w / 2, h - 56, { size: 13, color: UI.muted, align: 'center', alpha: 0.9 })
    ui.text(ctx, config.texts.credits, w / 2, h - 38, { size: 11, color: UI.muted, align: 'center', alpha: 0.75 })
  }

  /** PLAY, lalu LEVELS + ALMANAC berdampingan, lalu SOUND. */
  private rects(): Rect[] {
    const cx = config.view.w / 2
    return [
      { x: cx - BTN_W / 2, y: 326, w: BTN_W, h: BTN_H },
      { x: cx - 205, y: 384, w: 190, h: 38 },
      { x: cx + 15, y: 384, w: 190, h: 38 },
      { x: cx - 85, y: 434, w: 170, h: 32 },
    ]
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
