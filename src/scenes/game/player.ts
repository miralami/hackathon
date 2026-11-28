import { config } from '../../config'
import { input } from '../../core/input'
import { clamp, dist } from '../../core/math'
import { integrate } from '../../entities/entity'
import { audio } from '../../systems/audio'
import { juice } from '../../systems/juice'
import { moveX, moveY } from '../../systems/modifiers'
import { particles } from '../../systems/particles'
import { resources } from '../../systems/resources'
import type { Bullet, GameCtx } from './context'

export function updatePlayer(g: GameCtx, dt: number): void {
  let ax = moveX()
  let ay = moveY()

  // Kontrol sentuh dasar: tahan & geser -> pemain mengejar jari.
  if (input.pointerType === 'touch' && input.mouseDown) {
    const dx = input.pos.x - g.player.x
    const dy = input.pos.y - g.player.y
    const d = Math.hypot(dx, dy)
    if (d > 24) {
      ax = dx / d
      ay = dy / d
    }
  }

  const mag = Math.hypot(ax, ay)
  const speed = config.player.speed
  g.player.vx = mag > 0 ? (ax / mag) * speed : 0
  g.player.vy = mag > 0 ? (ay / mag) * speed : 0
  integrate(g.player, dt)

  const { w, h } = config.view
  const r = g.player.r
  g.player.x = clamp(g.player.x, r, w - r)
  g.player.y = clamp(g.player.y, r, h - r)

  if (g.invuln > 0) g.invuln -= dt
  if (dist(g.player.x, g.player.y, input.pos.x, input.pos.y) > 16) {
    g.aim.x = input.pos.x
    g.aim.y = input.pos.y
  }
}

export function updateShooting(g: GameCtx, dt: number): void {
  g.fireCd -= dt
  const firing = input.mouseDown || input.isDown('Space')
  if (!firing || g.fireCd > 0) return
  g.fireCd = config.player.fireDelay

  const p = config.player
  const ang = Math.atan2(g.aim.y - g.player.y, g.aim.x - g.player.x)
  const nx = Math.cos(ang)
  const ny = Math.sin(ang)
  const bullet: Bullet = {
    x: g.player.x + nx * (p.radius + 6),
    y: g.player.y + ny * (p.radius + 6),
    vx: nx * p.bulletSpeed,
    vy: ny * p.bulletSpeed,
    r: p.bulletRadius,
    alive: true,
    life: p.bulletLife,
  }
  g.bullets.push(bullet)
  particles.trail(bullet.x, bullet.y, config.palette.accent, 2.4)
  juice.shake(0.4)
  audio.sfx('shoot')
  resources.add('bullets', 1)
}
