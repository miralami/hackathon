import type { PlatformBody } from '../../systems/platformer'
import type { TileMap } from '../../systems/tilemap'
import type { Relic } from './artifact'

/**
 * Pemilik: Lead (#1). PIVOT 2: musuh (RENCANA bagian PIVOT 2, sistem musuh). Kontrak 3: tipe dan titik sambung.
 * Prompt 13: spawn dari karakter level (config.delivery.enemies.chars, sudah jadi titik di map.spawns),
 * perilaku Patroller/Drifter/Sentinel, sentuhan (+touchAdd terbuang lewat hurt(), kebal invuln detik),
 * dash membunuh Patroller/Drifter, Echo (Drifter tiap echoEvery terbuang, maks echoMax).
 */
export type EnemyKind = 'patroller' | 'drifter' | 'sentinel'

export interface Enemy {
  kind: EnemyKind
  x: number
  y: number
  w: number
  h: number
  vx: number
  vy: number
  alive: boolean
}

/** Sentuhan atau bunuh satu frame; index.ts memancarkannya sebagai 'enemy:hit' / 'enemy:kill'. */
export interface EnemyEvent {
  type: 'hit' | 'kill'
  kind: EnemyKind
  add: number
  x: number
  y: number
}

/** Musuh awal level. Kontrak 3: kosong (belum ada level bermusuh). */
export function spawnEnemies(_map: TileMap, _enabled: boolean): Enemy[] {
  return []
}

/** Gerak musuh, sentuhan ke kurir, dan Echo. Kontrak 3: tidak melakukan apa pun. */
export function stepEnemies(_list: Enemy[], _b: PlatformBody, _relic: Relic, _dashing: boolean, _dt: number): EnemyEvent | null {
  return null
}
