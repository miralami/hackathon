import { config } from '../../config'
import { draw } from '../../systems/draw'
import { drawUiSprite } from '../../systems/uiOvergrown'
import type { LooseShard } from './throw'

/**
 * Pemilik: Art (#4). Kepingan yang dilempar (throw.ts): memakai ikon kristal prosedural (ui_overgrown.png),
 * cadangan belah ketupat prosedural. Berputar saat terbang; berdenyut pelan saat tergeletak.
 */
export function drawLooseShards(g: CanvasRenderingContext2D, list: readonly LooseShard[], t: number): void {
  const color = config.delivery.colors.shard
  for (const s of list) {
    const pulse = s.rest ? 0.5 + 0.3 * Math.sin(t * 5) : 0.7
    draw.glow(g, s.x, s.y, s.rest ? 16 : 12, color, pulse)
    g.save()
    g.translate(Math.round(s.x), Math.round(s.y))
    if (!s.rest) g.rotate(s.t * 14 * Math.sign(s.vx || 1))
    if (!drawUiSprite(g, 'icon_shard', 0, 0, 0.72)) {
      g.fillStyle = color
      g.beginPath()
      g.moveTo(0, -6)
      g.lineTo(4, 0)
      g.lineTo(0, 6)
      g.lineTo(-4, 0)
      g.closePath()
      g.fill()
    }
    g.restore()
  }
}
