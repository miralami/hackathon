import { config } from '../../config'
import { events } from '../../core/events'
import { input } from '../../core/input'
import { clamp, rand, TAU } from '../../core/math'
import { integrate, sweepDead } from '../../entities/entity'
import type { Body } from '../../entities/entity'
import { audio } from '../../systems/audio'
import { circleCircle, resolveCircle } from '../../systems/collision'
import { juice } from '../../systems/juice'
import { particles } from '../../systems/particles'
import { resources } from '../../systems/resources'
import type { GameCtx } from './context'

export function updateEnemies(g: GameCtx, dt: number): void {
  const p = g.player
  g.spawnTimer -= dt
  if (g.spawnTimer <= 0 && g.enemies.length < config.enemy.maxAlive) {
    spawnEnemy(g)
    g.spawnDelay = Math.max(config.enemy.spawnDelayMin, g.spawnDelay * config.enemy.spawnRamp)
    g.spawnTimer = g.spawnDelay
  }

  const fleeing = g.twist === 'active'
  const speed = fleeing ? config.twist.fleeSpeed : config.enemy.speed
  const dir = fleeing ? -1 : 1

  for (const e of g.enemies) {
    const dx = p.x - e.x
    const dy = p.y - e.y
    const d = Math.hypot(dx, dy) || 1
    e.vx = (dx / d) * speed * dir
    e.vy = (dy / d) * speed * dir
    e.phase += dt * 3
    integrate(e, dt)
    if (g.invuln <= 0 && circleCircle(e, p)) hitPlayer(g, e)
  }

  for (let i = 0; i < g.enemies.length; i++) {
    for (let j = i + 1; j < g.enemies.length; j++) {
      resolveCircle(g.enemies[i]!, g.enemies[j]!)
    }
  }
  sweepDead(g.enemies)
}

export function spawnEnemy(g: GameCtx): void {
  const { w, h } = config.view
  const r = config.enemy.radius
  const side = Math.floor(Math.random() * 4)
  let x = 0
  let y = 0
  if (side === 0) {
    x = -r
    y = rand(0, h)
  } else if (side === 1) {
    x = w + r
    y = rand(0, h)
  } else if (side === 2) {
    x = rand(0, w)
    y = -r
  } else {
    x = rand(0, w)
    y = h + r
  }
  g.enemies.push({ x, y, vx: 0, vy: 0, r, alive: true, phase: rand(0, TAU) })
}

export function updateBullets(g: GameCtx, dt: number): void {
  const { w, h } = config.view
  for (const b of g.bullets) {
    b.life -= dt
    integrate(b, dt)
    if (b.life <= 0 || b.x < -24 || b.x > w + 24 || b.y < -24 || b.y > h + 24) {
      b.alive = false
      continue
    }
    if (Math.random() < 0.35) particles.trail(b.x, b.y, config.palette.accent, 1.6)
    for (const e of g.enemies) {
      if (!e.alive || !circleCircle(b, e)) continue
      b.alive = false
      e.alive = false
      killEnemy(g, e)
      break
    }
  }
  sweepDead(g.bullets)
  sweepDead(g.enemies)
}

export function killEnemy(g: GameCtx, e: Body): void {
  const mult = g.twist === 'active' ? config.twist.scoreMult : 1
  const points = config.enemy.score * mult
  g.score += points
  juice.text(e.x, e.y, `+${points}`, config.palette.good)
  particles.burst({
    x: e.x,
    y: e.y,
    count: 14,
    color: config.palette.accent,
    speed: 220,
    life: 0.45,
    size: 2.4,
    shape: 'spark',
  })
  juice.shake(4)
  juice.hitStop(0.02)
  audio.sfx('hit')
  events.emit('score:add', { points, total: g.score })
}

export function hitPlayer(g: GameCtx, from: Body): void {
  g.hp -= config.enemy.contactDamage
  resources.set('lives', g.hp)
  g.invuln = config.player.invulnTime

  const ang = Math.atan2(g.player.y - from.y, g.player.x - from.x)
  g.player.x = clamp(g.player.x + Math.cos(ang) * 22, g.player.r, config.view.w - g.player.r)
  g.player.y = clamp(g.player.y + Math.sin(ang) * 22, g.player.r, config.view.h - g.player.r)

  juice.flash(config.palette.danger, 0.28, 0.4)
  juice.shake(16)
  juice.hitStop(0.09)
  audio.sfx('hurt')
  particles.burst({
    x: g.player.x,
    y: g.player.y,
    count: 18,
    color: config.palette.danger,
    speed: 260,
    life: 0.5,
    size: 2.6,
  })
  events.emit('player:hit', { hp: g.hp })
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

export function startTwist(g: GameCtx): void {
  g.twist = 'active'
  g.twistLeft = config.twist.duration
  juice.flash(config.palette.accent2, 0.22, 0.32)
  juice.shake(10)
  juice.text(g.player.x, g.player.y - 34, config.texts.twistActive, config.palette.accent2)
  particles.ring(g.player.x, g.player.y, config.palette.accent2, 12)
  audio.sfx('twist')
  events.emit('twist:start', { duration: config.twist.duration })
}

export function beginDeath(g: GameCtx): void {
  g.dying = 0.65
  g.player.alive = false
  audio.sfx('explode')
  juice.shake(22)
  juice.flash(config.palette.danger, 0.35, 0.45)
  juice.hitStop(0.1)
  particles.burst({
    x: g.player.x,
    y: g.player.y,
    count: 40,
    color: config.palette.danger,
    speed: 320,
    life: 0.8,
    size: 3,
  })
  particles.ring(g.player.x, g.player.y, config.palette.danger, 10)
  events.emit('player:dead', { score: g.score })
}
