import { config } from '../config'
import { input } from '../core/input'
import { scenes } from '../core/scene'
import type { Scene } from '../core/scene'
import { audio } from '../systems/audio'
import { draw } from '../systems/draw'
import { juice } from '../systems/juice'
import { modifiers } from '../systems/modifiers'
import { particles } from '../systems/particles'
import { centerOf, DEFAULT_TUNING, makePlatformBody, stepPlatformer } from '../systems/platformer'
import type { PlatformBody, PlatformTuning } from '../systems/platformer'
import { drawSprite, frameAt, makeFrames } from '../systems/sprite'
import type { Sprite } from '../systems/sprite'
import { charAt, drawTiles, parseLevel } from '../systems/tilemap'
import type { Point, TileMap } from '../systems/tilemap'
import { ui } from '../systems/ui'
import { MenuScene } from './menu'

const SCALE = 3

/**
 * Demo jalur puzzle-platformer: level ASCII, sprite ASCII, kontroler
 * platformer, gravitasi bisa dibalik (G). Ganti `config.platform` untuk level baru.
 */
export class PlatformScene implements Scene {
  private map: TileMap
  private body: PlatformBody
  private spawn: Point
  private coins: Point[]
  private door: Point | null
  private tune: PlatformTuning = { ...DEFAULT_TUNING }
  private idle: Sprite[]
  private run: Sprite[]
  private coin: Sprite[]
  private got = 0
  private total = 0
  private time = 0
  private facing = 1
  private won = 0

  constructor() {
    const P = config.platform
    this.map = parseLevel(P.level, P.tile, '#', '^')
    this.spawn = this.map.spawns.P?.[0] ?? { x: 60, y: 60 }
    this.coins = [...(this.map.spawns.c ?? [])]
    this.total = this.coins.length
    this.door = this.map.spawns.X?.[0] ?? null
    this.body = makePlatformBody(this.spawn.x, this.spawn.y, 18, 22)
    const pal: Record<string, string> = {}
    for (const [ch, key] of Object.entries(P.sprites.palette)) pal[ch] = config.palette[key]
    this.idle = makeFrames(P.sprites.idle, pal)
    this.run = makeFrames(P.sprites.run, pal)
    this.coin = makeFrames(P.sprites.coin, pal)
  }

  enter(): void {
    juice.reset()
    particles.clear()
  }

  update(dt: number): void {
    this.time += dt
    if (input.wasPressed('Escape')) {
      scenes.fadeTo(new MenuScene())
      return
    }
    if (this.won > 0) {
      this.won += dt
      return
    }
    if (input.wasPressed('KeyG')) this.flipGravity()

    const left = input.isDown('KeyA', 'ArrowLeft') ? 1 : 0
    const right = input.isDown('KeyD', 'ArrowRight') ? 1 : 0
    const dir = (right - left) * (modifiers.invertControls ? -1 : 1)
    if (dir) this.facing = dir
    const wasGround = this.body.onGround
    const jumped = stepPlatformer(this.body, this.map, {
      x: dir,
      jumpPressed: input.wasPressed('KeyW', 'ArrowUp', 'Space'),
      jumpHeld: input.isDown('KeyW', 'ArrowUp', 'Space'),
    }, this.tune, dt)

    const c = centerOf(this.body)
    if (jumped) {
      audio.sfx('jump')
      particles.burst({ x: c.x, y: c.y + 11 * Math.sign(this.tune.gravity), count: 6, color: config.palette.fg, speed: 90, life: 0.25, size: 2 })
    }
    if (!wasGround && this.body.onGround) juice.shake(1.5)

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const k = this.coins[i]!
      if (Math.abs(k.x - c.x) < 18 && Math.abs(k.y - c.y) < 20) {
        this.coins.splice(i, 1)
        this.got++
        audio.sfx('coin')
        particles.burst({ x: k.x, y: k.y, count: 10, color: config.palette.good, speed: 140, life: 0.35, size: 2 })
      }
    }
    if (charAt(this.map, c.x, c.y) === '^') this.die()
    if (this.door && Math.abs(this.door.x - c.x) < 18 && Math.abs(this.door.y - c.y) < 22) {
      this.won = 0.001
      audio.sfx('levelup')
      juice.flash(config.palette.accent, 0.3, 0.3)
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const p = config.palette
    const s = this.map.size
    ctx.fillStyle = p.bg
    ctx.fillRect(0, 0, config.view.w, config.view.h)

    drawTiles(ctx, this.map, (g, ch, x, y) => {
      if (ch === '^') {
        g.fillStyle = p.danger
        g.beginPath()
        for (let i = 0; i < 3; i++) {
          g.moveTo(x + (i * s) / 3, y + s)
          g.lineTo(x + ((i + 0.5) * s) / 3, y + s * 0.45)
          g.lineTo(x + ((i + 1) * s) / 3, y + s)
        }
        g.fill()
        return
      }
      g.fillStyle = p.grid
      g.fillRect(x, y, s, s)
      g.fillStyle = p.accent2
      g.fillRect(x, y, s, 2)
    })

    for (const k of this.coins) {
      draw.glow(ctx, k.x, k.y, 16, p.good, 0.5)
      drawSprite(ctx, frameAt(this.coin, this.time), k.x, k.y + Math.sin(this.time * 4 + k.x) * 2, { scale: SCALE })
    }
    if (this.door) {
      draw.glow(ctx, this.door.x, this.door.y, 40, p.accent, 0.5 + Math.sin(this.time * 3) * 0.2)
      draw.ring(ctx, this.door.x, this.door.y, 14, p.accent, 3)
    }

    const c = centerOf(this.body)
    const moving = Math.abs(this.body.vx) > 20 && this.body.onGround
    const frames = moving ? this.run : this.idle
    draw.glow(ctx, c.x, c.y, 34, p.accent, 0.35)
    drawSprite(ctx, frameAt(frames, this.time, moving ? 12 : 3), c.x, c.y, {
      scale: SCALE, flipX: this.facing < 0, flipY: this.tune.gravity < 0,
    })
    particles.render(ctx)

    ui.text(ctx, `${config.texts.coins} ${this.got}/${this.total}`, 24, 30, { size: 16, weight: 'bold', color: p.good })
    ui.text(ctx, config.texts.platformHint, config.view.w / 2, config.view.h - 14, { size: 11, color: p.dim, align: 'center' })
    if (this.won > 0) {
      ui.text(ctx, config.texts.levelClear, config.view.w / 2, config.view.h / 2, {
        size: 44, weight: 'bold', color: p.accent, align: 'center', shadow: p.accent, alpha: Math.min(1, this.won * 3),
      })
    }
  }

  private flipGravity(): void {
    this.tune.gravity = -this.tune.gravity
    this.body.onGround = false
    audio.sfx('twist', 1.5)
    juice.flash(config.palette.accent2, 0.15, 0.2)
  }

  private die(): void {
    audio.sfx('hurt')
    juice.shake(10)
    juice.flash(config.palette.danger, 0.25, 0.35)
    const c = centerOf(this.body)
    particles.burst({ x: c.x, y: c.y, count: 24, color: config.palette.danger, speed: 220, life: 0.5, size: 2.5 })
    this.body = makePlatformBody(this.spawn.x, this.spawn.y, 18, 22)
    this.tune.gravity = Math.abs(this.tune.gravity)
  }
}
