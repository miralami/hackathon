/**
 * Perekam input per frame. Hasilnya diputar ulang sebagai ghost
 * (tema "loop" / time loop). Fixed 60 Hz supaya rekaman konsisten.
 */

export const RECORD_HZ = 60

export interface RecordedFrame {
  /** Input gerak setelah remap (-1..1). */
  ax: number
  ay: number
  /** Posisi bidik dalam koordinat logis. */
  aimX: number
  aimY: number
  fire: boolean
  /** Posisi pemain saat frame ini, untuk ghost yang akurat. */
  x: number
  y: number
}

export class Recorder {
  private buffer: RecordedFrame[] = []
  private limit = 600
  private active = false

  /** Mulai rekaman baru (default 10 detik). */
  start(maxFrames = RECORD_HZ * 10): void {
    this.buffer.length = 0
    this.limit = Math.max(1, Math.floor(maxFrames))
    this.active = true
  }

  stop(): void {
    this.active = false
  }

  capture(frame: RecordedFrame): void {
    if (!this.active) return
    if (this.buffer.length >= this.limit) {
      this.active = false
      return
    }
    this.buffer.push({
      ax: frame.ax,
      ay: frame.ay,
      aimX: frame.aimX,
      aimY: frame.aimY,
      fire: frame.fire,
      x: frame.x,
      y: frame.y,
    })
  }

  clear(): void {
    this.buffer.length = 0
    this.active = false
  }

  frameAt(index: number): RecordedFrame | null {
    return this.buffer[index] ?? null
  }

  /** Posisi ghost pada waktu t (detik), diinterpolasi antar frame. */
  sampleAt(t: number): { x: number; y: number; fire: boolean } | null {
    if (this.buffer.length === 0) return null
    const pos = Math.max(0, t) * RECORD_HZ
    const i = Math.floor(pos)
    const a = this.buffer[Math.min(i, this.buffer.length - 1)]!
    const b = this.buffer[Math.min(i + 1, this.buffer.length - 1)]!
    const f = pos - i
    return {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      fire: a.fire,
    }
  }

  get frames(): readonly RecordedFrame[] {
    return this.buffer
  }

  get length(): number {
    return this.buffer.length
  }

  get recording(): boolean {
    return this.active
  }

  get seconds(): number {
    return this.buffer.length / RECORD_HZ
  }
}

export const recorder = new Recorder()
