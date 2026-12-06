import { draw } from '../../systems/draw'
import type { Enemy } from './enemies'
import eyeUrl from '../../../art/export/eye.png'
import ghostUrl from '../../../art/export/ghost.png'

/**
 * Pemilik: Art (#4). Hantu dan mata L5 (logika di spirits.ts), 16x16 menghadap kanan digambar 2x di pusat badan.
 * ghost.png: melayang 0-3, aura 4-5, menerjang 6-7, kilat 8, memudar 9-11 (lalu hilang).
 * eye.png: diam 0-1, cincin merah 2-3 (+ garis bidik tipis), laser 4-5 (+ sinar sampai beamX), kilat 6, retak 7-8.
 */
function load(url: string): HTMLImageElement {
  const img = new Image()
  img.src = url
  return img
}
const IMG = { ghost: load(ghostUrl), eye: load(eyeUrl) }
const PX = 32

function blit(g: CanvasRenderingContext2D, img: HTMLImageElement, i: number, cx: number, cy: number, flip: boolean): boolean {
  if (!(img.complete && img.naturalWidth > 0)) return false
  g.save()
  g.imageSmoothingEnabled = false
  g.translate(Math.round(cx), Math.round(cy))
  if (flip) g.scale(-1, 1)
  g.drawImage(img, i * 16, 0, 16, 16, -PX / 2, -PX / 2, PX, PX)
  g.restore()
  return true
}

export function drawGhost(g: CanvasRenderingContext2D, e: Enemy, t: number): void {
  const cx = e.x + e.w / 2
  const cy = e.y + e.h / 2 + (e.mode === 'thrust' ? 0 : Math.sin(t * 3 + e.x * 0.05) * 3)
  let i = Math.floor(t / 0.15) % 4
  if (e.mode === 'windup') i = 4 + (Math.floor(e.t / 0.08) % 2)
  else if (e.mode === 'thrust') i = 6 + (Math.floor(e.t / 0.06) % 2)
  else if (e.mode === 'dead') {
    if (e.t > 0.5) return
    i = e.t < 0.08 ? 8 : 9 + Math.min(2, Math.floor((e.t - 0.08) / 0.14))
  }
  draw.glow(g, cx, cy, e.mode === 'windup' ? 22 : 16, '#b89cff', e.mode === 'dead' ? 0.2 : 0.45)
  g.save()
  g.globalAlpha *= 0.88
  if (!blit(g, IMG.ghost, i, cx, cy, e.dir < 0)) {
    g.fillStyle = '#b89cff'
    g.fillRect(e.x, e.y, e.w, e.h)
  }
  g.restore()
}

export function drawEye(g: CanvasRenderingContext2D, e: Enemy, t: number): void {
  const cx = e.x + e.w / 2
  const cy = e.y + e.h / 2
  const front = e.dir > 0 ? e.x + e.w - 2 : e.x + 2
  let i = Math.floor(t / 0.4) % 2
  if (e.mode === 'windup') {
    i = 2 + (Math.floor(e.t / 0.1) % 2)
    // Garis bidik: tipis, makin terang menjelang tembakan.
    g.fillStyle = '#ff3b5c'
    g.globalAlpha = 0.15 + 0.35 * (e.t / 0.8)
    g.fillRect(Math.min(front, e.beamX), Math.round(cy) - 1, Math.abs(e.beamX - front), 2)
    g.globalAlpha = 1
  } else if (e.mode === 'thrust') {
    i = 4 + (Math.floor(e.t / 0.06) % 2)
    const x0 = Math.min(front, e.beamX)
    const w = Math.abs(e.beamX - front)
    const flick = 1 + Math.sin(t * 60) * 0.15
    g.fillStyle = '#ff3b5c'
    g.globalAlpha = 0.45
    g.fillRect(x0, Math.round(cy - 7 * flick), w, Math.round(14 * flick))
    g.globalAlpha = 1
    g.fillStyle = '#ff8fa3'
    g.fillRect(x0, Math.round(cy) - 3, w, 6)
    g.fillStyle = '#fff0f3'
    g.fillRect(x0, Math.round(cy) - 1, w, 2)
    draw.glow(g, e.beamX, cy, 14, '#ff3b5c', 0.8)
  } else if (e.mode === 'dead') i = e.t < 0.1 ? 6 : e.t < 0.25 ? 7 : 8
  if (!blit(g, IMG.eye, i, cx, cy, e.dir < 0)) {
    g.fillStyle = '#5b6b5a'
    g.fillRect(e.x, e.y, e.w, e.h)
  }
}
