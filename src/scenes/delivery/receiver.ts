import { config } from '../../config'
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

/** Mesin receiver: kotak besar abu-abu, lampu status, sapuan scan. */
export function drawReceiver(ctx: CanvasRenderingContext2D, r: ReceiverState): void {
  const c = config.delivery.colors
  const zone = r.zone
  const pad = 6
  const scan = r.scanT / config.delivery.scanTime
  const light = r.scanT > 0 ? c.glass : r.result && r.resultT > 0 ? resultColor(r.result) : config.palette.dim
  ctx.fillStyle = c.receiver
  ctx.fillRect(zone.x - pad, zone.y - 28, zone.w + pad * 2, zone.h + 28)
  ctx.fillStyle = c.receiverDark
  ctx.fillRect(zone.x, zone.y, zone.w, zone.h)
  draw.glow(ctx, zone.x + zone.w / 2, zone.y - 15, 34, light, 0.6)
  ctx.fillStyle = light
  ctx.fillRect(zone.x + zone.w / 2 - 14, zone.y - 20, 28, 10)
  if (scan > 0) {
    const y = zone.y + zone.h * (1 - scan)
    ctx.fillStyle = 'rgba(143, 211, 255, 0.18)'
    ctx.fillRect(zone.x, y, zone.w, zone.y + zone.h - y)
    ctx.fillStyle = c.glass
    ctx.fillRect(zone.x, y, zone.w, 2)
  }
}
