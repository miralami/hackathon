import { config } from '../config'
import { loop } from '../core/loop'

/**
 * Efek layar penuh, semuanya bisa dimatikan di `config.fx`.
 * - bloom: canvas diperkecil 1/4 lalu 1/8, diperbesar lagi dengan 'lighter'.
 *   Blur didapat dari downscale (tanpa ctx.filter), jadi jalan di semua browser.
 * - glitch: potongan horizontal digeser (untuk hit / tema "glitch").
 * - vignette + scanlines: gambar ter-cache, nyaris gratis.
 * Bloom otomatis mati bila kerja per frame > 14 ms selama 3 detik (laptop lemah).
 */

interface Viewport {
  offX: number
  offY: number
  scale: number
  dpr: number
}

export class PostFx {
  bloom: boolean = config.fx.bloom
  private vp: Viewport = { offX: 0, offY: 0, scale: 1, dpr: 1 }
  private small1: HTMLCanvasElement | null = null
  private small2: HTMLCanvasElement | null = null
  private vignette: HTMLCanvasElement | null = null
  private scan: CanvasPattern | null = null
  private glitchLeft = 0
  private glitchAmount = 0
  private slowClock = 0

  setViewport(offX: number, offY: number, scale: number, dpr: number): void {
    this.vp = { offX, offY, scale, dpr }
  }

  /** Geser potongan layar selama `duration` detik. */
  glitch(amount = 12, duration = 0.18): void {
    this.glitchAmount = Math.max(this.glitchAmount, amount)
    this.glitchLeft = Math.max(this.glitchLeft, duration)
  }

  update(dt: number): void {
    if (this.glitchLeft > 0) this.glitchLeft = Math.max(0, this.glitchLeft - dt)
    else this.glitchAmount = 0
    if (this.bloom && config.fx.autoDegrade) {
      this.slowClock = loop.cost > 14 ? this.slowClock + dt : 0
      if (this.slowClock > 3) {
        this.bloom = false
        console.info('[postfx] bloom dimatikan otomatis (frame terlalu berat)')
      }
    }
  }

  /**
   * Dipanggil main.ts setelah scene digambar, dalam transform logis.
   * `canvas` = canvas utama (sumber bloom/glitch).
   */
  apply(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
    const { w, h } = config.view
    const fx = config.fx
    if (this.bloom && fx.bloomStrength > 0) this.drawBloom(ctx, canvas, w, h, fx.bloomStrength)
    if (this.glitchLeft > 0) this.drawGlitch(ctx, canvas)
    if (fx.vignette > 0) {
      ctx.save()
      ctx.globalAlpha = fx.vignette
      ctx.drawImage(this.getVignette(w, h), 0, 0, w, h)
      ctx.restore()
    }
    if (fx.scanlines > 0) {
      const pat = this.getScan(ctx)
      if (pat) {
        ctx.save()
        ctx.globalAlpha = fx.scanlines
        ctx.fillStyle = pat
        ctx.fillRect(0, 0, w, h)
        ctx.restore()
      }
    }
  }

  private drawBloom(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, w: number, h: number, k: number): void {
    const { offX, offY, scale, dpr } = this.vp
    const s1 = (this.small1 ??= document.createElement('canvas'))
    const s2 = (this.small2 ??= document.createElement('canvas'))
    const w1 = Math.max(1, Math.round(w / 4))
    const h1 = Math.max(1, Math.round(h / 4))
    if (s1.width !== w1) {
      s1.width = w1
      s1.height = h1
      s2.width = Math.max(1, Math.round(w1 / 2))
      s2.height = Math.max(1, Math.round(h1 / 2))
    }
    const g1 = s1.getContext('2d')
    const g2 = s2.getContext('2d')
    if (!g1 || !g2) return
    g1.globalCompositeOperation = 'copy'
    g1.drawImage(canvas, offX * dpr, offY * dpr, w * scale * dpr, h * scale * dpr, 0, 0, w1, h1)
    g2.globalCompositeOperation = 'copy'
    g2.drawImage(s1, 0, 0, s2.width, s2.height)

    ctx.save()
    ctx.imageSmoothingEnabled = true
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = k * 0.5
    ctx.drawImage(s1, 0, 0, w, h)
    ctx.globalAlpha = k * 0.7
    ctx.drawImage(s2, 0, 0, w, h)
    ctx.restore()
  }

  private drawGlitch(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
    const amt = this.glitchAmount * (this.glitchLeft > 0 ? 1 : 0)
    const W = canvas.width
    const H = canvas.height
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    for (let i = 0; i < 6; i++) {
      const y = Math.random() * H
      const sh = Math.max(2, Math.random() * H * 0.06)
      const dx = (Math.random() * 2 - 1) * amt * this.vp.dpr * this.vp.scale
      ctx.drawImage(canvas, 0, y, W, sh, dx, y, W, sh)
    }
    ctx.restore()
  }

  private getVignette(w: number, h: number): HTMLCanvasElement {
    if (this.vignette) return this.vignette
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72)
    grad.addColorStop(0, 'rgba(0,0,0,0)')
    grad.addColorStop(1, 'rgba(0,0,0,1)')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    this.vignette = c
    return c
  }

  private getScan(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (this.scan) return this.scan
    const c = document.createElement('canvas')
    c.width = 1
    c.height = 3
    const g = c.getContext('2d')!
    g.fillStyle = '#000'
    g.fillRect(0, 0, 1, 1)
    this.scan = ctx.createPattern(c, 'repeat')
    return this.scan
  }
}

export const postfx = new PostFx()
