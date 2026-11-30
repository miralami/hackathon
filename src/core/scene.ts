/**
 * Scene stack. Pindah layar HANYA lewat SceneManager supaya enter/exit
 * selalu seimbang (dipakai untuk reset state, audio, dsb).
 *
 * - `overlay: true` pada scene = scene di bawahnya tetap DIGAMBAR (tapi tidak
 *   di-update). Dipakai untuk pause, pilihan upgrade, dialog.
 * - `fadeTo(scene)` = replace dengan transisi gelap (fade out lalu fade in).
 */
export interface Scene {
  /** True = scene di bawahnya tetap digambar di belakang scene ini. */
  overlay?: boolean
  enter?(): void
  update(dt: number): void
  render(ctx: CanvasRenderingContext2D, alpha: number): void
  exit?(): void
}

export class SceneManager {
  private stack: Scene[] = []
  private pending: Scene | null = null
  private fadeDur = 0.3
  /** -1..1: negatif = fade in, positif = fade out. 0 = tidak ada fade. */
  private fadeT = 0

  get current(): Scene | null {
    return this.stack[this.stack.length - 1] ?? null
  }

  get depth(): number {
    return this.stack.length
  }

  /** Alpha overlay hitam transisi (0..1), digambar oleh main.ts. */
  get fadeAlpha(): number {
    return Math.min(1, Math.abs(this.fadeT))
  }

  push(scene: Scene): void {
    this.stack.push(scene)
    scene.enter?.()
  }

  replace(scene: Scene): void {
    const old = this.stack.pop()
    old?.exit?.()
    this.push(scene)
  }

  /** Replace dengan transisi fade. Abaikan bila sedang transisi. */
  fadeTo(scene: Scene, duration = 0.3): void {
    if (this.pending) return
    this.pending = scene
    this.fadeDur = Math.max(0.01, duration)
    this.fadeT = 0.0001
  }

  pop(): Scene | null {
    const old = this.stack.pop() ?? null
    old?.exit?.()
    return old
  }

  /** Kosongkan stack lalu masuk ke scene baru. */
  reset(scene: Scene): void {
    while (this.stack.length > 0) this.pop()
    this.push(scene)
  }

  update(dt: number): void {
    if (this.pending) {
      this.fadeT += dt / this.fadeDur
      if (this.fadeT >= 1) {
        const next = this.pending
        this.pending = null
        this.reset(next)
        this.fadeT = -1
      }
      return
    }
    if (this.fadeT < 0) this.fadeT = Math.min(0, this.fadeT + dt / this.fadeDur)
    this.current?.update(dt)
  }

  render(ctx: CanvasRenderingContext2D, alpha: number): void {
    let start = this.stack.length - 1
    while (start > 0 && this.stack[start]!.overlay) start--
    for (let i = Math.max(0, start); i < this.stack.length; i++) this.stack[i]!.render(ctx, alpha)
  }
}

export const scenes = new SceneManager()
