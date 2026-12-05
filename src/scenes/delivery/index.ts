import { config } from '../../config'
import { events } from '../../core/events'
import { input } from '../../core/input'
import { scenes } from '../../core/scene'
import type { Scene } from '../../core/scene'
import { juice } from '../../systems/juice'
import { moveX } from '../../systems/modifiers'
import { particles } from '../../systems/particles'
import { centerOf, DEFAULT_TUNING, makePlatformBody, stepPlatformer } from '../../systems/platformer'
import type { PlatformBody, PlatformTuning } from '../../systems/platformer'
import { MenuScene } from '../menu'
import { canPickUp, getArtifactState, holdAt, makeArtifact, outOfView, placeAt, release, restingSpawn, stepArtifact } from './artifact'
import type { Artifact } from './artifact'
import { bindEffects } from './effects'
import { drawHud } from './hud'
import { levelCount, loadLevel } from './level'
import type { DeliveryLevel } from './level'
import { makeReceiver, resultText, showResult, stepReceiver } from './receiver'
import type { ReceiverResult, ReceiverState } from './receiver'
import { WorldRenderer } from './render'
import { drawScreen } from './screens'
import { findSockets, openSocket, socketNear } from './seals'
import type { Socket } from './seals'
import { bindSounds } from './sounds'
import type { ArtifactState, DeliveryView, Phase } from './types'

/** Pemilik: Lead (#1). State + input + alur level + event; dibaca render/hud/screens lewat DeliveryView. */
export class DeliveryScene implements Scene, DeliveryView {
  level!: DeliveryLevel
  levelIndex = 0
  levelCount = levelCount()
  levelName = ''
  levelHint = ''
  courier!: PlatformBody
  facing = 1
  artifact!: Artifact
  artifactState: ArtifactState = 'PRISTINE'
  receiver!: ReceiverState
  phase: Phase = 'intro'
  phaseT = 0
  time = 0
  failReason = ''
  shards = 0
  sockets: Socket[] = []
  wasted = 0
  warning = false
  nearSocket: Socket | null = null
  private world = new WorldRenderer()
  private carryTuning: PlatformTuning = {
    ...DEFAULT_TUNING,
    jumpSpeed: DEFAULT_TUNING.jumpSpeed * config.delivery.carry.jumpMul,
  }
  private unbind: Array<() => void> = []

  constructor(levelIndex = 0) {
    this.load(levelIndex)
  }

  enter(): void {
    juice.reset()
    particles.clear()
    this.unbind = [bindSounds(), bindEffects()]
    events.emit('level:start', { index: this.levelIndex, name: this.levelName })
  }

  exit(): void {
    this.unbind.forEach((off) => off())
    this.unbind = []
  }

  /** Muat level (juga dipakai untuk ulang). Tidak memancarkan event. */
  private load(index: number): void {
    const D = config.delivery
    const def = D.levels[index]!
    this.levelIndex = index
    this.levelName = def.name
    this.levelHint = def.hint
    this.level = loadLevel(index)
    const cs = restingSpawn(this.level.courier, D.courier.h)
    const as = restingSpawn(this.level.artifact, D.artifact.size)
    this.courier = makePlatformBody(cs.x, cs.y, D.courier.w, D.courier.h)
    this.artifact = makeArtifact(as.x, as.y)
    this.artifactState = 'PRISTINE'
    this.receiver = makeReceiver(this.level.receiver)
    this.facing = 1
    this.time = 0
    this.failReason = ''
    this.shards = 0
    this.sockets = findSockets(this.level.map)
    this.wasted = 0
    this.warning = false
    this.nearSocket = null
    particles.clear()
  }

  private start(index: number, intro: boolean): void {
    this.load(index)
    this.setPhase(intro ? 'intro' : 'play')
    events.emit('level:start', { index, name: this.levelName })
  }

  private setPhase(phase: Phase): void {
    this.phase = phase
    this.phaseT = 0
  }

  update(dt: number): void {
    this.phaseT += dt
    if (input.wasPressed('Escape')) {
      scenes.fadeTo(new MenuScene())
      return
    }
    const confirm = input.wasPressed('Enter', 'Space', 'KeyE') || input.mousePressed
    switch (this.phase) {
      case 'intro':
        if (confirm || this.phaseT >= config.delivery.introTime) this.setPhase('play')
        return
      case 'shatter':
        if (this.phaseT >= config.delivery.shatterFreeze) this.setPhase('fail')
        return
      case 'clear':
        if (input.wasPressed('Enter')) this.next()
        return
      case 'fail':
        if (input.wasPressed('Enter', 'KeyR')) this.start(this.levelIndex, false)
        return
      case 'ending':
        if (input.wasPressed('Enter')) scenes.fadeTo(new MenuScene())
        return
      case 'play':
        this.updatePlay(dt)
    }
  }

  private next(): void {
    if (this.levelIndex + 1 < this.levelCount) this.start(this.levelIndex + 1, true)
    else this.setPhase('ending')
  }

  private updatePlay(dt: number): void {
    this.time += dt
    if (input.wasPressed('KeyR')) {
      this.start(this.levelIndex, false)
      return
    }
    const a = this.artifact
    const dir = moveX()
    if (dir) this.facing = Math.sign(dir)
    stepPlatformer(this.courier, this.level.map, {
      x: dir,
      jumpPressed: input.wasPressed('Space', 'KeyW', 'ArrowUp'),
      jumpHeld: input.isDown('Space', 'KeyW', 'ArrowUp'),
    }, a.held ? this.carryTuning : DEFAULT_TUNING, dt)

    const cc = centerOf(this.courier)
    this.nearSocket = socketNear(this.sockets, cc.x, cc.y, config.delivery.socketRange)
    if (input.wasPressed('KeyE') && this.nearSocket && this.shards > 0) this.placeShard(this.nearSocket)
    else if (input.wasPressed('KeyE')) {
      if (a.held) {
        release(a, this.courier, this.level.map)
        events.emit('artifact:pickup', { held: false })
      } else if (canPickUp(a, this.courier)) {
        a.held = true
        events.emit('artifact:pickup', { held: true })
      }
    }

    // Keluar layar = kembali ke spawn (damage tetap), supaya tidak ada softlock.
    const cs = restingSpawn(this.level.courier, this.courier.h)
    const as = restingSpawn(this.level.artifact, a.body.h)
    if (outOfView(this.courier)) placeAt(this.courier, cs.x, cs.y)
    if (a.held) holdAt(a, this.courier, this.facing, this.level.map)
    else {
      const hit = stepArtifact(a, this.level.map, dt)
      if (hit) events.emit('artifact:impact', { ...hit, damage: a.damage })
      if (outOfView(a.body)) placeAt(a.body, as.x, as.y)
    }
    this.syncState()
    if (this.artifactState === 'SHATTERED') return this.finish('shattered')

    const prevScan = this.receiver.scanT
    const result = stepReceiver(this.receiver, a, dt)
    const z = this.receiver.zone
    if (prevScan === 0 && this.receiver.scanT > 0) events.emit('receiver:scan', { x: z.x + z.w / 2, y: z.y })
    if (result) this.finish(result)
  }

  /** Pasang satu kepingan di soket: buka jembatan/segel miliknya. */
  private placeShard(s: Socket): void {
    this.shards--
    openSocket(this.level.map, s, this.sockets)
    events.emit('shard:place', { socket: s.id, x: s.x, y: s.y })
    events.emit('seal:open', { socket: s.id })
  }

  private syncState(): void {
    const s = getArtifactState(this.artifact.damage)
    if (s === this.artifactState) return
    events.emit('artifact:state', { from: this.artifactState, to: s })
    this.artifactState = s
  }

  /** Hasil scan atau pecah. Ditolak = tetap main; diterima/pecah = ganti phase. */
  private finish(result: ReceiverResult): void {
    if (result === 'shattered') showResult(this.receiver, result)
    events.emit('receiver:result', { result })
    if (result === 'accepted') {
      this.setPhase('clear')
      events.emit('level:clear', { index: this.levelIndex })
    } else if (result === 'shattered') {
      this.failReason = resultText(result)
      this.setPhase('shatter')
      events.emit('level:fail', { index: this.levelIndex, reason: this.failReason })
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    this.world.render(ctx, this)
    particles.render(ctx)
    drawHud(ctx, this)
    drawScreen(ctx, this)
  }
}
