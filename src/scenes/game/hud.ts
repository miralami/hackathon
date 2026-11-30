import { config } from '../../config'
import { draw } from '../../systems/draw'
import { modifiers } from '../../systems/modifiers'
import { resources } from '../../systems/resources'
import { ui } from '../../systems/ui'
import type { GameCtx } from './context'

export interface WorldColors {
  bg: string
  fg: string
  grid: string
}

export function drawHud(ctx: CanvasRenderingContext2D, g: GameCtx, colors: WorldColors): void {
  const { w, h } = config.view
  const p = config.palette

  // XP bar penuh di paling atas.
  ui.bar(ctx, 0, 0, w, 5, g.xp / g.xpNext, { fill: p.good, bg: 'rgba(255,255,255,0.06)', radius: 0 })
  ui.text(ctx, `${config.texts.level} ${g.level}`, 24, 22, { size: 12, weight: 'bold', color: p.good })

  ui.text(ctx, `${g.score}`, 24, 46, { size: 24, weight: 'bold', color: colors.fg })
  ui.text(ctx, `${config.texts.best} ${Math.max(g.best, g.score)}`, 24, 68, { size: 11, color: colors.fg, alpha: 0.5 })

  if (g.mult > 1) {
    const pulse = 1 + Math.max(0, g.comboTimer - config.combo.window + 0.3) * 0.8
    ctx.save()
    ctx.translate(24, 96)
    ctx.scale(pulse, pulse)
    ui.text(ctx, `x${g.mult}`, 0, 0, { size: 22, weight: 'bold', color: p.good, shadow: p.good })
    ctx.restore()
    ui.text(ctx, `${config.texts.combo} ${g.combo}`, 70, 96, { size: 11, color: p.good, alpha: 0.8 })
    ui.bar(ctx, 24, 112, 90, 3, g.comboTimer / config.combo.window, { fill: p.good })
  }

  // Nyawa.
  const maxHp = Math.max(1, Math.round(g.stats.maxHp))
  for (let i = 0; i < maxHp; i++) {
    const x = w - 24 - i * 22
    const filled = i < Math.max(0, g.stats.hp)
    if (filled) draw.glow(ctx, x, 26, 16, p.danger, 0.6)
    draw.poly(ctx, x, 26, 7, 4, Math.PI / 4, filled ? p.danger : undefined, filled ? undefined : colors.grid, 2)
  }
  ui.text(ctx, `${config.texts.wave} ${g.wave}`, w - 24, 50, { size: 11, color: colors.fg, alpha: 0.6, align: 'right' })

  if (modifiers.timeLimit > 0) {
    const left = Math.max(0, resources.get('time'))
    const ratio = left / modifiers.timeLimit
    ui.bar(ctx, (w - 240) / 2, 20, 240, 8, ratio, { fill: ratio < 0.25 ? p.danger : p.good })
    ui.text(ctx, `${config.texts.timeLeft} ${Math.ceil(left)}`, w / 2, 40, { size: 11, color: colors.fg, alpha: 0.6, align: 'center' })
  }

  drawTwist(ctx, g, colors, w, h)
  drawFlags(ctx, w, h, colors)
  drawBanner(ctx, g, w, h)
}

function drawTwist(ctx: CanvasRenderingContext2D, g: GameCtx, colors: WorldColors, w: number, h: number): void {
  const p = config.palette
  const active = g.twist === 'active'
  const ready = g.twist === 'ready'
  const label = active ? config.texts.twistActive : ready ? config.texts.twistReady : config.texts.twistCharging
  const value = active ? g.twistLeft / config.twist.duration : ready ? 1 : 1 - g.twistLeft / config.twist.cooldown
  ui.text(ctx, label, w / 2, h - 34, {
    size: 11, color: active ? p.accent2 : colors.fg, alpha: active ? 1 : 0.55, align: 'center', weight: 'bold',
  })
  ui.bar(ctx, (w - 180) / 2, h - 22, 180, 5, value, { fill: active ? p.accent2 : p.accent })
}

function drawBanner(ctx: CanvasRenderingContext2D, g: GameCtx, w: number, h: number): void {
  const b = g.banner
  if (b.life <= 0) return
  const a = Math.min(1, b.life / 0.5)
  const grow = 1 + Math.max(0, b.life - 1.4) * 0.4
  ctx.save()
  ctx.translate(w / 2, h * 0.32)
  ctx.scale(grow, grow)
  ui.text(ctx, b.text, 0, 0, { size: 44, weight: 'bold', color: b.color, align: 'center', alpha: a, shadow: b.color })
  ctx.restore()
}

function drawFlags(ctx: CanvasRenderingContext2D, w: number, h: number, colors: WorldColors): void {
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
    x -= ui.measure(ctx, label, 10, 'bold')
    ui.text(ctx, label, x, h - 18, { size: 10, weight: 'bold', color: colors.fg, alpha: on ? 1 : 0.3 })
    x -= 10
  }
}

export function drawHint(ctx: CanvasRenderingContext2D, time: number): void {
  const fade = 1 - Math.max(0, (time - 5) / 2)
  if (fade <= 0) return
  ui.dialog(ctx, 24, config.view.h - 150, config.texts.tutorial, [config.texts.hint], { width: 640, alpha: 0.9 * fade })
}
