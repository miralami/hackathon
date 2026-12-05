/**
 * Pembuat lapisan suara (layer) untuk Fragile Delivery.
 *
 * Keluaran:
 *   audio-src/layers/*.wav        layer kering (mono, 44.1 kHz, 16-bit)
 *   audio-src/fragile-delivery-sfx.rpp  proyek REAPER: track per SFX + satu region per SFX
 *
 * Body organik = rekaman CC0 di audio-src/src (dipotong, digeser nadanya, disamakan levelnya).
 * Lapisan bernada (bell, choir, sub, taiko) disintesis di kunci D (D minor / D Dorian) dengan
 * harmonik bell 1 / 2.76 / 5.4 / 8.93 supaya semua SFX satu keluarga nada.
 * Reverb hall, level, dan render dilakukan di REAPER (lihat tools/audio/README.md).
 *
 * Jalankan: node tools/audio/make-audio.mjs
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const SR = 44100
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const SRC = join(ROOT, 'audio-src', 'src')
const LAYERS = join(ROOT, 'audio-src', 'layers')

// ---------------------------------------------------------------- util audio
const TAU = Math.PI * 2
const dur = (x) => x.length / SR

function decode(file) {
  const buf = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-f', 'f32le', '-acodec', 'pcm_f32le', '-ar', String(SR), '-ac', '1', '-'],
    { maxBuffer: 1 << 30 },
  )
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4))
}

/** Potong jendela [a,b) dari rekaman, geser nada dengan rasio resample, samakan puncak. */
function slice(x, a, b, { pitch = 0, peak = 0.7 } = {}) {
  const rate = Math.pow(2, pitch / 12)
  const i0 = Math.round(a * SR)
  const i1 = Math.min(x.length, Math.round(b * SR))
  const n = Math.max(1, Math.floor((i1 - i0) / rate))
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const p = i0 + i * rate
    const k = Math.floor(p)
    const f = p - k
    const s0 = x[k] ?? 0
    const s1 = x[k + 1] ?? s0
    out[i] = s0 + (s1 - s0) * f
  }
  fade(out, 0.004, 0.02)
  return scale(out, peak)
}

function scale(x, peak) {
  let m = 0
  for (const v of x) m = Math.max(m, Math.abs(v))
  if (m < 1e-6) return x
  const g = peak / m
  for (let i = 0; i < x.length; i++) x[i] *= g
  return x
}

function fade(x, inS = 0.004, outS = 0.02) {
  const a = Math.max(1, Math.round(inS * SR))
  const b = Math.max(1, Math.round(outS * SR))
  for (let i = 0; i < Math.min(a, x.length); i++) x[i] *= i / a
  for (let i = 0; i < Math.min(b, x.length); i++) x[x.length - 1 - i] *= i / b
  return x
}

/** Geser waktu secara linear (at>0 = sisipkan senyap). */
function delay(x, at) {
  const n = Math.max(0, Math.round(at * SR))
  if (n === 0) return x
  const out = new Float32Array(n + x.length)
  out.set(x, n)
  return out
}

function mix(a, b, gain = 1) {
  const n = Math.max(a.length, b.length)
  const out = new Float32Array(n)
  out.set(a)
  for (let i = 0; i < b.length; i++) out[i] += b[i] * gain
  return out
}

/** Biquad RBJ: 'lp' | 'hp' | 'bp'. */
function biquad(x, type, f, q = 0.707) {
  const w = (TAU * f) / SR
  const cos = Math.cos(w)
  const alpha = Math.sin(w) / (2 * q)
  let b0, b1, b2
  if (type === 'lp') { b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2 }
  else if (type === 'hp') { b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2 }
  else { b0 = alpha; b1 = 0; b2 = -alpha }
  const a0 = 1 + alpha
  const a1 = -2 * cos
  const a2 = 1 - alpha
  const out = new Float32Array(x.length)
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; out[i] = y
  }
  return out
}

function noise(n, seed = 1) {
  let s = seed >>> 0
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    s = (s * 1664525 + 1013904223) >>> 0
    out[i] = (s / 4294967296) * 2 - 1
  }
  return out
}

// ------------------------------------------------------- instrumen sintetis
const D3 = 146.83, D4 = 293.66, D5 = 587.33, D6 = 1174.66, A4 = 440, F4 = 349.23, A3 = 220

/** Bel logam: harmonik 1 / 2.76 / 5.4 / 8.93, serangan keras, ekor panjang. */
function bell(f0, len = 2.4, gain = 0.5) {
  const n = Math.round(len * SR)
  const out = new Float32Array(n)
  const parts = [
    [1, 1.0, 1.9],
    [2.76, 0.42, 0.9],
    [5.4, 0.2, 0.42],
    [8.93, 0.1, 0.22],
  ]
  for (let i = 0; i < n; i++) {
    const t = i / SR
    let s = 0
    for (let p = 0; p < parts.length; p++) {
      const [r, amp, dec] = parts[p]
      const f = f0 * r * (1 + p * 0.0009)
      if (f > SR * 0.45) continue
      s += amp * Math.exp(-t / dec) * Math.sin(TAU * f * t + p * 0.7)
    }
    s *= Math.min(1, t / 0.0015)
    out[i] = s * gain * 0.5
  }
  // dentuman palu: derau pendek terfilter
  const hit = biquad(noise(Math.round(0.02 * SR), 7), 'bp', f0 * 6, 0.9)
  return mix(out, scale(hit, 0.18), 1)
}

/** Gong/taiko rendah dengan nada turun (tidak pakai sine sweep neon, hanya drop halus). */
function taiko(f0 = 73.4, len = 0.9, gain = 0.6) {
  const n = Math.round(len * SR)
  const out = new Float32Array(n)
  let phase = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const f = f0 * (1 + 0.55 * Math.exp(-t / 0.05))
    phase += (TAU * f) / SR
    out[i] = Math.sin(phase) * Math.exp(-t / 0.28) * gain
  }
  const skin = biquad(noise(Math.round(0.05 * SR), 11), 'lp', 900)
  return mix(out, scale(skin, 0.25))
}

/** Sub boom 82 -> 32 Hz + ekor D2. */
function sub(len = 1.6, gain = 0.55) {
  const n = Math.round(len * SR)
  const out = new Float32Array(n)
  let phase = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const f = 32 + 50 * Math.exp(-t / 0.09)
    phase += (TAU * f) / SR
    out[i] = Math.sin(phase) * Math.exp(-t / 0.55) * gain
    out[i] += Math.sin(TAU * 73.42 * t) * Math.exp(-t / 0.9) * gain * 0.35
  }
  return out
}

/** Pad choir: 3 nada D minor, banyak partial halus, vibrato lambat, lowpass. */
function choir(len = 3.2, gain = 0.5) {
  const notes = [D3, A3, D4, F4]
  const out = new Float32Array(Math.round(len * SR))
  for (let i = 0; i < out.length; i++) {
    const t = i / SR
    let s = 0
    for (let k = 0; k < notes.length; k++) {
      const vib = 1 + 0.0025 * Math.sin(TAU * (0.18 + k * 0.03) * t + k)
      for (let h = 1; h <= 5; h++) {
        s += (0.5 / h) * Math.sin(TAU * notes[k] * h * vib * t + k + h * 0.3)
      }
    }
    const env = Math.min(1, t / 0.55) * Math.min(1, (len - t) / 0.7)
    out[i] = s * 0.09 * Math.max(0, env) * gain
  }
  return biquad(out, 'lp', 2600, 0.6)
}

/** Swell udara: derau dengan bandpass naik + kilau bel. */
function shimmer(len = 1.4, gain = 0.4) {
  const n = Math.round(len * SR)
  const src = noise(n, 23)
  const lo = biquad(src, 'hp', 700)
  const hi = biquad(lo, 'lp', 7000)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const env = Math.sin(Math.PI * Math.min(1, t / len)) ** 2
    out[i] = hi[i] * env * gain
  }
  return mix(out, delay(bell(D6, 1.2, 0.14), 0.12))
}

/** Glitch relik rusak: bitcrush + stutter, tanpa square/saw. */
function glitch(len = 0.32, gain = 0.5) {
  const n = Math.round(len * SR)
  const src = noise(n, 31)
  const out = new Float32Array(n)
  const hold = 26
  let sample = 0
  let count = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const seg = Math.floor(t / 0.038)
    if (count % hold === 0) sample = Math.round(src[i] * (1 - (seg % 3) * 0.22) * 6) / 6
    count++
    const gate = seg % 4 === 3 ? 0.15 : 1
    out[i] = sample * gate * Math.exp(-t / 0.18) * gain
  }
  const blip = new Float32Array(n)
  let phase = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const f = 900 * Math.exp(-t / 0.07) + 220
    phase += (TAU * f) / SR
    blip[i] = Math.sin(phase) * Math.exp(-t / 0.1) * 0.25
  }
  return mix(out, blip)
}

// ------------------------------------------------- jendela rekaman CC0 (detik)
const CUT = {
  glassBreak: [0.28, 1.5],
  glassHit: [0.0, 0.55],
  shardBounce: [0.0, 0.32],
  bellDing: [0.0, 0.5],
  gong: [0.0, 3.0],
  gongFar: [0.0, 2.2],
  scrape: [0.0, 1.1],
  stoneThud: [0.08, 0.4],
  cloth: [8.2, 8.95],
  step: [4.42, 4.72],
  drone: [0.6, 40.6],
  choirPad: [4.0, 34.0],
}

const cache = {}
function cut(name, pitch) {
  const [a, b] = CUT[name]
  const key = name + (pitch ?? 0)
  if (cache[key]) return cache[key]
  const file = { glassBreak: '221528', glassHit: '418194', shardBounce: '203381', bellDing: '813162', gong: '735855', gongFar: '245881', scrape: '667284', stoneThud: '583064', cloth: '435293', step: '464520', drone: '612645', choirPad: '678382' }[name]
  cache[key] = slice(decode(join(SRC, `${file}.mp3`)), a, b, { pitch: pitch ?? 0, peak: 0.75 })
  return cache[key]
}

const synth = {
  bellD4: () => bell(D4, 2.2, 0.5),
  bellD5: () => bell(D5, 2.2, 0.45),
  bellD6: () => bell(D6, 1.6, 0.4),
  bellA4: () => bell(A4, 2.0, 0.4),
  choir: () => choir(3.4, 0.55),
  sub: () => sub(1.6, 0.6),
  taiko: () => taiko(73.4, 0.9, 0.6),
  shimmer: () => shimmer(1.4, 0.45),
  glitch: () => glitch(0.32, 0.55),
}

// ------------------------------------------------------------------ spesifikasi
// len = isi, tail = ruang ekor reverb di dalam region, wet = jumlah reverb REAPER
const SFX = [
  { name: 'ui', len: 0.16, tail: 0.04, wet: 0.12, layers: [['stoneThud', 0, 0.5, 7], ['bellDing', 0, 0.25, 0]] },
  { name: 'step', len: 0.2, tail: 0.04, wet: 0.1, layers: [['step', 0, 0.55, 0]] },
  { name: 'land', len: 0.4, tail: 0.12, wet: 0.18, layers: [['stoneThud', 0, 0.9, 0], ['sub', 0, 0.45, 0]] },
  { name: 'jump', len: 0.34, tail: 0.06, wet: 0.1, layers: [['cloth', 0, 0.4, 0], ['step', 0.12, 0.15, 0]] },
  { name: 'pickup', len: 0.6, tail: 0.2, wet: 0.28, layers: [['cloth', 0, 0.45, 0], ['bellD5', 0.04, 0.5, 0]] },
  { name: 'shard', len: 0.55, tail: 0.25, wet: 0.24, layers: [['shardBounce', 0, 0.8, 0], ['bellD6', 0, 0.4, 0]] },
  { name: 'crack1', len: 0.38, tail: 0.08, wet: 0.12, layers: [['glassHit', 0, 1.0, 0]] },
  { name: 'crack2', len: 0.32, tail: 0.08, wet: 0.1, layers: [['glassHit', 0, 0.85, 2]] },
  { name: 'crack3', len: 0.42, tail: 0.1, wet: 0.12, layers: [['glassHit', 0, 0.9, -2]] },
  { name: 'hit', len: 0.45, tail: 0.12, wet: 0.16, layers: [['stoneThud', 0, 1.0, 0], ['glassHit', 0, 0.5, 0], ['sub', 0, 0.35, 0]] },
  { name: 'hurt', len: 1.2, tail: 0.35, wet: 0.4, layers: [['gong', 0, 0.6, -5], ['sub', 0.02, 0.35, 0]] },
  { name: 'socket', len: 0.95, tail: 0.25, wet: 0.22, layers: [['scrape', 0, 0.6, 0], ['bellD4', 0.12, 0.3, 0]] },
  { name: 'seal', len: 1.8, tail: 0.7, wet: 0.55, stereo: true, layers: [['scrape', 0, 0.6, -3], ['gongFar', 0.15, 0.45, -7], ['sub', 0, 0.45, 0], ['bellD4', 0.65, 0.25, 0]] },
  { name: 'warning', len: 1.2, tail: 0.5, wet: 0.4, layers: [['gongFar', 0, 0.6, -9], ['taiko', 0, 0.45, 0]] },
  { name: 'scan', len: 1.05, tail: 0.45, wet: 0.4, layers: [['shimmer', 0, 0.5, 0], ['bellD5', 0.3, 0.3, 0]] },
  { name: 'glitch', len: 0.32, tail: 0.04, wet: 0, layers: [['glitch', 0, 0.55, 0], ['glassHit', 0, 0.3, 5]] },
  { name: 'accept', len: 1.7, tail: 0.9, wet: 0.5, stereo: true, layers: [['bellD5', 0, 0.5, 0, -0.2], ['bellA4', 0.07, 0.35, 0, 0.2], ['choir', 0.05, 0.45, 0, 0]] },
  { name: 'reject', len: 1.6, tail: 0.5, wet: 0.42, layers: [['gong', 0, 0.55, -4], ['gong', 0.24, 0.35, -6], ['sub', 0.1, 0.3, 0]] },
  { name: 'shatter', len: 1.5, tail: 0.6, wet: 0.5, stereo: true, layers: [['glassBreak', 0, 0.85, 0, -0.15], ['glassHit', 0.02, 0.45, 0, 0.25], ['sub', 0, 0.5, 0, 0]] },
  { name: 'fail', len: 2.0, tail: 0.6, wet: 0.5, layers: [['gong', 0, 0.5, -7], ['sub', 0, 0.55, 0]] },
  { name: 'clear', len: 2.2, tail: 1.0, wet: 0.55, stereo: true, layers: [['bellD4', 0, 0.4, 0, -0.25], ['bellD5', 0.06, 0.45, 0, 0.25], ['bellA4', 0.14, 0.35, 0, 0], ['choir', 0.05, 0.5, 0, 0], ['shimmer', 0.3, 0.2, 0, 0]] },
  // Musik latar: drone kuil + pad choir + bel jarang, 40 dtk.
  {
    name: 'ambient', len: 40, tail: 0, wet: 0.45, stereo: true, music: true,
    layers: [['drone', 0, 0.55, 0, -0.1], ['choirPad', 0, 0.5, 0, 0.1], ['choir', 8, 0.35, 0, 0], ['bellD4', 12, 0.22, 0, -0.3], ['choir', 20, 0.3, 0, 0], ['bellA4', 26, 0.2, 0, 0.3], ['bellD5', 33, 0.16, 0, 0]],
  },
]

// --------------------------------------------------------------------- tulis wav
function writeWav(path, data) {
  const n = data.length
  const buf = Buffer.alloc(44 + n * 2)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8)
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34)
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, data[i]))
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2)
  }
  writeFileSync(path, buf)
}

function layerData(key, pitch) {
  if (synth[key]) return synth[key]()
  return cut(key, pitch)
}

mkdirSync(LAYERS, { recursive: true })

let cursor = 0.5
const tracks = []
const fileDur = {}
for (const sfx of SFX) {
  const track = { name: sfx.name, items: [], region: null }
  for (const [key, at, gain, pitch = 0, pan = 0] of sfx.layers) {
    const data = layerData(key, pitch)
    const file = `${sfx.name}-${key}-${pitch}.wav`
    writeWav(join(LAYERS, file), sfx.music ? fade(endFade(data, 2.5), 2.5, 2.5) : endFade(data, 0.02))
    fileDur[file] = dur(data)
    track.items.push({ file, at, gain, pan })
  }
  track.region = { name: sfx.name, start: cursor, end: cursor + sfx.len + sfx.tail }
  track.sfx = sfx
  tracks.push(track)
  cursor = track.region.end + 0.6
}

function endFade(x, s) {
  const n = Math.round(s * SR)
  const out = Float32Array.from(x)
  for (let i = 0; i < Math.min(n, out.length); i++) out[out.length - 1 - i] *= i / n
  return out
}

writeFileSync(join(ROOT, 'audio-src', 'layers.json'), JSON.stringify(SFX.map((s) => ({
  name: s.name, len: s.len, tail: s.tail, wet: s.wet, stereo: !!s.stereo,
})), null, 1))

// -------------------------------------------------------------------- tulis rpp
const guid = (n) => {
  let s = ''
  const hex = '0123456789ABCDEF'
  for (let i = 0; i < 32; i++) {
    s += hex[(n * 7 + i * 13 + (i * i) % 31) % 16]
    if (i === 7 || i === 11 || i === 15 || i === 19) s += '-'
  }
  return `{${s}}`
}

let rpp = ''
rpp += `<REAPER_PROJECT 0.1 "7.0/win64" 1700000000\n`
rpp += `  RIPPLE 0\n  GROUPOVERRIDE 0 0 0\n  AUTOXFADE 129\n  ENVATTACH 1\n  POOLEDENVATTACH 0\n`
rpp += `  MIXERUIFLAGS 11 48\n  PEAKGAIN 1\n  FEEDBACK 0\n  PANLAW 1\n  PROJOFFS 0 0 0\n`
rpp += `  MAXPROJLEN 0 600\n  GRID 3199 8 1 8 1 0 0 0\n  TIMEMODE 1 5 -1 30 0 0 -1\n`
rpp += `  VIDEO_CONFIG 0 0 256\n  <PROJBAY\n  >\n`
let id = 1
for (let t = 0; t < tracks.length; t++) {
  const tr = tracks[t]
  rpp += `  <TRACK ${guid(t + 1)}\n`
  rpp += `    NAME "${tr.name}"\n    PEAKCOL 16576\n    BEAT -1\n    AUTOMODE 0\n`
  rpp += `    VOLPAN 1 0 -1 -1 1\n    MUTESOLO 0 0 0\n    IPHASE 0\n    PLAYOFFS 0 1\n`
  rpp += `    ISBUS 0 0\n    BUSCOMP 0 0 0 0 0\n    SHOWINMIX 1 0.6667 0.5 1 0.5\n`
  rpp += `    FREEMODE 0\n    SEL 0\n    REC 0 0 1 0 0 0 0 0\n    VU 2\n    TRACKHEIGHT 0 0 0 0 0 0\n`
  rpp += `    INQ 0 0 0 0.5 100 0 0 100\n    NCHAN 2\n    FX 1\n    TRACKID ${guid(t + 40)}\n`
  rpp += `    PERF 0\n    MIDIOUT -1\n    MAINSEND 1 0\n`
  for (const it of tr.items) {
    const pos = tr.region.start + it.at
    const len = fileDur[it.file]
    rpp += `    <ITEM\n      POSITION ${pos.toFixed(4)}\n      SNAPOFFS 0\n      LENGTH ${len.toFixed(4)}\n`
    rpp += `      LOOP 1\n      ALLTAKES 0\n      FADEIN 1 0.005 0 1 0 0\n      FADEOUT 1 0.01 0 1 0 0\n`
    rpp += `      MUTE 0 0\n      SEL 0\n      IGUID ${guid(id++)}\n      IID ${id}\n      NAME "${it.file}"\n`
    rpp += `      VOLPAN ${it.gain.toFixed(3)} ${it.pan.toFixed(3)} 1 -1\n      SOFFS 0\n`
    rpp += `      PLAYRATE 1 1 0 -1 0 0.0025 0 0 0\n      CHANMODE 0\n      GUID ${guid(id++)}\n`
    rpp += `      <SOURCE WAVE\n        FILE "layers/${it.file}"\n      >\n    >\n`
  }
  rpp += `  >\n`
}
rpp += `>\n`

const rppPath = join(ROOT, 'audio-src', 'fragile-delivery-sfx.rpp')
if (existsSync(rppPath) && !process.argv.includes('--force')) {
  console.log('rpp sudah ada (region + FX ditambahkan di REAPER). Pakai --force untuk menimpa.')
} else {
  writeFileSync(rppPath, rpp)
  console.log('rpp ditulis: audio-src/fragile-delivery-sfx.rpp')
}

