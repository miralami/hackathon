import { config } from '../../config'
import { draw } from '../../systems/draw'
import type { PlatformBody } from '../../systems/platformer'
import type { Artifact } from './artifact'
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
    const tier = tiers.find((t) => v.artifact.damage >= t.min) ?? tiers[tiers.length - 1]!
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
  if (v.artifactState !== 'SHATTERED') drawArtifact(g, v.artifact)
}

/** Kurir: kotak teal dengan "mata" ke arah hadap. */
export function drawCourier(ctx: CanvasRenderingContext2D, b: PlatformBody, facing: number): void {
  ctx.fillStyle = config.delivery.colors.courier
  ctx.fillRect(b.x, b.y, b.w, b.h)
  ctx.fillStyle = config.palette.bg
  ctx.fillRect(b.x + b.w / 2 + facing * 4 - 2, b.y + 5, 4, 4)
}

/** Artefak: kotak kaca kebiruan dengan glow. */
export function drawArtifact(ctx: CanvasRenderingContext2D, a: Artifact): void {
  const b = a.body
  const glass = config.delivery.colors.glass
  draw.glow(ctx, b.x + b.w / 2, b.y + b.h / 2, 26, glass, 0.45)
  ctx.fillStyle = 'rgba(143, 211, 255, 0.35)'
  ctx.fillRect(b.x, b.y, b.w, b.h)
  ctx.strokeStyle = glass
  ctx.lineWidth = 2
  ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2)
  ctx.fillStyle = glass
  ctx.fillRect(b.x + 4, b.y + 4, 3, 3)
}
