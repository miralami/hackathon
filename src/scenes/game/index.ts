import { config } from '../../config'
import { events } from '../../core/events'
import { input } from '../../core/input'
import { scenes } from '../../core/scene'
import type { Scene } from '../../core/scene'
import { getHighScore } from '../../core/storage'
import { drawCircle, makeBody } from '../../entities/entity'
import type { Body } from '../../entities/entity'
import { audio } from '../../systems/audio'
import { juice } from '../../systems/juice'
import { modifiers, moveX, moveY, toggleModifier, worldColors } from '../../systems/modifiers'
import { particles } from '../../systems/particles'
import { RECORD_HZ, recorder } from '../../systems/recorder'
import { resources } from '../../systems/resources'
import { GameOverScene } from '../gameover'
import type { Bullet, Enemy, GameCtx, TwistState } from './context'
import { spawnSatellites, updateGhost, updateSatellites } from './demo'
import {
  drawEnemies,
  drawGhost,
  drawGrid,
  drawHint,
  drawHud,
  drawPlayer,
  drawSatellites,
} from './hud'
import { updatePlayer, updateShooting } from './player'
import { beginDeath, updateBullets, updateEnemies, updateTwist } from './world'

/**
 * Scene contoh: membuktikan loop, input, collision, partikel, audio, juice,
 * UI, storage, event bus, dan semua modifier bekerja bersama.
 */
export class GameScene implements Scene, GameCtx {
  player: Body = makeBody(0, 0, config.player.radius)
  satellites: Body[] = []
  bullets: Bullet[] = []
  enemies: Enemy[] = []
  aim = { x: 0, y: 0 }
  ghost: { x: number; y: number } | null = null

  score = 0
  best: number = getHighScore()
  hp: number = config.player.hp
  invuln = 0
  fireCd = 0
  spawnTimer = 0
  spawnDelay: number = config.enemy.spawnDelay
  dying = 0
  time = 0
  twist: TwistState = 'ready'
  twistLeft = 0
  ghostT = 0
  forcedOver = false

  private offEmpty: (() => void) | null = null

  constructor() {
    this.reset()
  }

  enter(): void {
    audio.startMusic()
    this.offEmpty = events.on('resource:empty', ({ name }) => {
      if (name === 'time' || name === 'lives') this.forcedOver = true
    })
  }

  exit(): void {
    this.offEmpty?.()
    this.offEmpty = null
    recorder.stop()
  }

  update(dt: number): void {
    this.time += dt
    this.debugKeys()
    resources.tick(dt)

    if (this.dying > 0) {
      this.dying -= dt
      if (this.dying <= 0) this.finish()
      return
    }
    if (this.isDead()) {
      beginDeath(this)
      return
    }

    updatePlayer(this, dt)
    updateShooting(this, dt)
    updateTwist(this, dt)
    updateEnemies(this, dt)
    updateBullets(this, dt)
    updateSatellites(this, dt)
    updateGhost(this, dt)
    this.captureFrame()
  }

  render(ctx: CanvasRenderingContext2D): void {
    const colors = worldColors(config.palette)
    const p = config.palette

    ctx.fillStyle = colors.bg
    ctx.fillRect(0, 0, config.view.w, config.view.h)
    drawGrid(ctx, colors.grid)

    if (modifiers.ghost && this.ghost) drawGhost(ctx, this.ghost)
    if (modifiers.link) drawSatellites(ctx, this)

    for (const b of this.bullets) drawCircle(ctx, b.x, b.y, b.r, p.accent, p.accent, 12)
    drawEnemies(ctx, this)
    if (this.player.alive) drawPlayer(ctx, this, colors)

    particles.render(ctx)
    drawHud(ctx, this, colors)
    drawHint(ctx, this.time)
  }

  private reset(): void {
    const { w, h } = config.view
    this.player = makeBody(w / 2, h / 2, config.player.radius)
    this.aim = { x: w / 2 + 120, y: h / 2 }
    this.bullets.length = 0
    this.enemies.length = 0
    this.score = 0
    this.invuln = 0
    this.fireCd = 0
    this.spawnTimer = config.enemy.spawnDelay
    this.spawnDelay = config.enemy.spawnDelay
    this.dying = 0
    this.time = 0
    this.twist = 'ready'
    this.twistLeft = 0
    this.ghostT = 0
    this.ghost = null
    this.forcedOver = false

    modifiers.invertControls = config.debug.invertControls
    modifiers.oneLife = config.debug.oneLife
    modifiers.worldFlip = config.debug.worldFlip
    modifiers.ghost = config.debug.ghost
    modifiers.link = config.debug.link
    modifiers.timeLimit = config.debug.timeLimit

    this.hp = modifiers.oneLife ? 1 : config.player.hp
    resources.define('lives', this.hp, Math.max(1, config.player.hp))
    resources.define('bullets', 0, 9999)
    const limit = modifiers.timeLimit
    resources.define('time', limit > 0 ? limit : 0, Math.max(1, limit), limit > 0)

    recorder.clear()
    recorder.start(RECORD_HZ * 10)
    spawnSatellites(this)
    juice.reset()
    particles.clear()
  }

  private captureFrame(): void {
    recorder.capture({
      ax: moveX(),
      ay: moveY(),
      aimX: this.aim.x,
      aimY: this.aim.y,
      fire: input.mouseDown || input.isDown('Space'),
      x: this.player.x,
      y: this.player.y,
    })
  }

  private debugKeys(): void {
    if (input.wasPressed('Digit1')) {
      toggleModifier('invertControls')
      audio.sfx('ui')
    }
    if (input.wasPressed('Digit2')) {
      toggleModifier('oneLife')
      this.hp = modifiers.oneLife ? 1 : config.player.hp
      resources.set('lives', this.hp)
      audio.sfx('ui')
    }
    if (input.wasPressed('Digit3')) {
      toggleModifier('worldFlip')
      audio.sfx('ui')
    }
    if (input.wasPressed('Digit4')) {
      toggleModifier('ghost')
      this.ghostT = 0
      audio.sfx('ui')
    }
    if (input.wasPressed('Digit5')) {
      toggleModifier('link')
      if (modifiers.link) spawnSatellites(this)
      audio.sfx('ui')
    }
  }

  private isDead(): boolean {
    if (this.forcedOver || this.hp <= 0) return true
    return modifiers.timeLimit > 0 && resources.get('time') <= 0
  }

  private finish(): void {
    // High score disimpan oleh GameOverScene.enter() supaya "REKOR BARU" akurat.
    scenes.replace(new GameOverScene(this.score))
  }
}
