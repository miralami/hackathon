import { draw } from '../../systems/draw'
import { tuneOf } from './enemies'
import type { Enemy } from './enemies'
import turtleUrl from '../../../art/export/turtle.png'

/**
 * Pemilik: Art (#4). Kura-kura batu (L4): art/export/turtle.png, 15 frame 16x16 menghadap kanan, digambar 2x
 * dengan kaki di dasar badan: diam 0-1, jalan 2-5, masuk cangkang 6, berguling 7-10 (rune berputar), keluar
 * cangkang 11, kilat 12, retak 13, puing 14. Ancang-ancang = gemetar + rune menyala; pulih = bintang pusing.
 * Cadangan prosedural bila gambar belum termuat.
 */
const img = new Image()
img.src = turtleUrl
const SIZE = 16
const SCALE = 2

function frameOf(e: Enemy, t: number): number {
  switch (e.mode) {
    case 'walk':
      return 2 + (Math.floor(t / 0.16) % 4)
    case 'turn':
      return Math.floor(t / 0.5) % 2
    case 'windup':
      return 6
    case 'thrust': {
      // Rune berputar sesuai jarak tempuh (satu putaran = 4 frame tiap ~keliling cangkang).
      const dist = e.t * tuneOf(e.kind).lunge
      return 7 + (Math.floor(dist / 22) % 4)
    }
    case 'recover':
      return e.t < 0.35 ? 11 : 0
    case 'dead':
      return e.t < 0.12 ? 12 : e.t < 0.3 ? 13 : 14
    default:
      return 0
  }
}

export function drawTurtle(g: CanvasRenderingContext2D, e: Enemy, t: number): void {
  const cx = Math.round(e.x + e.w / 2)
  const foot = Math.round(e.y + e.h)
  const px = SIZE * SCALE
  if (e.mode === 'windup') draw.glow(g, cx, foot - 12, 14 + 5 * Math.sin(e.t * 30), '#5ff2ff', 0.75)
  if (!(img.complete && img.naturalWidth > 0)) {
    g.fillStyle = '#5b6b5a'
    g.fillRect(e.x, e.y + 6, e.w, e.h - 6)
    return
  }
  const shake = e.mode === 'windup' ? Math.round(Math.sin(e.t * 70)) : 0
  g.save()
  g.imageSmoothingEnabled = false
  g.translate(cx + shake, foot - px)
  if (e.dir < 0) g.scale(-1, 1)
  g.drawImage(img, frameOf(e, t) * SIZE, 0, SIZE, SIZE, -px / 2, 0, px, px)
  g.restore()
  if (e.mode === 'recover' && e.t >= 0.35) {
    g.fillStyle = '#ffe27a'
    for (let k = 0; k < 3; k++) {
      const a = e.t * 6 + (k * Math.PI * 2) / 3
      g.fillRect(Math.round(cx + Math.cos(a) * 10) - 1, Math.round(foot - 30 + Math.sin(a) * 3) - 1, 3, 3)
    }
  }
}
