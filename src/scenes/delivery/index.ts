import { config } from '../../config'
import { input } from '../../core/input'
import type { Scene } from '../../core/scene'
import { audio } from '../../systems/audio'
import { moveX } from '../../systems/modifiers'
import { particles } from '../../systems/particles'
import { centerOf, DEFAULT_TUNING, makePlatformBody, stepPlatformer } from '../../systems/platformer'
import type { PlatformBody } from '../../systems/platformer'
import { juice } from '../../systems/juice'
import { ui } from '../../systems/ui'
import { canPickUp, drawArtifact, drawDamageMeter, holdAt, makeArtifact, release, stepArtifact } from './artifact'
import type { Artifact } from './artifact'
import { drawCourier, drawLevel, drawReceiver, inZone, loadLevel } from './level'
import type { DeliveryLevel } from './level'

type State = 'play' | 'won' | 'failed'

/**
 * Fragile Delivery MVP: satu ruangan. Antar artefak dengan damage 50-79 ke receiver.
 * Dunia dirender ke canvas offscreen yang makin kecil saat damage naik (low-spec),
 * HUD digambar sesudahnya pada resolusi penuh.
 */
export class DeliveryScene implements Scene {
  private level: DeliveryLevel = loadLevel()
  private courier!: PlatformBody
  private artifact!: Artifact
  private facing = 1
  private state: State = 'play'
  private endT = 0
  private scanT = 0
  private scanned = false
  private msg = ''
  private msgColor: string = config.palette.fg
  private msgT = 0
  private off = document.createElement('canvas')

  constructor() {
    this.restart()
  }

  enter(): void {
    juice.reset()
    particles.clear()
  }

  private restart(): void {
    const D = config.delivery
    this.level = loadLevel()
    this.courier = makePlatformBody(this.level.courier.x, this.level.courier.y, D.courier.w, D.courier.h)
    this.artifact = makeArtifact(this.level.artifact.x, this.level.artifact.y)
    this.facing = 1
    this.state = 'play'
    this.endT = this.scanT = this.msgT = 0
    this.scanned = false
    this.msg = ''
  }

  update(dt: number): void {
    this.msgT = Math.max(0, this.msgT - dt)
    if (this.state !== 'play') {
      this.endT += dt
      if (input.wasPressed('Enter', 'KeyR')) this.restart()
      return
    }
    if (input.wasPressed('KeyR')) {
      this.restart()
      return
    }

    const dir = moveX()
    if (dir) this.facing = Math.sign(dir)
    stepPlatformer(this.courier, this.level.map, {
      x: dir,
      jumpPressed: input.wasPressed('Space', 'KeyW', 'ArrowUp'),
      jumpHeld: input.isDown('Space', 'KeyW', 'ArrowUp'),
    }, DEFAULT_TUNING, dt)

    const a = this.artifact
    if (input.wasPressed('KeyE')) {
      if (a.held) {
        release(a, this.courier, this.level.map)
        audio.sfx('pickup', 0.8)
      } else if (canPickUp(a, this.courier)) {
        a.held = true
        audio.sfx('pickup')
      }
    }

    if (a.held) {
      holdAt(a, this.courier, this.facing)
    } else {
      const add = stepArtifact(a, this.level.map, dt)
      if (add > 0) audio.sfx('hit', 1.3 - add / 100)
      if (a.damage >= 100) {
        this.end('failed', config.delivery.texts.shattered, config.palette.danger)
        return
      }
    }
    this.updateReceiver(dt)
  }

  /** Artefak di zona dan tidak dipegang selama scanTime -> scan sekali. */
  private updateReceiver(dt: number): void {
    const a = this.artifact
    const c = centerOf(a.body)
    if (a.held || !inZone(this.level.receiver, c.x, c.y)) {
      this.scanT = 0
      this.scanned = false
      return
    }
    if (this.scanned) return
    this.scanT += dt
    if (this.scanT < config.delivery.scanTime) return
    this.scanned = true
    this.scanT = 0
    const { accept, texts } = config.delivery
    if (a.damage < accept.min) this.reject(texts.tooIntact)
    else if (a.damage > accept.max) this.reject(texts.tooDamaged)
    else this.end('won', texts.accepted, config.palette.accent)
  }

  private reject(text: string): void {
    this.say(text, config.palette.danger)
    audio.sfx('hurt', 1.2)
  }

  private end(state: State, text: string, color: string): void {
    this.state = state
    this.endT = 0
    this.say(text, color)
    audio.sfx(state === 'won' ? 'levelup' : 'hurt', state === 'won' ? 1 : 0.7)
  }

  private say(text: string, color: string): void {
    this.msg = text
    this.msgColor = color
    this.msgT = this.state === 'play' ? 2.5 : Infinity
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h } = config.view
    const tier = config.delivery.lowSpec.find((t) => this.artifact.damage >= t.min) ?? config.delivery.lowSpec[0]
    if (this.off.width !== tier.w || this.off.height !== tier.h) {
      this.off.width = tier.w
      this.off.height = tier.h
    }
    const g = this.off.getContext('2d')
    if (g) {
      g.setTransform(tier.w / w, 0, 0, tier.h / h, 0, 0)
      this.renderWorld(g)
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(this.off, 0, 0, w, h)
      ctx.restore()
    }
    this.renderHud(ctx)
  }

  private renderWorld(g: CanvasRenderingContext2D): void {
    const p = config.palette
    const D = config.delivery
    g.fillStyle = p.bg
    g.fillRect(0, 0, config.view.w, config.view.h)
    drawLevel(g, this.level)

    const showMsg = this.msgT > 0
    const light = this.scanT > 0 ? D.colors.glass : showMsg ? this.msgColor : p.dim
    drawReceiver(g, this.level.receiver, this.scanT / D.scanTime, light)

    drawCourier(g, this.courier, this.facing)
    if (this.state !== 'failed') drawArtifact(g, this.artifact)
  }

  private renderHud(ctx: CanvasRenderingContext2D): void {
    const p = config.palette
    const { texts } = config.delivery
    const { w, h } = config.view
    drawDamageMeter(ctx, this.artifact.damage, 24, 48)
    if (this.scanT > 0) ui.text(ctx, texts.scanning, 24, 98, { size: 16, color: config.delivery.colors.glass })
    else if (this.msgT > 0 && this.state === 'play') ui.text(ctx, this.msg, 24, 98, { size: 16, weight: 'bold', color: this.msgColor })

    ui.text(ctx, texts.hint, w / 2, h - 14, { size: 12, color: p.dim, align: 'center' })

    if (this.state === 'play') return
    const alpha = Math.min(1, this.endT * 3)
    ctx.fillStyle = `rgba(5, 6, 10, ${0.55 * alpha})`
    ctx.fillRect(0, 0, w, h)
    const won = this.state === 'won'
    ui.text(ctx, won ? texts.win : texts.fail, w / 2, h / 2 - 10, {
      size: 52, weight: 'bold', color: this.msgColor, align: 'center', shadow: this.msgColor, alpha,
    })
    ui.text(ctx, texts.retry, w / 2, h / 2 + 40, { size: 16, color: p.fg, align: 'center', alpha })
  }
}
