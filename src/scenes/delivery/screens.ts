import { config } from '../../config'
import { ui } from '../../systems/ui'
import type { DeliveryView } from './types'

/**
 * Pemilik: Audio + layar + rilis (#5). Overlay per phase, digambar paling atas.
 * Input (Enter/R/Esc) ditangani index.ts; file ini hanya menggambar.
 */
export function drawScreen(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  switch (v.phase) {
    case 'intro':
      return drawIntro(ctx, v)
    case 'clear':
      return drawClear(ctx, v)
    case 'fail':
      return drawBanner(ctx, v, config.delivery.texts.fail, config.palette.danger, config.delivery.texts.retry, v.failReason)
    case 'ending':
      return drawBanner(ctx, v, config.delivery.texts.ending, config.palette.good, config.delivery.texts.toMenu, config.delivery.texts.endingLine)
    default:
      return
  }
}

function nextHint(v: DeliveryView): string {
  return v.levelIndex + 1 < v.levelCount ? config.delivery.texts.next : config.delivery.texts.toMenu
}

function dim(ctx: CanvasRenderingContext2D, alpha: number): void {
  const { w, h } = config.view
  ctx.fillStyle = `rgba(5, 6, 10, ${alpha})`
  ctx.fillRect(0, 0, w, h)
}

function drawIntro(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { w, h } = config.view
  const p = config.palette
  const t = config.delivery.texts
  dim(ctx, 0.5)
  ui.text(ctx, `${t.levelLabel} ${v.levelIndex + 1}/${v.levelCount}`, w / 2, h / 2 - 60, { size: 16, color: p.dim, align: 'center' })
  ui.text(ctx, v.levelName.toUpperCase(), w / 2, h / 2 - 20, { size: 44, weight: 'bold', color: p.accent, align: 'center', shadow: p.accent })
  ui.text(ctx, v.levelHint, w / 2, h / 2 + 24, { size: 16, color: p.fg, align: 'center' })
  ui.text(ctx, t.skip, w / 2, h / 2 + 60, { size: 12, color: p.dim, align: 'center' })
}

/**
 * Clear: judul + rincian kerusakan. Level bersoket diberi peringkat dari damage terbuang,
 * supaya pemain ingin mengulang untuk "merusak dengan rapi" (lose to win yang disengaja).
 */
function drawClear(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { w, h } = config.view
  const p = config.palette
  const t = config.delivery.texts
  const alpha = Math.min(1, v.phaseT * 3)
  dim(ctx, 0.55 * alpha)
  ui.text(ctx, t.clear, w / 2, h / 2 - 60, { size: 52, weight: 'bold', color: p.accent, align: 'center', shadow: p.accent, alpha })
  const margin = config.delivery.accept.max - v.relic.damage
  const shardLevel = v.sockets.length > 0
  const stats = shardLevel
    ? `${t.statShards} ${v.sockets.filter((s) => s.filled).length}   ·   ${t.statWasted} ${v.wasted}   ·   ${t.statMargin} ${margin}`
    : `${t.statCracks} ${v.relic.damage}   ·   ${t.statMargin} ${margin}`
  ui.text(ctx, stats, w / 2, h / 2 - 14, { size: 16, color: p.fg, align: 'center', alpha })
  let y = h / 2 + 20
  if (shardLevel) {
    const rank = t.ranks.find((r) => v.wasted <= r.maxWasted) ?? t.ranks[t.ranks.length - 1]!
    const a2 = Math.min(1, Math.max(0, v.phaseT * 3 - 1.2))
    const col = v.wasted === 0 ? p.good : v.wasted <= 10 ? p.accent : p.dim
    ui.text(ctx, rank.name, w / 2, y + 6, { size: 28, weight: 'bold', color: col, align: 'center', shadow: col, alpha: a2 })
    ui.text(ctx, rank.line, w / 2, y + 36, { size: 14, color: p.fg, align: 'center', alpha: a2 })
    y += 56
  }
  ui.text(ctx, nextHint(v), w / 2, y + 20, { size: 16, color: p.dim, align: 'center', alpha })
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  v: DeliveryView,
  title: string,
  color: string,
  hint: string,
  reason = '',
): void {
  const { w, h } = config.view
  const alpha = Math.min(1, v.phaseT * 3)
  dim(ctx, 0.55 * alpha)
  ui.text(ctx, title, w / 2, h / 2 - 10, { size: 52, weight: 'bold', color, align: 'center', shadow: color, alpha })
  if (reason) ui.text(ctx, reason, w / 2, h / 2 + 30, { size: 16, color: config.palette.fg, align: 'center', alpha })
  ui.text(ctx, hint, w / 2, h / 2 + (reason ? 60 : 40), { size: 16, color: config.palette.dim, align: 'center', alpha })
}
