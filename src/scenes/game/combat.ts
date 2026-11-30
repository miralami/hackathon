import { config } from '../../config'
import type { EnemyKind } from '../../config'
import { events } from '../../core/events'
import { clamp, rand, TAU } from '../../core/math'
import { integrate, sweepDead } from '../../entities/entity'
import type { Body } from '../../entities/entity'
import { audio } from '../../systems/audio'
import { circleCircle } from '../../systems/collision'
import { juice } from '../../systems/juice'
import { particles } from '../../systems/particles'
import { postfx } from '../../systems/postfx'
import { resources } from '../../systems/resources'
import { warpGrid } from '../../systems/warpgrid'
import type { Enemy, GameCtx } from './context'
import { spawnEnemy } from './enemies'
import { addKill } from './progress'

export function updateBullets(g: GameCtx, dt: number): void {
  const { w, h } = config.view
  for (const b of g.bullets) {
    b.life -= dt
    integrate(b, dt)
    if (b.life <= 0 || b.x < -24 || b.x > w + 24 || b.y < -24 || b.y > h + 24) {
      b.alive = false
      continue
    }
    if (Math.random() < 0.3) particles.trail(b.x, b.y, config.palette.accent, 1.5)
    for (const e of g.enemies) {
      if (!e.alive || b.hits.includes(e) || !circleCircle(b, e)) continue
      b.hits.push(e)
      damageEnemy(g, e, b.damage, b.x, b.y)
      if (b.pierce-- <= 0) {
        b.alive = false
        break
      }
    }
  }
  sweepDead(g.bullets)
  sweepDead(g.enemies)
}

/** Kurangi HP musuh; bunuh bila habis. Dipakai peluru, orbit, satelit. */
export function damageEnemy(g: GameCtx, e: Enemy, amount: number, fx: number, fy: number): void {
  if (!e.alive) return
  e.hp -= amount
  e.flash = 0.08
  const knock = e.def.behavior === 'boss' ? 2 : 9
  const a = Math.atan2(e.y - fy, e.x - fx)
  e.x += Math.cos(a) * knock
  e.y += Math.sin(a) * knock
  particles.burst({ x: fx, y: fy, count: 4, color: config.palette.fg, speed: 160, life: 0.18, size: 1.6, shape: 'spark' })
  if (e.hp > 0) {
    audio.sfx('hit', 1.4)
    return
  }
  e.alive = false
  killEnemy(g, e)
}

export function killEnemy(g: GameCtx, e: Enemy): void {
  const color = config.palette[e.def.color]
  const isBoss = e.def.behavior === 'boss'
  const mult = (g.twist === 'active' ? config.twist.scoreMult : 1) * g.mult
  const points = Math.round(e.def.score * mult)
  g.score += points
  juice.text(e.x, e.y - e.r, `+${points}`, mult > 1 ? config.palette.good : config.palette.fg)

  particles.burst({ x: e.x, y: e.y, count: isBoss ? 80 : 14 + e.r, color, speed: isBoss ? 420 : 240, life: isBoss ? 1 : 0.5, size: 2.6, shape: 'spark' })
  particles.burst({ x: e.x, y: e.y, count: 6, color: config.palette.fg, speed: 90, life: 0.3, size: 3 })
  particles.ring(e.x, e.y, color, e.r * 0.6)
  warpGrid.impulse(e.x, e.y, isBoss ? 2200 : 500 + e.r * 20, isBoss ? 320 : 90 + e.r * 3)
  juice.shake(isBoss ? 24 : 3 + e.r * 0.15)
  juice.hitStop(isBoss ? 0.12 : 0.015)
  audio.sfx(isBoss ? 'explode' : 'hit', isBoss ? 0.6 : 1 + Math.min(g.combo, 30) * 0.02)

  // Gem XP; bos menyebar banyak.
  const gems = isBoss ? 12 : 1
  for (let i = 0; i < gems; i++) {
    g.gems.push({
      x: e.x + (gems > 1 ? rand(-40, 40) : 0),
      y: e.y + (gems > 1 ? rand(-40, 40) : 0),
      vx: rand(-60, 60), vy: rand(-60, 60), r: 5, alive: true,
      value: Math.max(1, Math.round(e.def.xp / gems)), life: config.xp.gemLife,
    })
  }

  if (e.def.splitInto && e.def.splitCount) {
    for (let i = 0; i < e.def.splitCount; i++) {
      const a = (i / e.def.splitCount) * TAU
      const kid = spawnEnemy(g, e.def.splitInto as EnemyKind, e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14)
      kid.vx = Math.cos(a) * 200
      kid.vy = Math.sin(a) * 200
    }
  }

  if (isBoss) {
    g.bossAlive = false
    g.banner = { text: config.texts.bossDown, color: config.palette.good, life: 2.2 }
    juice.slowMo(0.25, 0.9)
    juice.punch(0.1)
    juice.flash(config.palette.fg, 0.4, 0.5)
    postfx.glitch(20, 0.3)
  }
  addKill(g)
  events.emit('score:add', { points, total: g.score })
}

export function hitPlayer(g: GameCtx, from: Body): void {
  g.stats.hp -= 1
  resources.set('lives', g.stats.hp)
  g.invuln = g.stats.invulnTime
  g.combo = 0
  g.mult = 1

  const ang = Math.atan2(g.player.y - from.y, g.player.x - from.x)
  g.player.x = clamp(g.player.x + Math.cos(ang) * 22, g.player.r, config.view.w - g.player.r)
  g.player.y = clamp(g.player.y + Math.sin(ang) * 22, g.player.r, config.view.h - g.player.r)

  juice.flash(config.palette.danger, 0.28, 0.4)
  juice.shake(16)
  juice.hitStop(0.09)
  postfx.glitch(14, 0.2)
  warpGrid.impulse(g.player.x, g.player.y, 900, 160)
  audio.sfx('hurt')
  particles.burst({ x: g.player.x, y: g.player.y, count: 18, color: config.palette.danger, speed: 260, life: 0.5, size: 2.6 })
  events.emit('player:hit', { hp: g.stats.hp })
}

export function beginDeath(g: GameCtx): void {
  g.dying = 1.1
  g.player.alive = false
  audio.sfx('explode')
  juice.shake(24)
  juice.flash(config.palette.danger, 0.35, 0.5)
  juice.slowMo(0.3, 0.7)
  postfx.glitch(24, 0.5)
  warpGrid.impulse(g.player.x, g.player.y, 2400, 360)
  particles.burst({ x: g.player.x, y: g.player.y, count: 60, color: config.palette.danger, speed: 360, life: 0.9, size: 3 })
  particles.ring(g.player.x, g.player.y, config.palette.danger, 10)
  events.emit('player:dead', { score: g.score })
}
