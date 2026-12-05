// Ringkasan isi sample CC0: amplop RMS per 50 ms, puncak, dan perkiraan nada dasar.
// Dipakai sekali untuk memilih jendela potong; bukan bagian dari build game.
// Jalankan: node tools/audio/analyze.mjs audio-src/src/221528.mp3
import { execFileSync } from 'node:child_process'

const SR = 44100

export function decode(file, sr = SR, mono = true) {
  const args = ['-v', 'error', '-i', file, '-f', 'f32le', '-acodec', 'pcm_f32le', '-ar', String(sr)]
  if (mono) args.push('-ac', '1')
  args.push('-')
  const buf = execFileSync('ffmpeg', args, { maxBuffer: 1 << 30 })
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4))
}

/** Amplop RMS per frame (detik). */
export function envelope(x, sr, frame = 0.05) {
  const n = Math.max(1, Math.round(frame * sr))
  const out = []
  for (let i = 0; i + n <= x.length; i += n) {
    let s = 0
    for (let j = 0; j < n; j++) s += x[i + j] * x[i + j]
    out.push(20 * Math.log10(Math.sqrt(s / n) + 1e-9))
  }
  return out
}

/** Autokorelasi pada jendela terkuat: perkiraan f0 (Hz). */
export function pitch(x, sr, at, win = 0.12) {
  const start = Math.max(0, Math.round(at * sr))
  const n = Math.round(win * sr)
  const seg = x.subarray(start, Math.min(x.length, start + n))
  let best = 0
  let bestLag = 0
  for (let lag = Math.round(sr / 1200); lag < Math.round(sr / 40); lag++) {
    let s = 0
    for (let i = 0; i + lag < seg.length; i++) s += seg[i] * seg[i + lag]
    s /= seg.length - lag
    if (s > best) { best = s; bestLag = lag }
  }
  return bestLag ? sr / bestLag : 0
}

if (process.argv[1] && process.argv[1].endsWith('analyze.mjs')) {
  for (const file of process.argv.slice(2)) {
    const x = decode(file)
    const env = envelope(x, SR, 0.05)
    let peak = 0
    let peakAt = 0
    for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > peak) { peak = Math.abs(x[i]); peakAt = i / SR }
    const loudest = env.indexOf(Math.max(...env))
    console.log(`${file}  ${(x.length / SR).toFixed(2)}s  peak ${(20 * Math.log10(peak)).toFixed(1)}dB @${peakAt.toFixed(2)}s`)
    console.log('  rms50: ' + env.slice(0, 80).map((v) => Math.round(v)).join(' '))
    console.log(`  f0 @${(loudest * 0.05 + 0.05).toFixed(2)}s = ${pitch(x, SR, loudest * 0.05 + 0.02).toFixed(1)} Hz`)
  }
}
