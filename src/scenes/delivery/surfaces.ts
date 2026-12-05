import { config } from '../../config'
import { charAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'

/**
 * Pemilik: Level (#2). Efek permukaan pada damage benturan.
 * damage akhir = round(damage dasar * mul) + (damage dasar > 0 ? bonus : 0)
 * Angka di config.delivery.surfaces: '~' foam (x0.5), '^' hazard (x1.5). Pivot: '=' batu altar
 * tidak memakai tabel ini (banting = shardCost, lihat artifact.ts); hazard menambah damage tetap.
 */
export interface Surface {
  mul: number
  bonus: number
}

const NORMAL: Surface = { mul: 1, bonus: 0 }

/** Permukaan di titik dunia (x, y), biasanya tepat di bawah/samping artefak. */
export function surfaceAt(map: TileMap, x: number, y: number): Surface {
  const ch = charAt(map, x, y)
  for (const s of Object.values(config.delivery.surfaces)) if (s.char === ch) return s
  return NORMAL
}

export function applySurface(base: number, s: Surface): number {
  if (base <= 0) return 0
  return Math.max(0, Math.round(base * s.mul) + s.bonus)
}
