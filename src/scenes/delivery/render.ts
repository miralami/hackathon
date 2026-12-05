import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import { drawLevel } from './level'
import { drawReceiver } from './receiver'
import type { DeliveryView } from './types'

/**
 * Pemilik: Low-spec + HUD (#3). Gambar dunia ke canvas offscreen yang ukurannya
 * mengikuti damage (low-spec), lalu perbesar tanpa smoothing. Fisika tidak tersentuh.
 * TODO #3: efek per state lewat corruption.ts, retakan artefak per state.
 */
export class WorldRenderer {
  private off = document.createElement('canvas')

  render(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
    const { w, h } = config.view
    const tiers = config.delivery.lowSpec
    const tier = tiers.find((t) => v.relic.damage >= t.min) ?? tiers[tiers.length - 1]!
    if (this.off.width !== tier.w || this.off.height !== tier.h) {
      this.off.width = tier.w
      this.off.height = tier.h
    }
    const g = this.off.getContext('2d')
    if (!g) return
    g.setTransform(tier.w / w, 0, 0, tier.h / h, 0, 0)
    drawWorld(g, v)
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(this.off, 0, 0, w, h)
    ctx.restore()
  }
}

function drawWorld(g: CanvasRenderingContext2D, v: DeliveryView): void {
  g.fillStyle = config.palette.bg
  g.fillRect(0, 0, config.view.w, config.view.h)
  drawLevel(g, v.level)
  drawReceiver(g, v.receiver)
  drawCourier(g, v.courier, v.facing)
}

/** Kurir: kotak teal dengan "mata" ke arah hadap. */
export function drawCourier(ctx: CanvasRenderingContext2D, b: PlatformBody, facing: number): void {
  ctx.fillStyle = config.delivery.colors.courier
  ctx.fillRect(b.x, b.y, b.w, b.h)
  ctx.fillStyle = config.palette.bg
  ctx.fillRect(b.x + b.w / 2 + facing * 4 - 2, b.y + 5, 4, 4)
}
