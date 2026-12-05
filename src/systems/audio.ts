import { readNumber, writeNumber } from '../core/storage'

export type SfxName =
  | 'shoot'
  | 'hit'
  | 'hurt'
  | 'explode'
  | 'pickup'
  | 'ui'
  | 'twist'
  | 'dash'
  | 'levelup'
  | 'boss'
  | 'jump'
  | 'coin'
  | 'crack'
  | 'accept'
  | 'reject'
  | 'shatter'
  | 'glitch'
  | 'shard'
  | 'socket'
  | 'seal'
  | 'warning'

const MUTE_KEY = 'muted'
const MUSIC_NOTES = [220, 261.63, 329.63, 392, 329.63, 261.63]

/**
 * Audio sintetis 100% (tanpa file). Semua pemanggilan aman: kalau Web Audio
 * tidak tersedia atau belum di-unlock, fungsi hanya diam.
 */
export class AudioSystem {
  muted = readNumber(MUTE_KEY, 0) === 1

  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private volume = 0.8
  private musicTimer: ReturnType<typeof setInterval> | null = null
  private musicStep = 0

  get ready(): boolean {
    return this.ctx !== null
  }

  /** Panggil dari gesture pertama pengguna (kebijakan autoplay). */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
      return
    }
    try {
      const w = window as Window & { webkitAudioContext?: typeof AudioContext }
      const Ctor = window.AudioContext ?? w.webkitAudioContext
      if (!Ctor) return
      const ctx = new Ctor()
      const master = ctx.createGain()
      master.gain.value = this.muted ? 0 : this.volume
      master.connect(ctx.destination)
      this.ctx = ctx
      this.master = master
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    } catch {
      this.ctx = null
      this.master = null
    }
  }

  /** `pitch` mengalikan semua frekuensi (mis. naik seiring combo). */
  sfx(name: SfxName, pitch = 1): void {
    if (!this.ctx || !this.master || this.muted) return
    const k = Math.max(0.25, Math.min(4, pitch))
    const t = (type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0): void =>
      this.tone(type, f0 * k, f1 * k, dur, vol, delay)
    switch (name) {
      case 'shoot':
        t('square', 880, 420, 0.08, 0.07)
        break
      case 'hit':
        t('triangle', 560, 240, 0.09, 0.12)
        break
      case 'hurt':
        t('sawtooth', 240, 70, 0.28, 0.15)
        this.noise(0.16, 0.1, 900)
        break
      case 'explode':
        this.noise(0.32, 0.22, 1400)
        t('sine', 130, 40, 0.3, 0.14)
        break
      case 'pickup':
        t('sine', 660, 1320, 0.12, 0.11)
        break
      case 'ui':
        t('sine', 440, 660, 0.07, 0.08)
        break
      case 'twist':
        t('sawtooth', 160, 720, 0.32, 0.11)
        this.noise(0.2, 0.07, 2200)
        break
      case 'dash':
        this.noise(0.14, 0.12, 3200)
        t('sine', 300, 900, 0.12, 0.06)
        break
      case 'levelup':
        t('square', 523, 523, 0.1, 0.07)
        t('square', 659, 659, 0.1, 0.07, 0.09)
        t('square', 784, 784, 0.1, 0.07, 0.18)
        t('square', 1047, 1047, 0.22, 0.08, 0.27)
        break
      case 'boss':
        t('sawtooth', 70, 55, 0.9, 0.16)
        t('sawtooth', 105, 82, 0.9, 0.1)
        this.noise(0.6, 0.08, 600)
        break
      case 'jump':
        t('square', 300, 620, 0.1, 0.06)
        break
      case 'coin':
        t('square', 988, 988, 0.05, 0.06)
        t('square', 1319, 1319, 0.14, 0.06, 0.05)
        break
      // Fragile Delivery: kaca retak, kepingan, soket, segel.
      case 'crack':
        this.noise(0.07, 0.14, 5200 * k)
        t('triangle', 1800, 700, 0.06, 0.07)
        break
      case 'shard':
        this.noise(0.1, 0.12, 6000)
        t('sine', 1568, 2093, 0.1, 0.08)
        t('sine', 2637, 2637, 0.18, 0.05, 0.06)
        break
      case 'socket':
        t('square', 330, 330, 0.06, 0.06)
        t('sine', 660, 990, 0.16, 0.08, 0.05)
        break
      case 'seal':
        t('sawtooth', 110, 440, 0.4, 0.08)
        t('sine', 880, 1320, 0.25, 0.05, 0.12)
        this.noise(0.25, 0.05, 1800)
        break
      case 'accept':
        t('sine', 523, 523, 0.14, 0.08)
        t('sine', 784, 784, 0.14, 0.08, 0.12)
        t('sine', 1047, 1047, 0.35, 0.09, 0.24)
        break
      case 'reject':
        t('square', 220, 220, 0.12, 0.07)
        t('square', 165, 165, 0.22, 0.07, 0.13)
        break
      case 'shatter':
        this.noise(0.6, 0.24, 7000)
        t('triangle', 2400, 300, 0.5, 0.08)
        t('sine', 90, 40, 0.6, 0.14)
        break
      case 'glitch':
        t('square', 1200, 180, 0.08, 0.05)
        t('square', 400, 1600, 0.06, 0.04, 0.07)
        break
      case 'warning':
        t('square', 880, 880, 0.1, 0.06)
        t('square', 660, 660, 0.1, 0.06, 0.16)
        t('square', 880, 880, 0.1, 0.06, 0.32)
        break
    }
  }

  setMuted(value: boolean): void {
    this.muted = value
    writeNumber(MUTE_KEY, value ? 1 : 0)
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(value ? 0 : this.volume, this.ctx.currentTime, 0.02)
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted)
    return this.muted
  }

  setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value))
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02)
    }
  }

  /** Arpeggio lambat, volumenya kecil. Aman dipanggil berulang. */
  startMusic(): void {
    if (this.musicTimer !== null) return
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.muted) return
      const note = MUSIC_NOTES[this.musicStep % MUSIC_NOTES.length]!
      this.musicStep++
      this.tone('sine', note, note, 0.3, 0.045)
    }, 380)
  }

  stopMusic(): void {
    if (this.musicTimer === null) return
    clearInterval(this.musicTimer)
    this.musicTimer = null
  }

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    try {
      const now = ctx.currentTime + delay
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(Math.max(1, f0), now)
      if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), now + dur)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), now + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur)
      osc.connect(gain).connect(master)
      osc.start(now)
      osc.stop(now + dur + 0.02)
      osc.onended = () => {
        osc.disconnect()
        gain.disconnect()
      }
    } catch {
      /* audio opsional */
    }
  }

  private noise(dur: number, vol: number, cutoff: number): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    try {
      const length = Math.max(1, Math.floor(ctx.sampleRate * dur))
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length)
      }
      const src = ctx.createBufferSource()
      src.buffer = buffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(Math.max(120, cutoff), ctx.currentTime)
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(80, cutoff * 0.25),
        ctx.currentTime + dur,
      )
      const gain = ctx.createGain()
      gain.gain.value = vol
      src.connect(filter).connect(gain).connect(master)
      src.start()
      src.onended = () => {
        src.disconnect()
        filter.disconnect()
        gain.disconnect()
      }
    } catch {
      /* audio opsional */
    }
  }
}

export const audio = new AudioSystem()
