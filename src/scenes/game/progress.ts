import { config } from '../../config'
import { events } from '../../core/events'
import { input } from '../../core/input'
import { integrate, sweepDead } from '../../entities/entity'
import { audio } from '../../systems/audio'
import { juice } from '../../systems/juice'
import { particles } from '../../systems/particles'
import { postfx } from '../../systems/postfx'
import { warpGrid } from '../../systems/warpgrid'
import type { GameCtx } from './context'
import { pickKind, spawnEnemy } from './enemies'

export function xpForLevel(level: number): number {
  return Math.round(config.xp.base * Math.pow(config.xp.growth, level - 1))
}

/** Gem XP: melayang, ditarik magnet, dikumpulkan. */
export function updateGems(g: GameCtx, dt: number): void {
  const p = g.player
  const magnet = g.stats.magnet
  for (const gem of g.gems) {
    gem.life -= dt
    if (gem.life <= 0) {
      gem.alive = false
      continue
    }
    const dx = p.x - gem.x
    const dy = p.y - gem.y
    const d = Math.hypot(dx, dy) || 1
    if (d < magnet) {
      const pull = 900 * (1 - d / magnet) + 220
      gem.vx += (dx / d) * pull * dt * 4
      gem.vy += (dy / d) * pull * dt * 4
    }
    integrate(gem, dt, 3)
    if (d < p.r + gem.r + 4) {
      gem.alive = false
      collectXp(g, gem.value)
    }
  }
  sweepDead(g.gems)
}

function collectXp(g: GameCtx, value: number): void {
  g.xp += value
  audio.sfx('pickup', 1 + Math.min(g.xp / g.xpNext, 1) * 0.6)
  while (g.xp >= g.xpNext) {
    g.xp -= g.xpNext
    g.level++
    g.xpNext = xpForLevel(g.level)
    g.pendingLevels++
  }
}

/** Kombo naik tiap kill, putus bila tidak ada kill dalam `window` detik. */
export function addKill(g: GameCtx): void {
  g.combo++
  g.comboTimer = config.combo.window
  const mult = Math.min(config.combo.maxMult, 1 + Math.floor(g.combo / config.combo.killsPerStep))
  if (mult > g.mult) {
    g.mult = mult
    juice.text(g.player.x, g.player.y - 30, `x${mult}`, config.palette.good)
    juice.punch(0.02)
  }
}

export function updateCombo(g: GameCtx, dt: number): void {
  if (g.combo === 0) return
  g.comboTimer -= dt
  if (g.comboTimer <= 0) {
    g.combo = 0
    g.mult = 1
  }
}

/** Gelombang: jeda spawn makin rapat; tiap N gelombang ada bos. */
export function updateWaves(g: GameCtx, dt: number): void {
  const W = config.waves
  if (g.banner.life > 0) g.banner.life -= dt

  if (!g.bossAlive) g.waveTime -= dt
  if (g.waveTime <= 0) startWave(g, g.wave + 1)

  g.spawnTimer -= dt
  const cap = g.bossAlive ? Math.floor(W.maxAlive / 3) : W.maxAlive
  if (g.spawnTimer <= 0 && g.enemies.length < cap) {
    spawnEnemy(g, pickKind(g.wave))
    // Kadang datang berkelompok.
    if (Math.random() < Math.min(0.5, g.wave * 0.05)) spawnEnemy(g, pickKind(g.wave))
    g.spawnTimer = g.bossAlive ? g.spawnDelay * 2.5 : g.spawnDelay
  }
}

export function startWave(g: GameCtx, wave: number): void {
  const W = config.waves
  g.wave = wave
  g.waveTime = W.duration
  g.spawnDelay = Math.max(W.spawnDelayMin, W.spawnDelay * Math.pow(W.ramp, wave - 1))

  if (wave % W.bossEvery === 0) {
    g.bossAlive = true
    const { w } = config.view
    spawnEnemy(g, 'boss', w / 2, -60)
    g.banner = { text: config.texts.boss, color: config.palette.danger, life: 2.6 }
    audio.sfx('boss')
    juice.shake(14)
    juice.flash(config.palette.danger, 0.5, 0.25)
    postfx.glitch(18, 0.4)
    warpGrid.impulse(w / 2, 0, 2600, 500)
  } else {
    g.banner = { text: `${config.texts.wave} ${wave}`, color: config.palette.accent, life: 1.8 }
    if (wave > 1) audio.sfx('ui', 1.5)
  }
}

export function updateTwist(g: GameCtx, dt: number): void {
  if (g.twist === 'ready') {
    if (input.wasPressed('KeyE')) startTwist(g)
    return
  }
  g.twistLeft -= dt
  if (g.twist === 'active') {
    if (g.twistLeft <= 0) {
      g.twist = 'cooling'
      g.twistLeft = config.twist.cooldown
      events.emit('twist:end', { cooldown: config.twist.cooldown })
    }
    return
  }
  if (g.twistLeft <= 0) g.twist = 'ready'
}

function startTwist(g: GameCtx): void {
  g.twist = 'active'
  g.twistLeft = config.twist.duration
  juice.flash(config.palette.accent2, 0.22, 0.32)
  juice.shake(10)
  juice.punch(0.05)
  juice.text(g.player.x, g.player.y - 34, config.texts.twistActive, config.palette.accent2)
  particles.ring(g.player.x, g.player.y, config.palette.accent2, 12)
  warpGrid.impulse(g.player.x, g.player.y, 1800, 300)
  audio.sfx('twist')
  events.emit('twist:start', { duration: config.twist.duration })
}
