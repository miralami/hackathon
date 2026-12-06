import { config } from '../../config'
import { tileAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'

/**
 * Pemilik: Art (#4). Efek prosedural pelengkap sprite (gaya mockup): pusaran portal di altar dan
 * jembatan papan kayu. Semua digambar tanpa smoothing dengan langkah piksel supaya menyatu dengan pixel-art.
 */

/**
 * Pusaran portal di celah altar (digambar SEBELUM sprite altar, jadi hanya terlihat di antara pilar).
 * (cx, cy) pusat, rx/ry jari-jari, color = cahaya keadaan altar (diam ungu, scan biru, terima hijau, tolak merah).
 */
export function drawPortal(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string, t: number): void {
  g.save()
  g.beginPath()
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  g.clip()
  const bg = g.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry))
  bg.addColorStop(0, '#f4ecff')
  bg.addColorStop(0.25, color)
  bg.addColorStop(1, '#1a0f33')
  g.fillStyle = bg
  g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2)
  // Lengan spiral: titik piksel 2x2 sepanjang spiral yang berputar.
  for (let arm = 0; arm < 3; arm++) {
    for (let k = 0; k < 26; k++) {
      const f = k / 26
      const a = t * 1.6 + arm * ((Math.PI * 2) / 3) + f * 5.2
      const px = Math.round(cx + Math.cos(a) * rx * (1 - f) * 0.95)
      const py = Math.round(cy + Math.sin(a) * ry * (1 - f) * 0.95)
      g.globalAlpha = 0.25 + 0.6 * (1 - f)
      g.fillStyle = k % 3 === 0 ? '#ffffff' : '#e3d2ff'
      g.fillRect(px - 1, py - 1, 2, 2)
    }
  }
  g.restore()
}

const PLANK = '#8a5a2b'
const PLANK_HI = '#b9834a'
const PLANK_DARK = '#4a2c14'
const ROPE = '#d8c08a'

/**
 * Jembatan (cadangan bila bridgeArt.ts belum termuat): terbuka '&' = papan kayu tipis + tali;
 * tertutup '%' = bayangan papan glitch yang berkedip. Tile tetap padat setinggi penuh untuk tabrakan;
 * gambarnya hanya bagian atas supaya lubang di bawah terlihat.
 */
export function drawBridgeTile(g: CanvasRenderingContext2D, map: TileMap, ch: string, x: number, y: number, s: number, t: number): boolean {
  const T = config.delivery.tiles
  if (ch !== T.bridge && ch !== T.bridgeOpen) return false
  const c = Math.round(x / s)
  const r = Math.round(y / s)
  if (ch === T.bridge) {
    // Bayangan glitch: garis papan ungu bergeser horizontal tipis-tipis.
    const shift = Math.round(Math.sin(t * 7 + c * 1.7) * 2)
    g.globalAlpha = 0.3 + 0.2 * Math.sin(t * 3 + c)
    g.strokeStyle = config.delivery.colors.bridge
    g.lineWidth = 2
    for (let i = 0; i < 3; i++) g.strokeRect(x + 1 + i * 10 + shift, y + 1, 8, 6)
    g.globalAlpha = 1
    return true
  }
  for (let i = 0; i < 3; i++) {
    const px = x + i * 10
    const sag = r % 2 === 0 ? 0 : 1
    g.fillStyle = PLANK_DARK
    g.fillRect(px, y + sag, 9, 9)
    g.fillStyle = (c * 3 + i) % 4 === 0 ? PLANK_HI : PLANK
    g.fillRect(px, y + sag, 9, 7)
    g.fillStyle = PLANK_HI
    g.fillRect(px + 1, y + sag, 7, 1)
  }
  // Tali di atas papan; tiang di ujung jembatan.
  g.fillStyle = ROPE
  g.fillRect(x, y - 9, s, 2)
  const left = tileAt(map, c - 1, r) !== T.bridgeOpen
  const right = tileAt(map, c + 1, r) !== T.bridgeOpen
  g.fillStyle = PLANK_DARK
  if (left) g.fillRect(x, y - 14, 4, 14)
  if (right) g.fillRect(x + s - 4, y - 14, 4, 14)
  g.fillStyle = ROPE
  for (let i = 0; i < 3; i++) g.fillRect(x + 4 + i * 10, y - 8, 1, 8)
  return true
}
