import { config } from '../../config'
import { input } from '../../core/input'
import { clamp, dist, TAU } from '../../core/math'
import { integrate } from '../../entities/entity'
import { audio } from '../../systems/audio'
import { circleCircle } from '../../systems/collision'
import { juice } from '../../systems/juice'
import { moveX, moveY } from '../../systems/modifiers'
import { particles } from '../../systems/particles'
import { resources } from '../../systems/resources'
import { warpGrid } from '../../systems/warpgrid'
import { damageEnemy } from './combat'
import type { GameCtx } from './context'

const ORBIT_RADIUS = 46
const ORBIT_SIZE = 7

function moveInput(g: GameCtx): { x: number; y: number } {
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
  return mag > 0 ? { x: ax / mag, y: ay / mag } : { x: 0, y: 0 }
}

export function updatePlayer(g: GameCtx, dt: number): void {
  const s = g.stats
  const dir = moveInput(g)
  g.dashCd -= dt

  if (input.wasPressed('ShiftLeft', 'ShiftRight') && g.dashCd <= 0) startDash(g, dir)

  if (g.dashLeft > 0) {
    g.dashLeft -= dt
    g.player.vx = g.dashDir.x * s.dashSpeed
    g.player.vy = g.dashDir.y * s.dashSpeed
    g.afterimages.push({ x: g.player.x, y: g.player.y, angle: g.facing, life: 0.28 })
  } else {
    g.player.vx = dir.x * s.speed
    g.player.vy = dir.y * s.speed
    if (dir.x || dir.y) {
      const back = g.facing + Math.PI
      particles.trail(g.player.x + Math.cos(back) * 10, g.player.y + Math.sin(back) * 10, config.palette.accent, 1.8)
    }
  }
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
  g.facing = Math.atan2(g.aim.y - g.player.y, g.aim.x - g.player.x)

  for (const a of g.afterimages) a.life -= dt
  while (g.afterimages.length > 0 && g.afterimages[0]!.life <= 0) g.afterimages.shift()
}

function startDash(g: GameCtx, dir: { x: number; y: number }): void {
  const d = dir.x || dir.y ? dir : { x: Math.cos(g.facing), y: Math.sin(g.facing) }
  g.dashDir = { x: d.x, y: d.y }
  g.dashLeft = g.stats.dashTime
  g.dashCd = g.stats.dashCooldown
  g.invuln = Math.max(g.invuln, g.stats.dashTime + 0.08)
  juice.shake(3)
  audio.sfx('dash')
  warpGrid.impulse(g.player.x, g.player.y, -500, 110)
  particles.ring(g.player.x, g.player.y, config.palette.accent, 6)
}

export function updateShooting(g: GameCtx, dt: number): void {
  g.fireCd -= dt
  const firing = input.mouseDown || input.isDown('Space')
  if (!firing || g.fireCd > 0) return
  const s = g.stats
  g.fireCd = s.fireDelay

  const n = Math.max(1, Math.round(s.shots))
  const spread = s.spread * (n - 1)
  for (let i = 0; i < n; i++) {
    const ang = g.facing + (n === 1 ? 0 : -spread / 2 + (spread * i) / (n - 1))
    const nx = Math.cos(ang)
    const ny = Math.sin(ang)
    g.bullets.push({
      x: g.player.x + nx * (s.radius + 6),
      y: g.player.y + ny * (s.radius + 6),
      vx: nx * s.bulletSpeed,
      vy: ny * s.bulletSpeed,
      r: s.bulletRadius,
      alive: true,
      life: s.bulletLife,
      damage: s.damage,
      pierce: Math.round(s.pierce),
      hits: [],
    })
  }
  // Recoil kecil + muzzle flash.
  g.player.x -= Math.cos(g.facing) * 2
  g.player.y -= Math.sin(g.facing) * 2
  particles.burst({
    x: g.player.x + Math.cos(g.facing) * 16,
    y: g.player.y + Math.sin(g.facing) * 16,
    count: 3,
    color: config.palette.accent,
    speed: 160,
    angle: g.facing,
    spread: 0.8,
    life: 0.15,
    size: 2,
    shape: 'spark',
  })
  juice.shake(0.6)
  audio.sfx('shoot', 0.95 + Math.random() * 0.1)
  resources.add('bullets', n)
}

/** Pisau orbit dari upgrade "Orbit Blade". */
export function updateOrbiters(g: GameCtx, dt: number): void {
  const n = Math.round(g.stats.orbiters)
  if (n <= 0) return
  g.orbitAngle += dt * 3.4
  for (let i = 0; i < n; i++) {
    const p = orbiterPos(g, i, n)
    for (const e of g.enemies) {
      if (!e.alive || e.flash > 0.05) continue
      if (circleCircle({ x: p.x, y: p.y, r: ORBIT_SIZE }, e)) damageEnemy(g, e, 1, p.x, p.y)
    }
  }
}

export function orbiterPos(g: GameCtx, i: number, n: number): { x: number; y: number; r: number } {
  const a = g.orbitAngle + (i / n) * TAU
  return { x: g.player.x + Math.cos(a) * ORBIT_RADIUS, y: g.player.y + Math.sin(a) * ORBIT_RADIUS, r: ORBIT_SIZE }
}
