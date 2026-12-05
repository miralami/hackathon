import { config } from '../../config'
import { ui } from '../../systems/ui'
import { resultColor, resultText } from './receiver'
import type { DeliveryView } from './types'

/**
 * Pemilik: Low-spec + HUD (#3). HUD digambar SETELAH dunia, resolusi penuh (selalu tajam).
 * TODO #3: label state (PRISTINE..CRITICAL), "LEVEL 1/3".
 */
export function drawHud(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const p = config.palette
  const { texts, colors } = config.delivery
  const { w, h } = config.view
  drawDamageMeter(ctx, v.artifact.damage, 24, 48)

  const r = v.receiver
  if (r.scanT > 0) ui.text(ctx, texts.scanning, 24, 98, { size: 16, color: colors.glass })
  else if (v.phase === 'play' && r.result && r.resultT > 0) {
    ui.text(ctx, resultText(r.result), 24, 98, { size: 16, weight: 'bold', color: resultColor(r.result) })
  }
  ui.text(ctx, texts.hint, w / 2, h - 14, { size: 12, color: p.dim, align: 'center' })
}

/** Angka damage + bar 0-100 dengan zona terima ditandai. (x,y) = kiri-atas bar. */
export function drawDamageMeter(ctx: CanvasRenderingContext2D, dmg: number, x: number, y: number): void {
  const p = config.palette
  const { accept, texts, colors } = config.delivery
  const w = 260
  const h = 14
  ui.text(ctx, `${texts.damage} ${dmg}`, x, y - 18, { size: 18, weight: 'bold', color: p.fg })
  const fill = dmg < accept.min ? colors.glass : dmg <= accept.max ? p.accent : p.danger
  ui.bar(ctx, x, y, w, h, dmg / 100, { fill, radius: 2 })
  const zx = x + (w * accept.min) / 100
  const zw = (w * (accept.max + 1 - accept.min)) / 100
  ctx.strokeStyle = p.good
  ctx.lineWidth = 2
  ctx.strokeRect(zx, y - 3, zw, h + 6)
  ui.text(ctx, `${accept.min}-${accept.max}`, zx + zw / 2, y + h + 16, { size: 11, color: p.good, align: 'center' })
}
