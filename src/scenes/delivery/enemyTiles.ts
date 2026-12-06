import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import { isSolid, tileAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'
import type { Enemy } from './enemies'

/** Pemilik: Lead (#1). Pertanyaan tile untuk musuh (enemies.ts): ke mana boleh berjalan dan kapan membidik. */

/**
 * Dinding di depan, tidak ada lantai di depan kaki, lantai di depan adalah segel (trapdoor tidak diinjak), atau
 * lorong di depan setinggi 2 tile atau kurang (kurir tidak bisa melompati musuh di sana, jadi musuh tidak masuk).
 */
export function blocked(e: Enemy, map: TileMap): boolean {
  const s = map.size
  const c = Math.floor((e.dir > 0 ? e.x + e.w + 1 : e.x - 1) / s)
  const below = Math.floor((e.y + e.h + 1) / s)
  if (isSolid(map, c, Math.floor((e.y + e.h / 2) / s)) || isSolid(map, c, below - 3)) return true
  return !isSolid(map, c, below) || tileAt(map, c, below) === config.delivery.tiles.seal
}

/** Kurir di lorong setinggi 2 tile atau kurang: tidak bisa melompati bola api di sana, jadi demon tidak membidiknya. */
export function lowCeiling(map: TileMap, b: PlatformBody): boolean {
  const s = map.size
  return isSolid(map, Math.floor((b.x + b.w / 2) / s), Math.floor((b.y + b.h + 1) / s) - 3)
}
