import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import { solidAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'

/**
 * Pemilik: Lead (#1). Bola api demon (angka di config.delivery.enemies.fireball, gambar di enemyArt.ts).
 * Terbang lurus setinggi mulut; meledak saat mengenai tile padat (dinding, segel, jembatan terbuka) atau kurir.
 * Jembatan tertutup '%' tidak padat, jadi bola api melintasi celah. Kurir menghindar dengan melompat.
 */
export interface Fireball {
  x: number
  y: number
  /** Arah terbang: 1 kanan, -1 kiri. */
  dir: number
  /** Detik sejak ditembakkan. */
  t: number
  /** Detik sejak meledak; < 0 = masih terbang. */
  boomT: number
}

/** Ukuran kotak kena (px dunia), berpusat di (x, y). */
export const FIREBALL_BOX = 12

export function makeFireball(x: number, y: number, dir: number): Fireball {
  return { x, y, dir, t: 0, boomT: -1 }
}

/**
 * Satu langkah. 'hit' = mengenai kurir di frame ini (lalu meledak); 'wall' = mengenai dinding; 'gone' = selesai.
 */
export function stepFireball(f: Fireball, map: TileMap, b: PlatformBody, dt: number): 'hit' | 'wall' | 'gone' | null {
  const F = config.delivery.enemies.fireball
  f.t += dt
  if (f.boomT >= 0) {
    f.boomT += dt
    return f.boomT >= F.boom ? 'gone' : null
  }
  f.x += f.dir * F.speed * dt
  const h = FIREBALL_BOX / 2
  if (f.x < 0 || f.x > map.cols * map.size || f.t > F.life) return 'gone'
  if (solidAt(map, f.x + f.dir * h, f.y)) {
    f.boomT = 0
    return 'wall'
  }
  if (f.x + h > b.x && f.x - h < b.x + b.w && f.y + h > b.y && f.y - h < b.y + b.h) {
    f.boomT = 0
    return 'hit'
  }
  return null
}
