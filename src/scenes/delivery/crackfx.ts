import { config } from '../../config'

/**
 * Pemilik: Low-spec + HUD (#3). Efek layar dari tingkat retak (hanya visual, diturunkan dari waktu level;
 * tidak mengubah state): CRACKED = warna bergeser ke ungu + irisan glitch sesekali; CRITICAL = lebih kuat
 * + getaran 1 px. Tanpa ctx.filter (blend mode 'color' didukung semua browser modern).
 */

/** Angka acak deterministik 0..1 dari bilangan bulat. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

/** Geser gambar dunia (px) untuk getaran CRITICAL. */
export function crackJitter(damage: number, time: number): { x: number; y: number } {
  if (damage < config.delivery.states.critical) return { x: 0, y: 0 }
  const f = Math.floor(time * 24)
  return { x: Math.round(hash(f) * 2 - 1), y: Math.round(hash(f + 99) * 2 - 1) }
}

/** Digambar setelah dunia offscreen diperbesar ke layar. off = canvas dunia resolusi rendah. */
export function drawCrackFx(ctx: CanvasRenderingContext2D, off: HTMLCanvasElement, damage: number, time: number): void {
  const S = config.delivery.states
  const F = config.delivery.crackFx
  if (damage < S.cracked) return
  const critical = damage >= S.critical
  const { w, h } = config.view
  ctx.save()
  // Warna dunia bergeser (dunia bocor lewat retakan relik).
  ctx.globalCompositeOperation = 'color'
  ctx.globalAlpha = critical ? F.criticalTint : F.crackedTint
  ctx.fillStyle = F.tintColor
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
  // Irisan glitch singkat: beberapa pita horizontal tergeser.
  const every = critical ? F.criticalEvery : F.crackedEvery
  const burst = Math.floor(time / every)
  if (time - burst * every > F.glitchDur) return
  const strips = critical ? 5 : 3
  const sx = off.width / w
  ctx.save()
  ctx.imageSmoothingEnabled = false
  for (let k = 0; k < strips; k++) {
    const y = Math.floor(hash(burst * 13 + k) * (h - 30))
    const sh = 6 + Math.floor(hash(burst * 7 + k) * 16)
    const dx = Math.round((hash(burst * 3 + k) * 2 - 1) * (critical ? 18 : 9))
    ctx.drawImage(off, 0, y * sx, off.width, Math.max(1, sh * sx), dx, y, w, sh)
  }
  ctx.restore()
}
