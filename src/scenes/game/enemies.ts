import { config } from '../../config'
import type { EnemyDef, EnemyKind } from '../../config'
import { rand, TAU } from '../../core/math'
import { integrate, sweepDead } from '../../entities/entity'
import { audio } from '../../systems/audio'
import { circleCircle, resolveCircle } from '../../systems/collision'
import { particles } from '../../systems/particles'
import { hitPlayer } from './combat'
import type { Enemy, GameCtx } from './context'

const KINDS = Object.keys(config.enemies) as EnemyKind[]

/** Pilih jenis musuh berbobot yang sudah boleh muncul di gelombang ini. */
export function pickKind(wave: number): EnemyKind {
  const pool = KINDS.filter((k) => config.enemies[k].weight > 0 && config.enemies[k].fromWave <= wave)
  const total = pool.reduce((s, k) => s + config.enemies[k].weight, 0)
  let roll = Math.random() * total
  for (const k of pool) {
    roll -= config.enemies[k].weight
    if (roll <= 0) return k
  }
  return pool[0] ?? 'chaser'
}

export function spawnEnemy(g: GameCtx, kind: EnemyKind, x?: number, y?: number): Enemy {
  const def: EnemyDef = config.enemies[kind]
  const { w, h } = config.view
  const r = def.radius
  if (x === undefined || y === undefined) {
    const side = Math.floor(Math.random() * 4)
    x = side === 0 ? -r : side === 1 ? w + r : rand(0, w)
    y = side === 2 ? -r : side === 3 ? h + r : rand(0, h)
  }
  // Skala HP ringan per gelombang supaya tetap menantang.
  const hp = Math.ceil(def.hp * (def.behavior === 'boss' ? 1 + (g.wave / config.waves.bossEvery - 1) * 0.5 : 1 + g.wave * 0.06))
  const e: Enemy = {
    x, y, vx: 0, vy: 0, r, alive: true,
    kind, def, hp, maxHp: hp,
    phase: rand(0, TAU), flash: 0, cd: rand(0.5, def.fireDelay ?? 1.5), dashLeft: 0,
  }
  g.enemies.push(e)
  return e
}

export function updateEnemies(g: GameCtx, dt: number): void {
  const p = g.player
  const fleeing = g.twist === 'active'

  for (const e of g.enemies) {
    if (!e.alive) continue
    const dx = p.x - e.x
    const dy = p.y - e.y
    const d = Math.hypot(dx, dy) || 1
    const nx = dx / d
    const ny = dy / d
    const def = e.def
    let speed = fleeing ? -config.twist.fleeSpeed : def.speed
    e.phase += dt * 3
    if (e.flash > 0) e.flash -= dt
    e.cd -= dt

    switch (def.behavior) {
      case 'dash':
        if (e.dashLeft > 0) {
          e.dashLeft -= dt
          speed = 0
        } else if (e.cd <= 0 && d < 340 && !fleeing) {
          e.cd = 1.8
          e.dashLeft = 0.32
          e.vx = nx * (def.dashSpeed ?? 500)
          e.vy = ny * (def.dashSpeed ?? 500)
          particles.ring(e.x, e.y, config.palette[def.color], 4)
        }
        break
      case 'shoot':
        // Jaga jarak, tembak berkala.
        if (d < 220 && !fleeing) speed = -def.speed
        else if (d < 300 && !fleeing) speed = 0
        if (e.cd <= 0) {
          e.cd = def.fireDelay ?? 2
          fireAt(g, e, Math.atan2(dy, dx), 1, 0)
        }
        break
      case 'boss':
        if (e.cd <= 0) {
          e.cd = def.fireDelay ?? 1.5
          const ring = e.hp < e.maxHp * 0.5 ? 16 : 10
          fireAt(g, e, e.phase * 0.4, ring, TAU / ring)
          audio.sfx('shoot', 0.5)
        }
        break
      default:
        break
    }

    if (e.dashLeft <= 0) {
      e.vx = nx * speed
      e.vy = ny * speed
    }
    integrate(e, dt)
    if (g.invuln <= 0 && circleCircle(e, p)) hitPlayer(g, e)
  }

  // Dorong-dorongan antar musuh (bos tidak tergeser).
  const list = g.enemies
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!
      const b = list[j]!
      if (a.def.behavior === 'boss' || b.def.behavior === 'boss') continue
      resolveCircle(a, b)
    }
  }
  sweepDead(g.enemies)
}

function fireAt(g: GameCtx, e: Enemy, angle: number, count: number, step: number): void {
  const speed = e.def.bulletSpeed ?? 200
  for (let i = 0; i < count; i++) {
    const a = angle + step * i
    g.enemyBullets.push({
      x: e.x + Math.cos(a) * e.r,
      y: e.y + Math.sin(a) * e.r,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: 5,
      alive: true,
      life: 4,
    })
  }
}

export function updateEnemyBullets(g: GameCtx, dt: number): void {
  const { w, h } = config.view
  for (const b of g.enemyBullets) {
    b.life -= dt
    integrate(b, dt)
    if (b.life <= 0 || b.x < -20 || b.x > w + 20 || b.y < -20 || b.y > h + 20) {
      b.alive = false
      continue
    }
    if (g.invuln <= 0 && g.player.alive && circleCircle(b, g.player)) {
      b.alive = false
      hitPlayer(g, b)
    }
  }
  sweepDead(g.enemyBullets)
}
