import { config } from '../config'
import { input } from '../core/input'
import { rand } from '../core/math'
import { scenes } from '../core/scene'
import type { Scene } from '../core/scene'
import { getHighScore } from '../core/storage'
import { audio } from '../systems/audio'
import { pointRect } from '../systems/collision'
import type { Rect } from '../systems/collision'
import { ui } from '../systems/ui'
import { DeliveryScene } from './delivery'
import { PlatformScene } from './platform'

const BTN_W = 240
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
    if (input.wasPressed('KeyP')) scenes.fadeTo(new PlatformScene())
    if (!input.mousePressed) return
    const { x, y } = input.pos
    if (pointRect(x, y, this.platRect())) {
      audio.sfx('ui')
      scenes.fadeTo(new PlatformScene())
    } else if (pointRect(x, y, this.muteRect())) {
      audio.toggleMute()
      audio.sfx('ui')
    } else if (pointRect(x, y, this.playRect())) this.start()
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h } = config.view
    const p = config.palette

    ctx.fillStyle = p.bg
    ctx.fillRect(0, 0, w, h)
    this.drawBackdrop(ctx, w, h)

    const pulse = 1 + Math.sin(this.time * 2) * 0.015
    ctx.save()
    ctx.translate(w / 2, h * 0.3)
    ctx.scale(pulse, pulse)
    ui.text(ctx, config.title, 0, 0, {
      size: 68,
      weight: 'bold',
      color: p.accent,
      align: 'center',
      baseline: 'middle',
      shadow: p.accent,
    })
    ctx.restore()

    ui.text(ctx, config.subtitle, w / 2, h * 0.3 + 54, {
      size: 15,
      color: p.dim,
      align: 'center',
      baseline: 'middle',
    })
    ui.text(ctx, `${config.texts.best}: ${getHighScore()}`, w / 2, h * 0.3 + 88, {
      size: 14,
      color: p.good,
      align: 'center',
      baseline: 'middle',
    })

    const play = this.playRect()
    const mute = this.muteRect()
    const hoverPlay = pointRect(input.pos.x, input.pos.y, play)
    const hoverMute = pointRect(input.pos.x, input.pos.y, mute)
    const plat = this.platRect()
    const hoverPlat = pointRect(input.pos.x, input.pos.y, plat)
    ui.button(ctx, plat.x, plat.y, plat.w, plat.h, config.texts.platformer, hoverPlat, { size: 13 })

    ui.button(ctx, play.x, play.y, play.w, play.h, config.texts.play, hoverPlay)
    ui.button(
      ctx,
      mute.x,
      mute.y,
      mute.w,
      mute.h,
      audio.muted ? config.texts.muteOff : config.texts.muteOn,
      hoverMute,
      { size: 13 },
    )

    ui.text(ctx, config.bank.hint, w / 2, h - 26, {
      size: 12,
      color: p.dim,
      align: 'center',
      baseline: 'middle',
      alpha: 0.75,
    })
  }

  private start(): void {
    audio.sfx('ui')
    scenes.fadeTo(new DeliveryScene())
  }

  private playRect(): Rect {
    const { w, h } = config.view
    return { x: w / 2 - BTN_W / 2, y: h * 0.55, w: BTN_W, h: BTN_H }
  }

  private platRect(): Rect {
    const play = this.playRect()
    return { x: config.view.w / 2 - 100, y: play.y + 66, w: 200, h: 40 }
  }

  private muteRect(): Rect {
    const play = this.playRect()
    return { x: config.view.w / 2 - 100, y: play.y + 116, w: 200, h: 40 }
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const p = config.palette
    const gap = 48
    const off = (this.time * 10) % gap

    ctx.save()
    ctx.strokeStyle = p.grid
    ctx.lineWidth = 1
    for (let x = -gap + off; x < w + gap; x += gap) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = -gap + off; y < h + gap; y += gap) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    for (const dot of this.dots) {
      const y = (((dot.y - this.time * dot.speed) % h) + h) % h
      ctx.globalAlpha = dot.alpha
      ctx.fillStyle = p.accent
      ctx.beginPath()
      ctx.arc(dot.x, y, dot.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}
