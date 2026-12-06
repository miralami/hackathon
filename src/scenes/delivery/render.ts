import { config } from '../../config'
import { draw } from '../../systems/draw'
import type { PlatformBody } from '../../systems/platformer'
import { drawBackgroundArt, drawCourierArt, drawGrassFront, drawRelicArt, relicHold } from './art'
import { bridgeSag } from './bridgeArt'
import { crackJitter, drawCrackFx } from './crackfx'
import { drawEnemies } from './enemyArt'
import { drawLooseShards } from './shardArt'
import { drawLevel } from './level'
import { drawReceiver } from './receiver'
import type { DeliveryView } from './types'

/**
 * Pemilik: Low-spec + HUD (#3). Gambar dunia ke canvas offscreen yang ukurannya
 * mengikuti damage (low-spec), lalu perbesar tanpa smoothing. Fisika tidak tersentuh.
 * Relik digambar di dunia (ikut pecah resolusi), retakan per state. Warna/glitch/getaran per state: crackfx.ts.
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
    const j = crackJitter(v.relic.damage, v.time)
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(this.off, j.x, j.y, w, h)
    ctx.restore()
    drawCrackFx(ctx, this.off, v.relic.damage, v.time)
  }
}

function drawWorld(g: CanvasRenderingContext2D, v: DeliveryView): void {
  if (!drawBackgroundArt(g)) {
    g.fillStyle = config.palette.bg
    g.fillRect(0, 0, config.view.w, config.view.h)
  }
  const map = v.level.map
  drawLevel(g, v.level, v.time)
  drawReceiver(g, v.receiver, v.time)
  drawEnemies(g, v.enemies, v.time, map)
  drawLooseShards(g, v.loose, v.time)
  // Kebal setelah kena musuh: kurir berkedip.
  const blink = v.enemies.some((e) => e.hitCool > 0) && Math.floor(v.time * 14) % 2 === 0
  if (!blink) {
    // Kurir dan relik ikut lekukan papan jembatan (collision tetap padat per tile).
    const sag = bridgeSag(map, v.courier.x + v.courier.w / 2, v.courier.y + v.courier.h)
    g.save()
    g.translate(0, sag)
    drawCourier(g, v.courier, v.facing, v.time)
    if (v.artifactState !== 'SHATTERED') drawRelic(g, v.courier, v.facing, v.relic.damage, v.time)
    g.restore()
  }
  drawGrassFront(g, map)
}

/** Kurir: kotak teal dengan "mata" ke arah hadap dan tali tas. */
export function drawCourier(ctx: CanvasRenderingContext2D, b: PlatformBody, facing: number, t = 0): void {
  if (drawCourierArt(ctx, b, facing, t)) return
  ctx.fillStyle = config.delivery.colors.courier
  ctx.fillRect(b.x, b.y, b.w, b.h)
  ctx.fillStyle = config.palette.bg
  ctx.fillRect(b.x + b.w / 2 + facing * 4 - 2, b.y + 5, 4, 4)
  ctx.fillRect(b.x + 2, b.y + 11, b.w - 4, 2)
}

/**
 * Relik dipegang di depan kurir (sisi arah hadap): kristal kaca bercahaya. Retakan
 * bertambah per state (garis tebal 2px supaya tetap terlihat di 320x180).
 */
export function drawRelic(ctx: CanvasRenderingContext2D, b: PlatformBody, facing: number, dmg: number, t: number): void {
  const glass = config.delivery.colors.glass
  if (drawRelicArt(ctx, b, facing, dmg, t)) return
  const { x, y } = relicHold(b, facing, t)
  const r = 9
  draw.glow(ctx, x, y, 22, glass, 0.35 + Math.min(0.4, dmg / 200))
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.lineTo(x + r * 0.75, y)
  ctx.lineTo(x, y + r)
  ctx.lineTo(x - r * 0.75, y)
  ctx.closePath()
  ctx.fillStyle = 'rgba(143, 211, 255, 0.55)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = glass
  ctx.stroke()
  const s = config.delivery.states
  const cracks = dmg >= s.critical ? 3 : dmg >= s.cracked ? 2 : dmg >= s.chipped ? 1 : 0
  ctx.strokeStyle = config.palette.bg
  ctx.beginPath()
  if (cracks >= 1) { ctx.moveTo(x - 2, y - r + 2); ctx.lineTo(x + 1, y - 1); ctx.lineTo(x - 1, y + 3) }
  if (cracks >= 2) { ctx.moveTo(x + r * 0.6, y); ctx.lineTo(x + 1, y - 1) }
  if (cracks >= 3) { ctx.moveTo(x - r * 0.6, y + 1); ctx.lineTo(x - 1, y + 3); ctx.lineTo(x + 1, y + r - 2) }
  ctx.stroke()
}
