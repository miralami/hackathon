/**
 * Grid latar yang melengkung saat ada ledakan (gaya Geometry Wars).
 * Titik-titik pegas kembali ke posisi asal; murah (~250 titik).
 *
 *   warpGrid.init(960, 540, 40)
 *   warpGrid.impulse(x, y, 600, 120)   // dorong keluar (negatif = tarik masuk)
 *   warpGrid.update(dt); warpGrid.render(ctx, color)
 */
export class WarpGrid {
  private cols = 0
  private rows = 0
  private gap = 40
  /** [ox, oy, x, y, vx, vy] per titik. */
  private pts = new Float32Array(0)
  stiffness = 38
  damping = 6

  init(w: number, h: number, gap = 40): void {
    this.gap = gap
    this.cols = Math.ceil(w / gap) + 1
    this.rows = Math.ceil(h / gap) + 1
    this.pts = new Float32Array(this.cols * this.rows * 6)
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const i = (r * this.cols + c) * 6
        this.pts[i] = this.pts[i + 2] = c * gap
        this.pts[i + 1] = this.pts[i + 3] = r * gap
      }
    }
  }

  reset(): void {
    const p = this.pts
    for (let i = 0; i < p.length; i += 6) {
      p[i + 2] = p[i]
      p[i + 3] = p[i + 1]
      p[i + 4] = p[i + 5] = 0
    }
  }

  /** Dorongan radial. force > 0 = keluar, < 0 = ke dalam. */
  impulse(x: number, y: number, force: number, radius: number): void {
    const p = this.pts
    const r2 = radius * radius
    for (let i = 0; i < p.length; i += 6) {
      const dx = p[i + 2] - x
      const dy = p[i + 3] - y
      const d2 = dx * dx + dy * dy
      if (d2 > r2 || d2 < 0.01) continue
      const d = Math.sqrt(d2)
      const f = (force * (1 - d / radius)) / d
      p[i + 4] += dx * f
      p[i + 5] += dy * f
    }
  }

  update(dt: number): void {
    const p = this.pts
    const k = this.stiffness
    const damp = Math.exp(-this.damping * dt)
    for (let i = 0; i < p.length; i += 6) {
      p[i + 4] = (p[i + 4] + (p[i] - p[i + 2]) * k * dt) * damp
      p[i + 5] = (p[i + 5] + (p[i + 1] - p[i + 3]) * k * dt) * damp
      p[i + 2] += p[i + 4] * dt
      p[i + 3] += p[i + 5] * dt
    }
  }

  render(ctx: CanvasRenderingContext2D, color: string, alpha = 0.6, width = 1): void {
    if (this.pts.length === 0) return
    const p = this.pts
    const { cols, rows } = this
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 6
        if (c === 0) ctx.moveTo(p[i + 2], p[i + 3])
        else ctx.lineTo(p[i + 2], p[i + 3])
      }
    }
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const i = (r * cols + c) * 6
        if (r === 0) ctx.moveTo(p[i + 2], p[i + 3])
        else ctx.lineTo(p[i + 2], p[i + 3])
      }
    }
    ctx.stroke()
    ctx.restore()
  }
}

export const warpGrid = new WarpGrid()
