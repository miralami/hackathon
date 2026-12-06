import { config } from '../../config'
import { events } from '../../core/events'
import { input } from '../../core/input'
import { scenes } from '../../core/scene'
import type { Scene } from '../../core/scene'
import { juice } from '../../systems/juice'
import { particles } from '../../systems/particles'
import { centerOf, makePlatformBody, stepPlatformer } from '../../systems/platformer'
import type { PlatformBody } from '../../systems/platformer'
import { MenuScene } from '../menu'
import { PauseScene } from '../pause'
import { abilityTuning, makeAbilities, stepAbilities, unlockAbilities } from './abilities'
import type { AbilityState } from './abilities'
import { bindArt } from './art'
import { before, getArtifactState, launching, makeRelic, outOfView, placeAt, relicShort, restingSpawn, slamShatters, stepRelic } from './artifact'
import type { Relic } from './artifact'
import { bindEffects } from './effects'
import { spawnEnemies, stepEnemies } from './enemies'
import { makeEcho, stepEcho } from './echo'
import { drainCues } from './spirits'
import { ownedShards, stepThrow } from './throw'
import type { LooseShard } from './throw'
import type { Enemy } from './enemies'
import { drawHud } from './hud'
import { drawAbilityHud } from './abilityHud'
import { levelCount, loadLevel } from './level'
import type { DeliveryLevel } from './level'
import { makeReceiver, resultText, showResult, stepReceiver } from './receiver'
import type { ReceiverResult, ReceiverState } from './receiver'
import { WorldRenderer } from './render'
import { clearLevel, endingOf, enterLevel, makeRun } from './run'
import type { RunState } from './run'
import { drawScreen } from './screens'
import { findSockets, openSocket, socketNear } from './seals'
import type { Socket } from './seals'
import { InputLag, readMoveInput } from './lag'
import { bindProgress } from './progress'
import { bindSounds } from './sounds'
import { sprintTuning, stepJostle } from './sprint'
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
  relic: Relic = makeRelic()
  artifactState: ArtifactState = 'PRISTINE'
  receiver!: ReceiverState
  phase: Phase = 'intro'
  phaseT = 0
  time = 0
  failReason = ''
  sockets: Socket[] = []
  warning = false
  enough = false
  nearSocket: Socket | null = null
  abilities: AbilityState = makeAbilities(false)
  enemies: Enemy[] = []
  echo = makeEcho()
  /** Kepingan yang dilempar (F) dan belum dipungut lagi. */
  loose: LooseShard[] = []
  run: RunState
  private world = new WorldRenderer()
  private unbind: Array<() => void> = []
  /** Jarak tempuh di tanah sejak langkah terakhir (px), untuk suara langkah. */
  private stepDist = 0
  /** CRITICAL = input gerak tertunda (retak mengubah aturan, lag.ts). */
  private lag = new InputLag()

  /** counted: run dihitung untuk scar/ending bila dimulai dari L1 (PLAY, atau L1 di Level Select). */
  constructor(levelIndex = 0, counted = levelIndex === 0) {
    this.run = makeRun(counted)
    this.load(levelIndex)
  }

  get shards(): number { return this.relic.shards }
  get wasted(): number { return this.relic.wasted }

  enter(): void {
    juice.reset()
    particles.clear()
    this.unbind = [bindSounds(), bindEffects(), bindArt(), bindProgress()]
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
    this.courier = makePlatformBody(cs.x, cs.y, D.courier.w, D.courier.h)
    this.receiver = makeReceiver(this.level.receiver)
    this.sockets = findSockets(this.level.map)
    this.abilities = makeAbilities(def.abilities)
    this.enemies = spawnEnemies(this.level.map, def.enemies)
    this.echo = makeEcho()
    this.loose = []
    // Scar dari level sebelumnya = damage awal relik (bukan terbuang); R mengulang dengan scar yang sama.
    this.relic = { ...makeRelic(), damage: enterLevel(this.run, this.sockets.length, def.enemies) }
    this.artifactState = getArtifactState(this.relic.damage)
    this.warning = false
    this.nearSocket = null
    this.lag = new InputLag()
    this.facing = 1
    this.time = 0
    this.failReason = ''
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
    if (input.wasPressed('Escape', 'KeyP')) {
      scenes.push(new PauseScene(() => this.start(this.levelIndex, false)))
      return
    }
    const confirm = input.wasPressed('Enter', 'Space', 'KeyE') || input.mousePressed
    const D = config.delivery
    const p = this.phase
    if (p === 'play') return this.updatePlay(dt)
    if (p === 'intro' && (confirm || this.phaseT >= D.introTime)) this.setPhase('play')
    else if (p === 'shatter' && this.phaseT >= D.shatterFreeze) this.setPhase('fail')
    // Layar hasil: klik di mana saja, Enter, atau Space. Diterima setelah jeda singkat supaya lompatan/klik yang
    // masih ditekan saat level selesai tidak langsung melewati layar.
    const ready = confirm && this.phaseT >= (p === 'ending' ? D.endingDelay : D.screenDelay)
    if (p === 'clear' && input.wasPressed('KeyR')) this.start(this.levelIndex, false)
    else if (p === 'clear' && ready) this.next()
    else if (p === 'fail' && (ready || input.wasPressed('KeyR'))) this.start(this.levelIndex, false)
    else if (p === 'ending' && ready) scenes.fadeTo(new MenuScene())
  }

  /** Lanjut dari layar clear: waste level ini masuk run (sekali, walau sempat ulang dengan R), lalu level/ending. */
  private next(): void {
    const slams = this.relic.shards + this.sockets.filter((s) => s.filled).length
    events.emit('run:scar', { scar: clearLevel(this.run, this.relic.damage, slams), waste: this.run.waste })
    if (this.levelIndex + 1 < this.levelCount) return this.start(this.levelIndex + 1, true)
    this.run.ending = this.run.counted ? endingOf(this.run.waste) : null
    this.setPhase('ending')
  }

  private updatePlay(dt: number): void {
    this.time += dt
    if (input.wasPressed('KeyR')) {
      this.start(this.levelIndex, false)
      return
    }
    const b = this.courier
    const act = stepAbilities(this.abilities, b, readMoveInput(this.lag, this.relic.damage, dt), this.facing, dt)
    const inp = act.input
    const dir = inp.x
    if (dir) this.facing = Math.sign(dir)
    const prev = before(b)
    const sprinting = inp.sprint
    const jumped = stepPlatformer(b, this.level.map, {
      x: dir,
      jumpPressed: inp.jumpPressed,
      jumpHeld: inp.jumpHeld || launching(this.relic, b),
    }, abilityTuning(this.abilities, sprintTuning(sprinting && b.onGround)), dt)
    const feet = { x: b.x + b.w / 2, y: b.y + b.h }
    if (jumped) events.emit('courier:jump', feet)
    if (act.used) events.emit('ability:use', { id: act.used, ...feet })
    this.stepDist = b.onGround ? this.stepDist + Math.abs(b.vx) * dt : 0
    if (this.stepDist >= 34) { this.stepDist = 0; events.emit('courier:step', feet) }

    const counts = this.sockets.length > 0
    const hit = stepRelic(this.relic, b, this.level.map, prev, dt, counts) ?? stepJostle(this.relic, b, sprinting, dt, counts)
    // Banting = 'shard:gain' saja (bukan retak tidak sengaja), supaya efek/suara bisa membedakan.
    const ev = { damage: this.relic.damage, x: hit?.x ?? 0, y: hit?.y ?? 0 }
    if (hit?.kind === 'slam') events.emit('shard:gain', { ...ev, shards: this.relic.shards })
    else if (hit) events.emit('artifact:impact', { ...ev, speed: hit.speed, add: hit.add, kind: hit.kind, wasted: counts })
    const foe = stepEnemies(this.enemies, this.level.map, b, this.relic, this.abilities.dashT > 0, dt)
    if (foe?.type === 'hit') events.emit('enemy:hit', foe)
    else if (foe) events.emit('enemy:kill', foe)
    const echo = stepEcho(this.echo, this.levelIndex, this.relic.wasted, this.enemies, this.level.map, b, dt)
    if (echo) events.emit('enemy:echo', { x: echo.x + echo.w / 2, y: echo.y + echo.h / 2, count: this.echo.spawned })
    const thr = stepThrow(this.loose, this.relic, b, this.facing, input.wasPressed('KeyF'), this.level.map, this.enemies, dt)
    for (const c of drainCues()) events.emit('enemy:cue', c)
    if (thr.thrown) events.emit('shard:throw', thr.thrown)
    if (thr.landed) events.emit('shard:land', thr.landed)
    for (const e of thr.kills) events.emit('enemy:kill', { kind: e.kind, x: e.x + e.w / 2, y: e.y + e.h / 2 })
    if (thr.picked) events.emit('shard:pickup', { shards: this.relic.shards, ...thr.picked })
    for (const id of unlockAbilities(this.abilities, this.relic.damage)) events.emit('ability:unlock', { id })

    const c = centerOf(b)
    this.nearSocket = socketNear(this.sockets, c.x, c.y, config.delivery.socketRange)
    if (input.wasPressed('KeyE') && this.nearSocket && this.relic.shards > 0) this.placeShard(this.nearSocket)

    // Keluar layar = kembali ke spawn (damage, kepingan, dan soket tetap), supaya tidak ada softlock.
    const cs = restingSpawn(this.level.courier, b.h)
    if (outOfView(b)) placeAt(b, cs.x, cs.y)
    this.syncState()
    if (this.artifactState === 'SHATTERED') return this.finish('shattered')
    this.checkWarning()

    const prevScan = this.receiver.scanT
    const result = stepReceiver(this.receiver, b, this.relic.damage, dt)
    const z = this.receiver.zone
    if (prevScan === 0 && this.receiver.scanT > 0) events.emit('receiver:scan', { x: z.x + z.w / 2, y: z.y })
    if (result) this.finish(result)
  }

  /** Pasang satu kepingan di soket: buka jembatan/segel miliknya. */
  private placeShard(s: Socket): void {
    this.relic.shards--
    openSocket(this.level.map, s, this.sockets, this.courier)
    events.emit('shard:place', { socket: s.id, x: s.x, y: s.y })
    events.emit('seal:open', { socket: s.id })
  }

  private checkWarning(): void {
    const empty = this.sockets.filter((s) => !s.filled).length
    // Kepingan yang tergeletak (dilempar) tetap milik kurir: tidak memicu peringatan.
    const owned = { ...this.relic, shards: ownedShards(this.relic, this.loose) }
    const short = relicShort(owned, empty)
    if (short && !this.warning) events.emit('relic:warning', { reason: this.sockets.length ? config.delivery.texts.noRelic : config.delivery.texts.tooCracked })
    this.warning = short
    this.enough = slamShatters(owned, empty)
  }

  private syncState(): void {
    const s = getArtifactState(this.relic.damage)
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
      events.emit('level:clear', { index: this.levelIndex, wasted: this.wasted })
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
    drawAbilityHud(ctx, this)
    drawScreen(ctx, this)
  }
}
