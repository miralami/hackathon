import { config } from '../config'
import { input } from '../core/input'
import { easeOutBack } from '../core/math'
import { scenes } from '../core/scene'
import type { Scene } from '../core/scene'
import { getHighScore, submitHighScore } from '../core/storage'
import { audio } from '../systems/audio'
import { pointRect } from '../systems/collision'
import type { Rect } from '../systems/collision'
import { ui } from '../systems/ui'
import { GameScene } from './game'
import { MenuScene } from './menu'

const BTN_W = 200
const BTN_H = 46
const PANEL_W = 420
const PANEL_H = 320

export class GameOverScene implements Scene {
  private t = 0
  private best = 0
  private isNewBest = false

  constructor(private readonly score: number) {}

  enter(): void {
    this.isNewBest = submitHighScore(this.score)
    this.best = getHighScore()
  }

  update(dt: number): void {
    this.t += dt
    if (this.t < 0.35) return

    if (input.wasPressed('Enter', 'Space')) {
      this.retry()
      return
    }
    if (input.wasPressed('Escape')) {
      this.toMenu()
      return
    }

    if (!input.mousePressed) return
    if (pointRect(input.pos.x, input.pos.y, this.retryRect())) this.retry()
    else if (pointRect(input.pos.x, input.pos.y, this.menuRect())) this.toMenu()
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h } = config.view
    const p = config.palette

    ctx.fillStyle = 'rgba(5,6,10,0.78)'
    ctx.fillRect(0, 0, w, h)

    const k = easeOutBack(Math.min(1, this.t / 0.45))
    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.scale(k, k)
    ctx.translate(-w / 2, -h / 2)

    const x = w / 2 - PANEL_W / 2
    const y = h / 2 - PANEL_H / 2
    ui.panel(ctx, x, y, PANEL_W, PANEL_H, {
      fill: 'rgba(10,14,26,0.92)',
      border: 'rgba(255,255,255,0.12)',
      radius: 18,
    })

    ui.text(ctx, config.texts.gameOver, w / 2, y + 54, {
      size: 42,
      weight: 'bold',
      color: p.danger,
      align: 'center',
      baseline: 'middle',
      shadow: p.danger,
    })
    ui.text(ctx, `${config.texts.score}: ${this.score}`, w / 2, y + 116, {
      size: 22,
      weight: 'bold',
      align: 'center',
      baseline: 'middle',
    })
    ui.text(ctx, `${config.texts.best}: ${this.best}`, w / 2, y + 148, {
      size: 13,
      color: p.dim,
      align: 'center',
      baseline: 'middle',
    })
    if (this.isNewBest) {
      ui.text(ctx, config.texts.newBest, w / 2, y + 174, {
        size: 13,
        weight: 'bold',
        color: p.good,
        align: 'center',
        baseline: 'middle',
      })
    }

    const retry = this.retryRect()
    const menu = this.menuRect()
    ui.button(ctx, retry.x, retry.y, retry.w, retry.h, config.texts.retry, pointRect(input.pos.x, input.pos.y, retry))
    ui.button(ctx, menu.x, menu.y, menu.w, menu.h, config.texts.menu, pointRect(input.pos.x, input.pos.y, menu), {
      size: 15,
    })

    ctx.restore()
  }

  private retry(): void {
    audio.sfx('ui')
    scenes.replace(new GameScene())
  }

  private toMenu(): void {
    audio.sfx('ui')
    scenes.replace(new MenuScene())
  }

  private retryRect(): Rect {
    return {
      x: config.view.w / 2 - BTN_W / 2,
      y: config.view.h / 2 - PANEL_H / 2 + 200,
      w: BTN_W,
      h: BTN_H,
    }
  }

  private menuRect(): Rect {
    const retry = this.retryRect()
    return { x: retry.x, y: retry.y + BTN_H + 14, w: BTN_W, h: BTN_H }
  }
}
