import { config } from '../config'
import { loop } from '../core/loop'
import { rand } from '../core/math'

interface FloatText {
  x: number
  y: number
  text: string
  color: string
  life: number
  maxLife: number
}

const MAX_TEXTS = 32

/** Rasa "berat" pada aksi: shake, flash, hit-stop, floating text. */
export class Juice {
  shakeAmount = 0
  flashAlpha = 0

  private flashColor = '#ffffff'
  private flashLeft = 0
  private flashDuration = 0
  private flashPeak = 0
  private texts: FloatText[] = []

  /** Zoom sesaat (0.05 = 5%), kembali sendiri. */
  zoom = 0
  private slowLeft = 0

  shake(amount: number): void {
    this.shakeAmount = Math.min(26, this.shakeAmount + amount)
  }

  /** Zoom-in kecil yang memantul kembali, untuk momen besar. */
  punch(amount = 0.04): void {
    this.zoom = Math.min(0.15, this.zoom + amount)
  }

  /** Gerak lambat: timeScale = scale selama `seconds` (waktu nyata). */
  slowMo(scale = 0.3, seconds = 0.4): void {
    loop.timeScale = Math.min(loop.timeScale, Math.max(0.05, scale))
    this.slowLeft = Math.max(this.slowLeft, seconds)
  }

  flash(color: string, duration = 0.12, alpha = 0.35): void {
    this.flashColor = color
    this.flashDuration = Math.max(0.001, duration)
    this.flashLeft = this.flashDuration
    this.flashPeak = alpha
    this.flashAlpha = alpha
  }

  /** Bekukan update sebentar (delegasi ke loop). */
  hitStop(seconds: number): void {
    loop.hitStop(seconds)
  }

  text(x: number, y: number, str: string, color: string = config.palette.fg): void {
    if (this.texts.length >= MAX_TEXTS) this.texts.shift()
    this.texts.push({ x, y, text: str, color, life: 0.8, maxLife: 0.8 })
  }

  update(dt: number): void {
    if (this.slowLeft > 0) {
      // dt di sini sudah diperlambat; bagi timeScale untuk waktu nyata.
      this.slowLeft -= dt / Math.max(0.05, loop.timeScale)
      if (this.slowLeft <= 0) loop.timeScale = 1
    }
    if (this.zoom > 0) {
      this.zoom *= Math.exp(-7 * dt)
      if (this.zoom < 0.001) this.zoom = 0
    }
    if (this.shakeAmount > 0) {
      this.shakeAmount *= Math.exp(-8 * dt)
      if (this.shakeAmount < 0.1) this.shakeAmount = 0
    }

    if (this.flashLeft > 0) {
      this.flashLeft = Math.max(0, this.flashLeft - dt)
      this.flashAlpha = this.flashPeak * (this.flashLeft / this.flashDuration)
    } else {
      this.flashAlpha = 0
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i]!
      t.life -= dt
      t.y -= 40 * dt
      if (t.life <= 0) this.texts.splice(i, 1)
    }
  }

  /** Harus dipanggil di dalam ctx.save() / ctx.restore() pemanggil. */
  applyShake(ctx: CanvasRenderingContext2D): void {
    if (this.zoom > 0) {
      const { w, h } = config.view
      const z = 1 + this.zoom
      ctx.translate(w / 2, h / 2)
      ctx.scale(z, z)
      ctx.translate(-w / 2, -h / 2)
    }
    if (this.shakeAmount < 0.1) return
    ctx.translate(rand(-1, 1) * this.shakeAmount, rand(-1, 1) * this.shakeAmount)
  }

  /** Digambar setelah restore, dalam koordinat logis. */
  renderOverlay(ctx: CanvasRenderingContext2D): void {
    if (this.flashAlpha > 0.002) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, this.flashAlpha)
      ctx.fillStyle = this.flashColor
      ctx.fillRect(0, 0, config.view.w, config.view.h)
      ctx.restore()
    }

    if (this.texts.length === 0) return
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `600 16px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif`
    for (const t of this.texts) {
      const a = Math.max(0, Math.min(1, t.life / t.maxLife))
      ctx.globalAlpha = a
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      ctx.fillText(t.text, t.x + 1, t.y + 2)
      ctx.fillStyle = t.color
      ctx.fillText(t.text, t.x, t.y)
    }
    ctx.restore()
  }

  reset(): void {
    this.shakeAmount = 0
    this.flashAlpha = 0
    this.flashLeft = 0
    this.flashPeak = 0
    this.texts.length = 0
    this.zoom = 0
    this.slowLeft = 0
    loop.timeScale = 1
  }
}

export const juice = new Juice()
