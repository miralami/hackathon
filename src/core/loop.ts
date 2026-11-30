export interface LoopHooks {
  /** Dipanggil dengan dt tetap (detik). */
  update(dt: number): void
  /** Dipanggil sekali per frame; `alpha` = fraksi antar step (0..1). */
  render(ctx: CanvasRenderingContext2D, alpha: number): void
}

const MAX_FRAME = 0.25
const MAX_STEPS = 5

/**
 * Fixed timestep: update selalu 60 Hz, render mengikuti refresh layar.
 * Hit-stop memperlambat/menghentikan update tanpa memblokir render.
 */
export class Loop {
  readonly step: number
  fps = 60
  /** Rata-rata waktu kerja CPU per frame (ms), update + render. Tidak terpengaruh tab tersembunyi. */
  cost = 0
  /** 0 = freeze, 1 = normal. */
  timeScale = 1

  private ctx: CanvasRenderingContext2D | null = null
  private hooks: LoopHooks | null = null
  private acc = 0
  private last = 0
  private raf = 0
  private running = false
  private hitStopLeft = 0
  private frames = 0
  private fpsClock = 0

  constructor(step = 1 / 60) {
    this.step = step
  }

  attach(ctx: CanvasRenderingContext2D, hooks: LoopHooks): void {
    this.ctx = ctx
    this.hooks = hooks
  }

  start(): void {
    if (this.running || !this.hooks || !this.ctx) return
    this.running = true
    this.last = performance.now()
    this.acc = 0
    this.raf = requestAnimationFrame(this.frame)
  }

  stop(): void {
    this.running = false
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  get isRunning(): boolean {
    return this.running
  }

  /** Bekukan update sebentar untuk memberi "berat" pada tabrakan. */
  hitStop(seconds: number): void {
    this.hitStopLeft = Math.max(this.hitStopLeft, seconds)
  }

  private frame = (now: number): void => {
    if (!this.running) return
    this.raf = requestAnimationFrame(this.frame)

    let dt = (now - this.last) / 1000
    this.last = now
    if (!Number.isFinite(dt) || dt < 0) dt = 0
    if (dt > MAX_FRAME) dt = MAX_FRAME

    this.frames++
    this.fpsClock += dt
    if (this.fpsClock >= 0.5) {
      this.fps = Math.round(this.frames / this.fpsClock)
      this.frames = 0
      this.fpsClock = 0
    }

    if (this.hitStopLeft > 0) {
      this.hitStopLeft = Math.max(0, this.hitStopLeft - dt)
      dt = 0
    }

    const t0 = performance.now()
    this.acc += dt * this.timeScale
    let steps = 0
    while (this.acc >= this.step && steps < MAX_STEPS) {
      this.hooks!.update(this.step)
      this.acc -= this.step
      steps++
    }
    if (steps === MAX_STEPS) this.acc = 0

    this.hooks!.render(this.ctx!, this.acc / this.step)
    this.cost += (performance.now() - t0 - this.cost) * 0.05
  }
}

export const loop = new Loop()
