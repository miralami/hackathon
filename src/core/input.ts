import type { Vec2 } from './math'

export type PointerMapper = (clientX: number, clientY: number) => Vec2

/**
 * Input terpusat. Scene membaca state (isDown / wasPressed), tidak memasang
 * listener sendiri. `endFrame()` dipanggil main di akhir tiap step update, jadi wasPressed
 * hanya berlaku di update (bukan di render).
 */
export class Input {
  /** Posisi pointer dalam koordinat logis game. */
  readonly pos: Vec2 = { x: 0, y: 0 }
  mouseDown = false
  mousePressed = false
  mouseReleased = false
  /** Jenis pointer terakhir: mouse / touch / pen. */
  pointerType: 'mouse' | 'touch' | 'pen' = 'mouse'
  /** True setelah ada interaksi pertama (dipakai untuk unlock audio). */
  interacted = false

  private keys = new Set<string>()
  private pressed = new Set<string>()
  private released = new Set<string>()
  private mapper: PointerMapper = () => ({ x: 0, y: 0 })
  private el: HTMLElement | null = null
  private bound = false

  attach(el: HTMLElement, mapper: PointerMapper): void {
    this.destroy()
    this.el = el
    this.mapper = mapper
    if (typeof window === 'undefined') return
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.onBlur)
    window.addEventListener('pointermove', this.onPointerMove, { passive: true })
    window.addEventListener('pointerdown', this.onPointerDown)
    window.addEventListener('pointerup', this.onPointerUp)
    window.addEventListener('pointercancel', this.onPointerUp)
    this.bound = true
  }

  destroy(): void {
    if (!this.bound || typeof window === 'undefined') return
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('blur', this.onBlur)
    window.removeEventListener('pointermove', this.onPointerMove)
    window.removeEventListener('pointerdown', this.onPointerDown)
    window.removeEventListener('pointerup', this.onPointerUp)
    window.removeEventListener('pointercancel', this.onPointerUp)
    this.bound = false
    this.el = null
  }

  isDown(...codes: string[]): boolean {
    for (const c of codes) if (this.keys.has(c)) return true
    return false
  }

  wasPressed(...codes: string[]): boolean {
    for (const c of codes) if (this.pressed.has(c)) return true
    return false
  }

  wasReleased(...codes: string[]): boolean {
    for (const c of codes) if (this.released.has(c)) return true
    return false
  }

  /** -1, 0, atau 1 dari WASD / panah. */
  axisX(): number {
    const left = this.isDown('KeyA', 'ArrowLeft') ? 1 : 0
    const right = this.isDown('KeyD', 'ArrowRight') ? 1 : 0
    return right - left
  }

  axisY(): number {
    const up = this.isDown('KeyW', 'ArrowUp') ? 1 : 0
    const down = this.isDown('KeyS', 'ArrowDown') ? 1 : 0
    return down - up
  }

  /** Dipanggil di akhir frame: reset edge-triggered state. */
  endFrame(): void {
    this.pressed.clear()
    this.released.clear()
    this.mousePressed = false
    this.mouseReleased = false
  }

  /** Lepas semua tombol (mis. saat window kehilangan fokus). */
  clear(): void {
    this.keys.clear()
    this.pressed.clear()
    this.released.clear()
    this.mouseDown = false
    this.mousePressed = false
    this.mouseReleased = false
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    this.interacted = true
    // Cegah halaman ikut scroll (iframe itch.io).
    if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    this.keys.add(e.code)
    this.pressed.add(e.code)
  }

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code)
    this.released.add(e.code)
  }

  private onBlur = (): void => this.clear()

  private onPointerMove = (e: PointerEvent): void => {
    this.setPos(e)
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.interacted = true
    this.setPos(e)
    if (e.pointerType === 'touch' || e.pointerType === 'pen') this.pointerType = e.pointerType
    else this.pointerType = 'mouse'
    if (e.button !== undefined && e.button > 0) return
    this.mouseDown = true
    this.mousePressed = true
    this.el?.focus?.()
  }

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.mouseDown) return
    this.setPos(e)
    this.mouseDown = false
    this.mouseReleased = true
  }

  private setPos(e: PointerEvent): void {
    const p = this.mapper(e.clientX, e.clientY)
    this.pos.x = p.x
    this.pos.y = p.y
  }
}

export const input = new Input()
