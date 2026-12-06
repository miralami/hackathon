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
  | 'scan'
  | 'fail'
  | 'clear'
  | 'land'
  | 'step'
  | 'laserCharge'
  | 'laserFire'
  | 'ghostCharge'
  | 'ghostDash'
  | 'turtleWindup'
  | 'turtleRoll'
  | 'turtleBounce'
  | 'turtleCrash'
  | 'skeletonWindup'
  | 'skeletonThrust'
  | 'demonBreath'
  | 'fireballCast'
  | 'fireballBoom'
  | 'shardThrow'
  | 'shardLand'
  | 'enemyKill'
  | 'abilityUnlock'
  | 'abilityDoubleJump'
  | 'abilityDash'

const MUTE_KEY = 'muted'
const BASE = import.meta.env.BASE_URL
const MUSIC_FILE = 'ambient'

/**
 * Sampel relik (ogg hasil render REAPER, lihat public/sfx/CREDITS.md).
 * Nama lama arena tetap punya entri supaya pemanggil lama ikut berbunyi relik:
 * hit = batu + kaca, hurt = gong, levelup = accept, coin = shard.
 */
const SAMPLES: Partial<Record<SfxName, { files: string[]; gain: number }>> = {
  ui: { files: ['ui'], gain: 0.5 },
  step: { files: ['step'], gain: 0.35 },
  land: { files: ['land'], gain: 0.7 },
  jump: { files: ['jump'], gain: 0.55 },
  pickup: { files: ['pickup'], gain: 0.55 },
  shard: { files: ['shard'], gain: 0.7 },
  coin: { files: ['shard'], gain: 0.5 },
  hit: { files: ['hit'], gain: 0.8 },
  crack: { files: ['crack1', 'crack2', 'crack3'], gain: 0.7 },
  hurt: { files: ['hurt'], gain: 0.8 },
  socket: { files: ['socket'], gain: 0.75 },
  seal: { files: ['seal'], gain: 0.8 },
  warning: { files: ['warning'], gain: 0.75 },
  scan: { files: ['scan'], gain: 0.65 },
  glitch: { files: ['glitch'], gain: 0.45 },
  accept: { files: ['accept'], gain: 0.9 },
  levelup: { files: ['accept'], gain: 0.5 },
  reject: { files: ['reject'], gain: 0.8 },
  shatter: { files: ['shatter'], gain: 0.85 },
  fail: { files: ['fail'], gain: 0.55 },
  clear: { files: ['clear'], gain: 0.8 },
  turtleWindup: { files: ['turtleWindup'], gain: 0.72 },
  turtleRoll: { files: ['turtleRoll'], gain: 0.78 },
  turtleBounce: { files: ['turtleBounce'], gain: 0.75 },
  ghostCharge: { files: ['ghostCharge'], gain: 0.72 },
  ghostDash: { files: ['ghostDash'], gain: 0.78 },
  laserCharge: { files: ['laserCharge'], gain: 0.68 },
  laserFire: { files: ['laserFire'], gain: 0.78 },
  turtleCrash: { files: ['turtleCrash'], gain: 0.8 },
  skeletonWindup: { files: ['skeletonWindup'], gain: 0.65 },
  skeletonThrust: { files: ['skeletonThrust'], gain: 0.72 },
  demonBreath: { files: ['demonBreath'], gain: 0.78 },
  fireballCast: { files: ['fireballCast'], gain: 0.72 },
  fireballBoom: { files: ['fireballBoom'], gain: 0.8 },
  shardThrow: { files: ['shardThrow'], gain: 0.65 },
  shardLand: { files: ['shardLand'], gain: 0.55 },
  enemyKill: { files: ['enemyKill'], gain: 0.78 },
  abilityUnlock: { files: ['abilityUnlock'], gain: 0.8 },
  abilityDoubleJump: { files: ['abilityDoubleJump'], gain: 0.65 },
  abilityDash: { files: ['abilityDash'], gain: 0.72 },
}

/**
 * Audio relik: sampel ogg (bell, gong, batu, kaca) dengan cadangan sintesis
 * sine/triangle ber-harmonik bel (1 / 2.76 / 5.4) + echo feedback. Tidak ada
 * square/sawtooth di jalur relik. Semua panggilan aman walau audio belum siap.
 */
export class AudioSystem {
  muted = readNumber(MUTE_KEY, 0) === 1

  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private echo: GainNode | null = null
  private hall: GainNode | null = null
  private volume = 0.8
  private buffers = new Map<string, AudioBuffer>()
  private musicBuffer: AudioBuffer | null = null
  private musicNode: AudioBufferSourceNode | null = null
  private musicDrone: OscillatorNode[] = []
  private loading = false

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
      this.buildSends()
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      void this.preload()
    } catch {
      this.ctx = null
      this.master = null
    }
  }

  /** Unduh + decode semua sampel. Gagal satu file = file itu pakai sintesis. */
  async preload(): Promise<void> {
    const ctx = this.ctx
    if (!ctx || this.loading) return
    this.loading = true
    const jobs: Array<Promise<void>> = []
    const want = new Set<string>()
    for (const spec of Object.values(SAMPLES)) for (const f of spec!.files) want.add(f)
    for (const name of [...want, MUSIC_FILE]) {
      jobs.push(
        (async () => {
          try {
            const res = await fetch(`${BASE}sfx/${name}.ogg`)
            if (!res.ok) return
            const buf = await ctx.decodeAudioData(await res.arrayBuffer())
            if (name === MUSIC_FILE) this.musicBuffer = buf
            else this.buffers.set(name, buf)
          } catch {
            /* pakai sintesis */
          }
        })(),
      )
    }
    await Promise.all(jobs)
    this.loading = false
    if (this.musicWanted) this.playMusic()
  }

  /** `pitch` mengalikan semua frekuensi (mis. naik seiring combo). */
  sfx(name: SfxName, pitch = 1): void {
    if (!this.ctx || !this.master || this.muted) return
    const k = Math.max(0.25, Math.min(4, pitch))
    const spec = SAMPLES[name]
    const files = spec ? spec.files : []
    const file = files.length > 0 ? files[Math.floor(Math.random() * files.length)]! : ''
    const buf = file ? this.buffers.get(file) : undefined
    if (buf && spec) {
      this.voice(buf, spec.gain, k)
      return
    }
    this.synth(name, k)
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

  private musicWanted = false

  /** Drone kuil 40 dtk (loop). Aman dipanggil berulang. */
  startMusic(): void {
    this.musicWanted = true
    if (!this.ctx || this.muted) return
    this.playMusic()
  }

  stopMusic(): void {
    this.musicWanted = false
    try {
      this.musicNode?.stop()
    } catch {
      /* sudah berhenti */
    }
    this.musicNode = null
    for (const osc of this.musicDrone) {
      try {
        osc.stop()
      } catch {
        /* sudah berhenti */
      }
    }
    this.musicDrone = []
  }

  private playMusic(): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master || this.musicNode || this.musicDrone.length > 0) return
    if (this.musicBuffer) {
      const src = ctx.createBufferSource()
      src.buffer = this.musicBuffer
      src.loop = true
      const gain = ctx.createGain()
      gain.gain.value = 0.42
      src.connect(gain).connect(master)
      src.start()
      this.musicNode = src
      return
    }
    if (this.loading) return
    // Cadangan: drone D + A, pad pelan, tanpa arpeggio.
    const gain = ctx.createGain()
    gain.gain.value = 0.0001
    gain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 4)
    gain.connect(master)
    for (const [f, amp] of [[73.42, 1], [110, 0.55], [146.83, 0.4], [220, 0.18]] as const) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = f
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.06 + f * 0.0004
      const depth = ctx.createGain()
      depth.gain.value = 0.004 * f
      lfo.connect(depth).connect(osc.frequency)
      const g = ctx.createGain()
      g.gain.value = amp * 0.2
      osc.connect(g).connect(gain)
      osc.start()
      lfo.start()
      this.musicDrone.push(osc, lfo)
    }
  }

  // ------------------------------------------------------------------ pemutar
  private voice(buf: AudioBuffer, gain: number, rate: number): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    try {
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.playbackRate.value = rate
      const g = ctx.createGain()
      g.gain.value = gain
      src.connect(g).connect(master)
      src.start()
      src.onended = () => {
        src.disconnect()
        g.disconnect()
      }
    } catch {
      /* audio opsional */
    }
  }

  /** Bus gema + hall untuk jalur sintesis; sampel sudah punya reverb dari REAPER. */
  private buildSends(): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    try {
      const echo = ctx.createGain()
      const delay = ctx.createDelay(1)
      const fb = ctx.createGain()
      const damp = ctx.createBiquadFilter()
      delay.delayTime.value = 0.26
      fb.gain.value = 0.32
      damp.type = 'lowpass'
      damp.frequency.value = 2400
      echo.connect(delay)
      delay.connect(damp).connect(fb).connect(delay)
      delay.connect(echo)
      echo.gain.value = 0.22
      echo.connect(master)
      this.echo = echo

      const hall = ctx.createGain()
      const conv = ctx.createConvolver()
      conv.buffer = this.impulse(2.6)
      hall.gain.value = 0.5
      hall.connect(conv).connect(master)
      this.hall = hall
    } catch {
      this.echo = null
      this.hall = null
    }
  }

  /** Impulse hall katedral: derau makin meredup + ekor 2,6 dtk. */
  private impulse(seconds: number): AudioBuffer | null {
    const ctx = this.ctx
    if (!ctx) return null
    const n = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(2, n, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch)
      let lp = 0
      for (let i = 0; i < n; i++) {
        const t = i / n
        const env = Math.pow(1 - t, 2.6)
        lp += ((Math.random() * 2 - 1) - lp) * (0.22 - ch * 0.02)
        d[i] = lp * env * (i < ctx.sampleRate * 0.01 ? i / (ctx.sampleRate * 0.01) : 1)
      }
    }
    return buf
  }

  // ------------------------------------------------------- cadangan sintesis
  private synth(name: SfxName, k: number): void {
    switch (name) {
      case 'ui':
        this.thump(320 * k, 0.06, 0.1)
        this.partials(1174 * k, 0.16, 0.05)
        break
      case 'step':
        this.thump(120 * k, 0.09, 0.08)
        break
      case 'land':
        this.thump(95 * k, 0.22, 0.24)
        this.partials(146.8 * k, 0.5, 0.06)
        break
      case 'jump':
        this.thump(150 * k, 0.1, 0.05)
        break
      case 'pickup':
        this.thump(180 * k, 0.08, 0.06)
        this.partials(587 * k, 0.7, 0.1, 1)
        break
      case 'shard':
      case 'coin':
        this.partials(1174 * k, 0.45, 0.09, 0.6)
        break
      case 'crack':
      case 'hit':
        this.thump(110 * k, 0.1, 0.16)
        this.partials(1600 * k, 0.18, 0.06)
        break
      case 'hurt':
        this.gong(146 * k, 0.9, 0.14)
        break
      case 'socket':
        this.thump(80 * k, 0.16, 0.1)
        this.partials(293 * k, 0.6, 0.06, 1)
        break
      case 'seal':
        this.thump(70 * k, 0.4, 0.16)
        this.gong(110 * k, 1.4, 0.1)
        this.partials(440 * k, 1.2, 0.05, 1)
        break
      case 'warning':
        this.gong(98 * k, 1, 0.12)
        this.gong(98 * k, 1, 0.1, 0.34)
        break
      case 'scan':
        this.air(1.1, 0.06)
        this.partials(880 * k, 0.9, 0.06, 0.4)
        break
      case 'glitch':
        this.air(0.12, 0.07, 5200)
        this.thump(240 * k, 0.08, 0.05)
        break
      case 'accept':
        this.partials(587 * k, 1.6, 0.1, 0.2)
        this.partials(440 * k, 1.8, 0.07, 0.45)
        this.choir(k)
        break
      case 'reject':
        this.gong(131 * k, 1.3, 0.15)
        break
      case 'shatter':
        this.air(0.5, 0.14, 6800)
        this.thump(70 * k, 0.9, 0.18)
        this.partials(1900 * k, 0.4, 0.07, 0.1)
        break
      case 'fail':
        this.gong(98 * k, 1.8, 0.14)
        this.thump(60 * k, 1.4, 0.14)
        break
      case 'clear':
        this.partials(293 * k, 2, 0.09, 0.1)
        this.partials(587 * k, 1.7, 0.08, 0.3)
        this.choir(k)
        break
      // Musuh L5 (hanya sintesis, D minor, sine/triangle): mata mengisi lalu menembak laser; hantu merintih lalu menerjang.
      case 'laserCharge':
        this.tone('sine', 293.7 * k, 880 * k, 0.75, 0.045)
        this.tone('triangle', 146.8 * k, 440 * k, 0.75, 0.03)
        break
      case 'laserFire':
        this.tone('sine', 880 * k, 874 * k, 0.5, 0.06)
        this.tone('triangle', 440 * k, 446 * k, 0.5, 0.05)
        this.air(0.45, 0.06, 5200)
        this.thump(146.8 * k, 0.12, 0.08)
        break
      case 'ghostCharge':
        this.tone('sine', 349.2 * k, 220 * k, 0.55, 0.05)
        this.tone('sine', 352 * k, 222 * k, 0.55, 0.04)
        this.air(0.5, 0.035, 1600)
        break
      case 'ghostDash':
        this.air(0.3, 0.1, 2400)
        this.tone('sine', 587.3 * k, 174.6 * k, 0.3, 0.05)
        break
      case 'turtleWindup':
        this.thump(95 * k, 0.14, 0.15)
        this.thump(130 * k, 0.09, 0.1)
        break
      case 'turtleRoll':
        this.thump(72 * k, 0.35, 0.2)
        this.air(0.6, 0.08, 900)
        break
      case 'turtleBounce':
        this.thump(210 * k, 0.08, 0.14)
        this.partials(880 * k, 0.25, 0.07, 0.4)
        break
      case 'turtleCrash':
        this.thump(68 * k, 0.28, 0.22)
        this.partials(293.7 * k, 0.45, 0.07, 0.6)
        break
      case 'skeletonWindup':
        this.partials(740 * k, 0.14, 0.05, 0.2)
        break
      case 'skeletonThrust':
        this.air(0.18, 0.09, 3200)
        break
      case 'demonBreath':
        this.air(0.42, 0.12, 1200)
        this.thump(82 * k, 0.25, 0.16)
        break
      case 'fireballCast':
        this.air(0.22, 0.09, 1800)
        break
      case 'fireballBoom':
        this.thump(74 * k, 0.3, 0.2)
        this.air(0.32, 0.12, 1400)
        break
      case 'shardThrow':
        this.air(0.14, 0.07, 3600)
        this.partials(1400 * k, 0.18, 0.05, 0.2)
        break
      case 'shardLand':
        this.partials(1174 * k, 0.16, 0.05, 0.2)
        break
      case 'enemyKill':
        this.thump(90 * k, 0.22, 0.18)
        this.air(0.28, 0.1, 3200)
        break
      case 'abilityUnlock':
        this.partials(587 * k, 0.9, 0.1, 0.8)
        this.partials(440 * k, 1.0, 0.07, 0.6)
        break
      case 'abilityDoubleJump':
        this.air(0.16, 0.08, 2800)
        this.partials(1174 * k, 0.2, 0.05, 0.3)
        break
      case 'abilityDash':
        this.air(0.2, 0.1, 2400)
        break
      // Sisa demo arena: dibiarkan apa adanya.
      case 'shoot':
        this.tone('square', 880 * k, 420 * k, 0.08, 0.07)
        break
      case 'explode':
        this.air(0.32, 0.2, 1400)
        this.tone('sine', 130 * k, 40 * k, 0.3, 0.14)
        break
      case 'twist':
        this.air(0.2, 0.07, 2200)
        this.thump(160 * k, 0.3, 0.08)
        break
      case 'dash':
        this.air(0.14, 0.12, 3200)
        break
      case 'levelup':
        this.partials(587 * k, 1.2, 0.1, 0.2)
        this.choir(k)
        break
      case 'boss':
        this.gong(70 * k, 1.1, 0.16)
        break
    }
  }

  /** Nada ber-harmonik bel 1 / 2,76 / 5,4 dengan ekor panjang (gaya relik). */
  private partials(f0: number, dur: number, vol: number, echo = 1): void {
    const ratios = [1, 2.76, 5.4]
    const decays = [1, 0.55, 0.3]
    const amps = [1, 0.45, 0.22]
    for (let p = 0; p < ratios.length; p++) {
      const f = f0 * ratios[p]
      if (f > 15000) continue
      this.tone('sine', f, f * 0.999, dur * decays[p]!, vol * amps[p]!)
    }
    if (echo > 0 && this.echo) {
      const ctx = this.ctx
      if (ctx) {
        const send = ctx.createGain()
        send.gain.value = echo
        send.connect(this.echo)
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.frequency.value = f0
        g.gain.setValueAtTime(vol * 0.5, ctx.currentTime)
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
        osc.connect(g).connect(send)
        osc.start()
        osc.stop(ctx.currentTime + dur)
        osc.onended = () => {
          osc.disconnect()
          g.disconnect()
          send.disconnect()
        }
      }
    }
  }

  /** Gong: dua partial rendah berdetak pelan, ekor panjang. */
  private gong(f0: number, dur: number, vol: number, delay = 0): void {
    for (const [r, amp] of [[1, 1], [1.48, 0.5], [2.13, 0.28]] as const) {
      this.tone('sine', f0 * r, f0 * r * 0.985, dur, vol * amp, delay)
    }
  }

  private thump(f0: number, dur: number, vol: number): void {
    this.tone('sine', f0 * 2.2, f0 * 0.7, dur, vol)
    this.air(dur * 0.4, vol * 0.35, 800)
  }

  /** Pad choir: susunan nada D minor, serangan dan pelepasan lambat. */
  private choir(k: number): void {
    for (const f of [146.83, 220, 293.66, 349.23]) this.tone('triangle', f * k, f * k, 1.9, 0.035, 0.1)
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

  private air(dur: number, vol: number, cutoff = 2600): void {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    try {
      const length = Math.max(1, Math.floor(ctx.sampleRate * dur))
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2
      }
      const src = ctx.createBufferSource()
      src.buffer = buffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(Math.max(120, cutoff), ctx.currentTime)
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.2), ctx.currentTime + dur)
      const gain = ctx.createGain()
      gain.gain.value = vol
      const dest = this.hall ?? master
      src.connect(filter).connect(gain).connect(dest)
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


