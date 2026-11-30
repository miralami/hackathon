import { config } from '../../config'
import { TAU } from '../../core/math'
import { draw } from '../../systems/draw'
import { drawLink } from '../../systems/link'
import { modifiers } from '../../systems/modifiers'
import type { GameCtx } from './context'
import { orbiterPos } from './player'

/** Gambar dunia (bukan HUD). Murni visual: tidak mengubah state game. */

export function drawGems(ctx: CanvasRenderingContext2D, g: GameCtx): void {
  const c = config.palette.good
  for (const gem of g.gems) {
    if (gem.life < 2 && Math.floor(gem.life * 10) % 2 === 0) continue
    draw.glow(ctx, gem.x, gem.y, 14, c, 0.5)
    draw.poly(ctx, gem.x, gem.y, gem.r, 4, g.time * 2, c)
  }
}

export function drawEnemies(ctx: CanvasRenderingContext2D, g: GameCtx): void {
  const p = config.palette
  for (const e of g.enemies) {
    if (!e.alive) continue
    const base = g.twist === 'active' ? p.accent2 : p[e.def.color]
    const color = e.flash > 0 ? p.fg : base
    const wobble = 1 + Math.sin(e.phase) * 0.06
    const rot = e.def.behavior === 'dash' ? Math.atan2(g.player.y - e.y, g.player.x - e.x) : e.phase * 0.5
    draw.glow(ctx, e.x, e.y, e.r * 2.6, base, e.def.behavior === 'boss' ? 0.8 : 0.5)
    draw.poly(ctx, e.x, e.y, e.r * wobble, e.def.sides, rot, undefined, color, e.def.behavior === 'boss' ? 4 : 2.5)
    draw.poly(ctx, e.x, e.y, e.r * 0.5 * wobble, e.def.sides, -rot, color)
    if (e.def.behavior === 'dash' && e.dashLeft <= 0 && e.cd < 0.4) {
      draw.ring(ctx, e.x, e.y, e.r + 6 + Math.sin(g.time * 40) * 2, p.good, 1)
    }
  }
}

export function drawBoss(ctx: CanvasRenderingContext2D, g: GameCtx): void {
  const boss = g.enemies.find((e) => e.alive && e.def.behavior === 'boss')
  if (!boss) return
  const w = 420
  const x = (config.view.w - w) / 2
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.fillRect(x, 66, w, 6)
  ctx.fillStyle = config.palette.danger
  ctx.fillRect(x, 66, w * Math.max(0, boss.hp / boss.maxHp), 6)
}

export function drawBullets(ctx: CanvasRenderingContext2D, g: GameCtx): void {
  const p = config.palette
  for (const b of g.bullets) {
    draw.glow(ctx, b.x, b.y, b.r * 4, p.accent, 0.6)
    draw.line(ctx, b.x, b.y, b.x - b.vx * 0.018, b.y - b.vy * 0.018, p.accent, b.r * 1.4)
    draw.circle(ctx, b.x, b.y, b.r * 0.7, p.fg)
  }
  for (const b of g.enemyBullets) {
    draw.glow(ctx, b.x, b.y, b.r * 3.5, p.danger, 0.7)
    draw.circle(ctx, b.x, b.y, b.r, p.danger)
    draw.circle(ctx, b.x, b.y, b.r * 0.45, p.fg)
  }
}

export function drawPlayer(ctx: CanvasRenderingContext2D, g: GameCtx): void {
  const p = config.palette
  for (const a of g.afterimages) {
    ctx.globalAlpha = Math.max(0, a.life / 0.28) * 0.45
    draw.ship(ctx, a.x, a.y, g.player.r, a.angle, p.accent2)
  }
  ctx.globalAlpha = 1

  const n = Math.round(g.stats.orbiters)
  for (let i = 0; i < n; i++) {
    const o = orbiterPos(g, i, n)
    draw.glow(ctx, o.x, o.y, 18, p.good, 0.6)
    draw.star(ctx, o.x, o.y, o.r, o.r * 0.4, 4, g.orbitAngle * 2, p.good)
  }

  if (!g.player.alive) return
  if (g.invuln > 0 && g.dashLeft <= 0 && Math.floor(g.time * 20) % 2 === 0) return

  ctx.save()
  ctx.globalAlpha = 0.25
  draw.line(ctx, g.player.x, g.player.y, g.aim.x, g.aim.y, p.accent, 1)
  ctx.restore()
  draw.ring(ctx, g.aim.x, g.aim.y, 6, p.accent, 1.5)

  draw.glow(ctx, g.player.x, g.player.y, 46, p.accent, 0.55)
  draw.ship(ctx, g.player.x, g.player.y, g.player.r, g.facing, p.accent)
  draw.circle(ctx, g.player.x, g.player.y, 3, p.fg)

  // Indikator dash siap.
  if (g.dashCd <= 0) draw.ring(ctx, g.player.x, g.player.y, g.player.r + 9, p.accent2, 1)
}

export function drawDemo(ctx: CanvasRenderingContext2D, g: GameCtx): void {
  const p = config.palette
  if (modifiers.ghost && g.ghost) {
    ctx.save()
    ctx.globalAlpha = 0.55
    draw.ring(ctx, g.ghost.x, g.ghost.y, config.player.radius, p.accent2, 2)
    ctx.restore()
  }
  if (!modifiers.link) return
  const a = g.satellites[0]
  const b = g.satellites[1]
  if (!a || !b) return
  drawLink(ctx, a, b, draw.withAlpha(p.accent2, 0.5), 2)
  for (const s of g.satellites) draw.neon(ctx, s.x, s.y, s.r, 0, 0, p.accent2)
}

/** Debug: lingkaran hitbox semua entitas. */
export function drawHitboxes(ctx: CanvasRenderingContext2D, g: GameCtx): void {
  ctx.save()
  ctx.strokeStyle = '#00ff00'
  ctx.lineWidth = 1
  const all = [g.player, ...g.enemies, ...g.bullets, ...g.enemyBullets, ...g.gems]
  for (const b of all) {
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r, 0, TAU)
    ctx.stroke()
  }
  ctx.restore()
}
