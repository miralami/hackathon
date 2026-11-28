import { config } from '../../config'
import { TAU } from '../../core/math'
import { drawCircle } from '../../entities/entity'
import { drawLink } from '../../systems/link'
import { modifiers } from '../../systems/modifiers'
import { resources } from '../../systems/resources'
import { ui } from '../../systems/ui'
import type { GameCtx } from './context'

const GRID = 48

export interface WorldColors {
  bg: string
  fg: string
  grid: string
}

export function drawGrid(ctx: CanvasRenderingContext2D, color: string): void {
  const { w, h } = config.view
  ctx.save()
  ctx.globalAlpha = 0.55
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  for (let x = 0; x <= w; x += GRID) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let y = 0; y <= h; y += GRID) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.restore()
}

export function drawEnemies(ctx: CanvasRenderingContext2D, g: GameCtx): void {
  const p = config.palette
  for (const e of g.enemies) {
    const color = g.twist === 'active' ? p.accent2 : p.danger
    const radius = e.r * (1 + Math.sin(e.phase) * 0.06)
    drawCircle(ctx, e.x, e.y, radius, color, color, 10)
  }
}

export function drawPlayer(ctx: CanvasRenderingContext2D, g: GameCtx, colors: WorldColors): void {
  const p = config.palette
  if (g.invuln > 0 && Math.floor(g.time * 20) % 2 === 0) return
  const r = g.player.r

  ctx.save()
  ctx.globalAlpha = 0.35
  ctx.strokeStyle = p.accent
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(g.player.x, g.player.y)
  ctx.lineTo(g.aim.x, g.aim.y)
  ctx.stroke()
  ctx.restore()

  drawCircle(ctx, g.player.x, g.player.y, r, p.accent, p.accent, 18)
  drawCircle(ctx, g.player.x, g.player.y, r * 0.45, colors.bg)
}

export function drawGhost(ctx: CanvasRenderingContext2D, ghost: { x: number; y: number }): void {
  ctx.save()
  ctx.globalAlpha = 0.55
  ctx.strokeStyle = config.palette.accent2
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(ghost.x, ghost.y, config.player.radius, 0, TAU)
  ctx.stroke()
  ctx.restore()
}

export function drawSatellites(ctx: CanvasRenderingContext2D, g: GameCtx): void {
  const a = g.satellites[0]
  const b = g.satellites[1]
  if (!a || !b) return
  const p = config.palette
  drawLink(ctx, a, b, 'rgba(139,108,255,0.5)', 2)
  for (const s of g.satellites) drawCircle(ctx, s.x, s.y, s.r, p.accent2, p.accent2, 12)
}

export function drawHud(ctx: CanvasRenderingContext2D, g: GameCtx, colors: WorldColors): void {
  const { w, h } = config.view
  const p = config.palette

  ui.text(ctx, `${config.texts.score} ${g.score}`, 24, 28, {
    size: 18,
    weight: 'bold',
    baseline: 'middle',
    color: colors.fg,
  })
  ui.text(ctx, `${config.texts.best} ${g.best}`, 24, 50, {
    size: 12,
    color: colors.fg,
    alpha: 0.55,
    baseline: 'middle',
  })

  const maxHp = modifiers.oneLife ? 1 : config.player.hp
  for (let i = 0; i < maxHp; i++) {
    const x = w - 24 - i * 20
    const filled = i < Math.max(0, g.hp)
    drawCircle(ctx, x, 30, 6, filled ? p.danger : colors.grid, filled ? p.danger : undefined, 8)
  }

  if (modifiers.timeLimit > 0) {
    const left = Math.max(0, resources.get('time'))
    const ratio = left / modifiers.timeLimit
    const bw = 240
    ui.bar(ctx, (w - bw) / 2, 20, bw, 8, ratio, {
      fill: ratio < 0.25 ? p.danger : p.good,
    })
    ui.text(ctx, `${config.texts.timeLeft} ${Math.ceil(left)}`, w / 2, 40, {
      size: 11,
      color: colors.fg,
      alpha: 0.6,
      align: 'center',
      baseline: 'middle',
    })
  }

  const active = g.twist === 'active'
  const ready = g.twist === 'ready'
  const label = active
    ? config.texts.twistActive
    : ready
      ? config.texts.twistReady
      : config.texts.twistCharging
  const value = active
    ? g.twistLeft / config.twist.duration
    : ready
      ? 1
      : 1 - g.twistLeft / config.twist.cooldown

  ui.text(ctx, label, w / 2, h - 62, {
    size: 12,
    color: active ? p.accent2 : colors.fg,
    alpha: active ? 1 : 0.6,
    align: 'center',
    baseline: 'middle',
    weight: 'bold',
  })
  ui.bar(ctx, (w - 220) / 2, h - 50, 220, 8, value, {
    fill: active ? p.accent2 : p.accent,
  })

  drawFlags(ctx, w, h, colors)
}

function drawFlags(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: WorldColors,
): void {
  const flags: [string, boolean][] = [
    [config.texts.debugInvert, modifiers.invertControls],
    [config.texts.debugOne, modifiers.oneLife],
    [config.texts.debugFlip, modifiers.worldFlip],
    [config.texts.debugGhost, modifiers.ghost],
    [config.texts.debugLink, modifiers.link],
  ]
  let x = w - 20
  for (let i = flags.length - 1; i >= 0; i--) {
    const [label, on] = flags[i]!
    const width = ui.measure(ctx, label, 10, 'bold')
    x -= width
    ui.text(ctx, label, x, h - 18, {
      size: 10,
      weight: 'bold',
      color: colors.fg,
      alpha: on ? 1 : 0.35,
      baseline: 'middle',
    })
    x -= 10
  }
}

export function drawHint(ctx: CanvasRenderingContext2D, time: number): void {
  const fade = 1 - Math.max(0, (time - 4) / 3)
  if (fade <= 0) return
  ui.dialog(ctx, 24, config.view.h - 162, config.texts.tutorial, [config.texts.hint], {
    width: 540,
    alpha: 0.9 * fade,
  })
}
