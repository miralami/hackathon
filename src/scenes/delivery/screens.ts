import { config } from '../../config'
import { ui } from '../../systems/ui'
import type { DeliveryView } from './types'

/**
 * Pemilik: Audio + layar + rilis (#5). Overlay per phase, digambar paling atas.
 * Input (Enter/R/Esc) ditangani index.ts; file ini hanya menggambar.
 * TODO #5: poles intro, clear, fail (alasan spesifik), ending.
 */
export function drawScreen(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  switch (v.phase) {
    case 'intro':
      return drawIntro(ctx, v)
    case 'clear':
      return drawBanner(ctx, v, config.delivery.texts.clear, config.palette.accent, nextHint(v))
    case 'fail':
      return drawBanner(ctx, v, config.delivery.texts.fail, config.palette.danger, config.delivery.texts.retry, v.failReason)
    case 'ending':
      return drawBanner(ctx, v, config.delivery.texts.ending, config.palette.good, config.delivery.texts.toMenu)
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
