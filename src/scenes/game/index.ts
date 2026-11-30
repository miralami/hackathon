import { config } from '../../config'
import type { PlayerStats } from '../../config'
import { events } from '../../core/events'
import { input } from '../../core/input'
import { scenes } from '../../core/scene'
import type { Scene } from '../../core/scene'
import { getHighScore } from '../../core/storage'
import { makeBody } from '../../entities/entity'
import type { Body } from '../../entities/entity'
import { audio } from '../../systems/audio'
import { juice } from '../../systems/juice'
import { modifiers, moveX, moveY, worldColors } from '../../systems/modifiers'
import { particles } from '../../systems/particles'
import { RECORD_HZ, recorder } from '../../systems/recorder'
import { resources } from '../../systems/resources'
import { UpgradeDeck } from '../../systems/upgrades'
import { warpGrid } from '../../systems/warpgrid'
import { GameOverScene } from '../gameover'
import { UpgradeScene } from '../upgrade'
import { beginDeath, updateBullets } from './combat'
import type { Afterimage, Bullet, Enemy, EnemyBullet, Gem, GameCtx, TwistState } from './context'
import { handleDebugKeys, spawnSatellites, updateGhost, updateSatellites } from './demo'
import { updateEnemies, updateEnemyBullets } from './enemies'
import { drawHint, drawHud } from './hud'
import { updateOrbiters, updatePlayer, updateShooting } from './player'
import { startWave, updateCombo, updateGems, updateTwist, updateWaves, xpForLevel } from './progress'
import { drawBoss, drawBullets, drawDemo, drawEnemies, drawGems, drawHitboxes, drawPlayer } from './render'

/**
 * Scene contoh "arena survival": gelombang musuh, bos, XP + kartu upgrade,
 * dash, combo. Juga membuktikan semua modifier tema (tombol 1..5).
 * Ganti/hapus file di folder ini saat tema keluar; engine tidak bergantung padanya.
 */
export class GameScene implements Scene, GameCtx {
  player: Body = makeBody(0, 0, config.player.radius)
  stats: PlayerStats = { ...config.player }
  deck = new UpgradeDeck(config.upgrades)
  satellites: Body[] = []
  bullets: Bullet[] = []
  enemyBullets: EnemyBullet[] = []
  enemies: Enemy[] = []
  gems: Gem[] = []
  afterimages: Afterimage[] = []
  aim = { x: 0, y: 0 }
  facing = 0
  ghost: { x: number; y: number } | null = null

  score = 0
  best: number = getHighScore()
  invuln = 0
  fireCd = 0
  dashLeft = 0
  dashCd = 0
  dashDir = { x: 1, y: 0 }
  orbitAngle = 0
  xp = 0
  xpNext = xpForLevel(1)
  level = 1
  pendingLevels = 0
  combo = 0
  comboTimer = 0
  mult = 1
  wave = 0
  waveTime = 0
  spawnTimer = 1
  spawnDelay: number = config.waves.spawnDelay
  bossAlive = false
  banner = { text: '', color: '', life: 0 }
  dying = 0
  time = 0
  twist: TwistState = 'ready'
  twistLeft = 0
  ghostT = 0
  forcedOver = false

  private showHitboxes = false
  private offEmpty: (() => void) | null = null

  constructor() {
    this.reset()
  }

  enter(): void {
    audio.startMusic()
    this.offEmpty ??= events.on('resource:empty', ({ name }) => {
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
    if (handleDebugKeys(this)) this.showHitboxes = !this.showHitboxes
    resources.tick(dt)

    if (this.dying > 0) {
      this.dying -= dt
      updateEnemies(this, dt)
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
    updateWaves(this, dt)
    updateEnemies(this, dt)
    updateEnemyBullets(this, dt)
    updateBullets(this, dt)
    updateOrbiters(this, dt)
    updateSatellites(this, dt)
    updateGems(this, dt)
    updateCombo(this, dt)
    updateGhost(this, dt)
    this.captureFrame()

    if (this.pendingLevels > 0) this.openUpgrade()
  }

  render(ctx: CanvasRenderingContext2D): void {
    const colors = worldColors(config.palette)
    ctx.fillStyle = colors.bg
    ctx.fillRect(0, 0, config.view.w, config.view.h)
    if (config.fx.warpGrid) warpGrid.render(ctx, colors.grid, 0.9)

    drawGems(ctx, this)
    drawDemo(ctx, this)
    drawEnemies(ctx, this)
    drawBullets(ctx, this)
    drawPlayer(ctx, this)
    particles.render(ctx)
    if (this.showHitboxes) drawHitboxes(ctx, this)

    drawBoss(ctx, this)
    drawHud(ctx, this, colors)
    drawHint(ctx, this.time)
  }

  private openUpgrade(): void {
    const choices = this.deck.draft(3)
    if (choices.length === 0) {
      this.pendingLevels = 0
      return
    }
    this.pendingLevels--
    scenes.push(
      new UpgradeScene(choices, (def) => {
        this.deck.pick(def, this.stats)
        this.stats.hp = Math.min(this.stats.hp, this.stats.maxHp)
        resources.define('lives', this.stats.hp, Math.max(1, this.stats.maxHp))
        juice.text(this.player.x, this.player.y - 30, def.name, config.palette.accent)
      }),
    )
  }

  private reset(): void {
    const { w, h } = config.view
    this.player = makeBody(w / 2, h / 2, config.player.radius)
    this.aim = { x: w / 2 + 120, y: h / 2 }

    modifiers.invertControls = config.debug.invertControls
    modifiers.oneLife = config.debug.oneLife
    modifiers.worldFlip = config.debug.worldFlip
    modifiers.ghost = config.debug.ghost
    modifiers.link = config.debug.link
    modifiers.timeLimit = config.debug.timeLimit

    this.stats = { ...config.player }
    if (modifiers.oneLife) this.stats.hp = this.stats.maxHp = 1
    resources.define('lives', this.stats.hp, Math.max(1, this.stats.maxHp))
    resources.define('bullets', 0, 9999)
    const limit = modifiers.timeLimit
    resources.define('time', limit > 0 ? limit : 0, Math.max(1, limit), limit > 0)

    recorder.clear()
    recorder.start(RECORD_HZ * 10)
    spawnSatellites(this)
    juice.reset()
    particles.clear()
    warpGrid.reset()
    startWave(this, 1)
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

  private isDead(): boolean {
    if (this.forcedOver || this.stats.hp <= 0) return true
    return modifiers.timeLimit > 0 && resources.get('time') <= 0
  }

  private finish(): void {
    // High score disimpan oleh GameOverScene.enter() supaya "REKOR BARU" akurat.
    scenes.fadeTo(new GameOverScene(this.score), 0.35)
  }
}
