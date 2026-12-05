/**
 * Render REAPER (audio-src/render/*.wav) -> public/sfx/*.ogg
 *
 * - puncak disamakan ke -3 dBFS
 * - fade 5 ms di awal dan akhir
 * - mono untuk semua SFX, stereo hanya accept/shatter/clear/seal (+ musik ambient)
 * - aksen dipotong di bawah 2 dtk, momen besar di bawah 3 dtk
 *
 * Jalankan: node tools/audio/encode.mjs
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, statSync } from 'node:fs'
import { join, basename } from 'node:path'

const RENDER = 'audio-src/render'
const OUT = 'public/sfx'
const STEREO = new Set(['accept', 'shatter', 'clear', 'seal', 'ambient'])
const BIG = new Set(['accept', 'shatter', 'clear', 'seal', 'fail'])

mkdirSync(OUT, { recursive: true })

const peakDb = () => 0

function maxVolume(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], {
    encoding: 'utf8',
  })
  return r.stderr ?? ''
}

function probe(file, entries) {
  return execFileSync('ffprobe', ['-v', 'error', '-show_entries', entries, '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim()
}

let total = 0
const rows = []
for (const f of readdirSync(RENDER).filter((x) => x.endsWith('.wav'))) {
  const name = basename(f, '.wav')
  const src = join(RENDER, f)
  const dur = parseFloat(probe(src, 'format=duration'))
  const cap = BIG.has(name) ? 2.95 : name === 'ambient' ? dur : 1.95
  const len = Math.min(dur, cap)
  let maxv = -100
  try {
    const log = maxVolume(src)
    const m = /max_volume:\s*(-?[\d.]+) dB/.exec(log)
    if (m) maxv = parseFloat(m[1])
  } catch { /* jatuh ke 0 dB */ }
  const target = -3
  let gain = target - maxv
  const fadeOutAt = Math.max(0, len - 0.05)
  const stereo = STEREO.has(name)
  const out = join(OUT, `${name}.ogg`)
  let peak = 0
  // Vorbis bisa melewati target pada transient pendek: ukur hasil, koreksi sekali-dua kali.
  for (let pass = 0; pass < 3; pass++) {
    const filters = [
      `volume=${gain.toFixed(2)}dB`,
      'afade=t=in:st=0:d=0.005',
      `afade=t=out:st=${fadeOutAt.toFixed(3)}:d=0.05`,
    ]
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-t', len.toFixed(3), '-af', filters.join(','),
      '-ac', stereo ? '2' : '1', '-ar', '44100', '-c:a', 'libvorbis', '-q:a', name === 'ambient' ? '0' : stereo ? '4' : '3',
      out])
    const m = /max_volume:\s*(-?[\d.]+) dB/.exec(maxVolume(out))
    peak = m ? parseFloat(m[1]) : target
    if (peak <= target + 0.3 && peak >= target - 0.3) break
    gain += target - peak
  }
  const size = statSync(out).size
  total += size
  rows.push({ name, len: +len.toFixed(2), peak: +peak.toFixed(1), ch: stereo ? 2 : 1, kb: +(size / 1024).toFixed(1) })
}

rows.sort((a, b) => b.kb - a.kb)
console.table(rows)
console.log(`total ${(total / 1024).toFixed(0)} KB / ${rows.length} file`)


