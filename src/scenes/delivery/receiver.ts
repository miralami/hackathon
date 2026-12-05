import { config } from '../../config'
import { drawAltarArt } from './art'
import type { Rect } from '../../systems/collision'
import { draw } from '../../systems/draw'
import { centerOf } from '../../systems/platformer'
import type { PlatformBody } from '../../systems/platformer'

/** Pemilik: Lead (#1). Altar (receiver): scan relik di tas kurir yang berdiri diam di zona. */

export type ReceiverResult = 'intact' | 'accepted' | 'damaged' | 'shattered'

export interface ReceiverState {
  zone: Rect
  /** Detik kurir sudah diam di zona (0 = tidak sedang scan). */
  scanT: number
  /** True setelah satu scan selesai; reset saat kurir bergerak/keluar zona. */
  scanned: boolean
  result: ReceiverResult | null
  /** Sisa detik pesan hasil ditampilkan. */
  resultT: number
}

export function makeReceiver(zone: Rect): ReceiverState {
  return { zone, scanT: 0, scanned: false, result: null, resultT: 0 }
}

export function inZone(zone: Rect, x: number, y: number): boolean {
  return x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h
}

/** Hasil scan untuk damage tertentu. */
export function judge(damage: number): ReceiverResult {
  const { accept, states } = config.delivery
  if (damage >= states.shattered) return 'shattered'
  if (damage < accept.min) return 'intact'
  if (damage > accept.max) return 'damaged'
  return 'accepted'
}

/** Kurir diam (di tanah, |vx| kecil) di zona selama scanTime -> satu hasil scan (selain itu null). */
export function stepReceiver(r: ReceiverState, courier: PlatformBody, damage: number, dt: number): ReceiverResult | null {
  r.resultT = Math.max(0, r.resultT - dt)
  const c = centerOf(courier)
  const still = courier.onGround && Math.abs(courier.vx) < 20
  if (!inZone(r.zone, c.x, c.y)) r.scanned = false
  if (!still || !inZone(r.zone, c.x, c.y)) {
    r.scanT = 0
    return null
  }
  if (r.scanned) return null
  r.scanT += dt
  if (r.scanT < config.delivery.scanTime) return null
  r.scanned = true
  r.scanT = 0
  return showResult(r, judge(damage))
}

export function showResult(r: ReceiverState, result: ReceiverResult): ReceiverResult {
  r.result = result
  r.resultT = result === 'accepted' || result === 'shattered' ? Infinity : config.delivery.messageTime
  return result
}

export function resultText(result: ReceiverResult): string {
  const t = config.delivery.texts
  return { intact: t.tooIntact, accepted: t.accepted, damaged: t.tooDamaged, shattered: t.shattered }[result]
}

export function resultColor(result: ReceiverResult): string {
  return result === 'accepted' ? config.palette.accent : config.palette.danger
}

/**
 * Altar: dua pilar batu, ambang atas berukir, cincin cahaya tempat relik dibaca. Warna cahaya
 * mengikuti keadaan (diam redup, scan biru, terima hijau, tolak merah); scan = sorot turun.
 * Bentuk tebal supaya terbaca di 320x180. Kurir berdiri di bawah ambang.
 */
export function drawReceiver(ctx: CanvasRenderingContext2D, r: ReceiverState, t = 0): void {
  if (drawAltarArt(ctx, r, t)) return
  const c = config.delivery.colors
  const z = r.zone
  const scan = r.scanT / config.delivery.scanTime
  const light = r.scanT > 0 ? c.glass : r.result && r.resultT > 0 ? resultColor(r.result) : c.altarIdle
  const cx = z.x + z.w / 2
  const top = z.y - 24
  // Dinding belakang + undakan di kaki altar.
  ctx.fillStyle = c.receiverDark
  ctx.fillRect(z.x, top, z.w, z.h + 24)
  ctx.fillStyle = c.receiver
  ctx.fillRect(z.x - 8, top, 10, z.h + 24)
  ctx.fillRect(z.x + z.w - 2, top, 10, z.h + 24)
  ctx.fillRect(z.x - 12, top - 10, z.w + 24, 12)
  // Rune di ambang.
  ctx.fillStyle = light
  for (let i = 0; i < 5; i++) ctx.fillRect(z.x + 6 + i * ((z.w - 16) / 4), top - 6, 4, 4)
  // Cincin cahaya tempat relik dibaca.
  const ry = z.y + 10
  draw.glow(ctx, cx, ry, 34, light, 0.45 + 0.1 * Math.sin(t * 2))
  ctx.strokeStyle = light
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(cx, ry, 11, 0, Math.PI * 2)
  ctx.stroke()
  if (scan > 0) {
    const h = (z.y + z.h - ry) * scan
    ctx.fillStyle = 'rgba(143, 211, 255, 0.22)'
    ctx.fillRect(cx - 14, ry, 28, h)
    ctx.fillStyle = c.glass
    ctx.fillRect(cx - 14, ry + h - 2, 28, 3)
  }
}
