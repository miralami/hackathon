import { config } from '../../config'
import { draw } from '../../systems/draw'
import type { Enemy } from './enemies'
import skeletonUrl from '../../../art/export/skeleton.png'

/**
 * Pemilik: Art (#4). Gambar musuh. Skeleton: art/export/skeleton.png, 12 frame 16x16 menghadap kanan,
 * digambar 2x dengan kaki di dasar badan: diam 0-1, jalan 2-5, angkat pedang 6, tusuk 7-8, pulih 9, rubuh 10-11.
 * Cadangan prosedural bila gambar belum termuat. Hanya membaca Enemy (logika di enemies.ts).
 */
const img = new Image()
img.src = skeletonUrl
const SIZE = 16
const SCALE = 2

function frameOf(e: Enemy, t: number): number {
  const S = config.delivery.enemies.skeleton
  switch (e.mode) {
    case 'walk':
      return 2 + (Math.floor(t / 0.14) % 4)
    case 'turn':
      return Math.floor(t / 0.4) % 2
    case 'windup':
      return 6
    case 'thrust':
      return e.t < S.thrust / 2 ? 7 : 8
    case 'recover':
      return 9
    case 'dead':
      return e.t < 0.15 ? 10 : 11
  }
}

export function drawEnemies(g: CanvasRenderingContext2D, list: readonly Enemy[], t: number): void {
  for (const e of list) drawSkeleton(g, e, t)
}

function drawSkeleton(g: CanvasRenderingContext2D, e: Enemy, t: number): void {
  const cx = Math.round(e.x + e.w / 2)
  const foot = Math.round(e.y + e.h)
  const px = SIZE * SCALE
  // Peringatan: mata menyala merah selama mengangkat pedang.
  if (e.mode === 'windup') draw.glow(g, cx + e.dir * 4, foot - px + 9, 12 + 6 * Math.sin(e.t * 30), '#ff3b3b', 0.7)
  if (!(img.complete && img.naturalWidth > 0)) {
    g.fillStyle = '#e8e0cc'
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
