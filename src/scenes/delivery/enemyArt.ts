import { draw } from '../../systems/draw'
import { tuneOf } from './enemies'
import type { Enemy } from './enemies'
import demonUrl from '../../../art/export/demon.png'
import skeletonUrl from '../../../art/export/skeleton.png'

/**
 * Pemilik: Art (#4). Gambar musuh. Skeleton (skeleton.png) dan demon (demon.png): 12 frame 16x16 menghadap kanan,
 * digambar 2x dengan kaki di dasar badan: diam 0-1, jalan 2-5, ancang-ancang 6, serang 7-8, pulih 9, rubuh 10-11.
 * Demon menyembur api: frame 7/8 berkedip selama serangan + cahaya oranye di depan mulut.
 * Cadangan prosedural bila gambar belum termuat. Hanya membaca Enemy (logika di enemies.ts).
 */
function load(url: string): HTMLImageElement {
  const img = new Image()
  img.src = url
  return img
}
const SHEET = { skeleton: load(skeletonUrl), demon: load(demonUrl) }
const SIZE = 16
const SCALE = 2

function frameOf(e: Enemy, t: number): number {
  const S = tuneOf(e.kind)
  switch (e.mode) {
    case 'walk':
      return 2 + (Math.floor(t / 0.14) % 4)
    case 'turn':
      return Math.floor(t / 0.4) % 2
    case 'windup':
      return 6
    case 'thrust':
      if (e.kind === 'demon') return 7 + (Math.floor(e.t / 0.07) % 2)
      return e.t < S.thrust / 2 ? 7 : 8
    case 'recover':
      return 9
    case 'dead':
      return e.t < 0.15 ? 10 : 11
  }
}

export function drawEnemies(g: CanvasRenderingContext2D, list: readonly Enemy[], t: number): void {
  for (const e of list) drawEnemy(g, e, t)
}

function drawEnemy(g: CanvasRenderingContext2D, e: Enemy, t: number): void {
  const cx = Math.round(e.x + e.w / 2)
  const foot = Math.round(e.y + e.h)
  const px = SIZE * SCALE
  const demon = e.kind === 'demon'
  const img = demon ? SHEET.demon : SHEET.skeleton
  // Peringatan: mata menyala selama ancang-ancang; demon juga bercahaya api saat menyembur.
  if (e.mode === 'windup') draw.glow(g, cx + e.dir * 4, foot - px + 9, 12 + 6 * Math.sin(e.t * 30), demon ? '#ff9a2e' : '#ff3b3b', 0.7)
  if (demon && e.mode === 'thrust') {
    const reach = tuneOf(e.kind).reach
    for (let k = 1; k <= 3; k++) draw.glow(g, cx + e.dir * (6 + (k * reach) / 3), foot - px + 14, 13 + 4 * Math.sin(t * 40 + k), k === 3 ? '#ffd23e' : '#ff8a1e', 0.85)
  }
  if (!(img.complete && img.naturalWidth > 0)) {
    g.fillStyle = demon ? '#b8322a' : '#e8e0cc'
    g.fillRect(e.x, e.y, e.w, e.h)
    return
  }
  const i = frameOf(e, t)
  g.save()
  g.imageSmoothingEnabled = false
  g.translate(cx, foot - px)
  if (e.dir < 0) g.scale(-1, 1)
  g.drawImage(img, i * SIZE, 0, SIZE, SIZE, -px / 2, 0, px, px)
  g.restore()
}
