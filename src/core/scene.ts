/**
 * Scene stack. Pindah layar HANYA lewat SceneManager supaya enter/exit
 * selalu seimbang (dipakai untuk reset state, audio, dsb).
 */
export interface Scene {
  enter?(): void
  update(dt: number): void
  render(ctx: CanvasRenderingContext2D, alpha: number): void
  exit?(): void
}

export class SceneManager {
  private stack: Scene[] = []

  get current(): Scene | null {
    return this.stack[this.stack.length - 1] ?? null
  }

  get depth(): number {
    return this.stack.length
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
    this.current?.update(dt)
  }

  render(ctx: CanvasRenderingContext2D, alpha: number): void {
    this.current?.render(ctx, alpha)
  }
}

export const scenes = new SceneManager()
