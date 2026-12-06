import { config } from '../config'
import { UI } from '../systems/fantasy'
import { screenBorder } from '../systems/fantasyDeco'
import { drawBackgroundArt } from './delivery/art'

/** Latar layar menu (hutan + vinyet hangat + bingkai), dipakai menu, Level Selection, dan Almanac. */
export function drawBackdrop(ctx: CanvasRenderingContext2D, t: number, dark = 0.85): void {
  const { w, h } = config.view
  if (!drawBackgroundArt(ctx)) {
    ctx.fillStyle = UI.panel
    ctx.fillRect(0, 0, w, h)
  }
  const shade = ctx.createRadialGradient(w / 2, h * 0.45, 80, w / 2, h * 0.5, w * 0.62)
  shade.addColorStop(0, 'rgba(14, 9, 6, 0.25)')
  shade.addColorStop(1, `rgba(14, 9, 6, ${dark})`)
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, w, h)
  screenBorder(ctx, w, h, t)
}
