import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import type { TileMap } from '../../systems/tilemap'
import { blankEnemy } from './enemies'
import type { Enemy } from './enemies'

/**
 * Pemilik: Lead (#1). PIVOT 2 Echo: damage terbuang menagih. Tiap `echoEvery` damage terbuang di level ini muncul
 * satu hantu (maks `echoMax`), mulai level indeks `echoFrom`. Hantu memakai perilaku dan gambar musuh 'ghost'
 * yang sudah ada (spirits.ts, spiritArt.ts): cukup dimasukkan ke daftar musuh level, jadi sentuhan (+touchAdd),
 * dibunuh dash atau kepingan yang dilempar, dan gambarnya ikut. Echo yang dibunuh tidak muncul lagi; yang baru
 * hanya datang dari damage terbuang berikutnya. Ulang level (R) = mulai bersih.
 */
export interface EchoState {
  /** Echo yang sudah muncul di level ini. */
  spawned: number
  /** Sisa detik pemberitahuan HUD (abilityHud.ts). */
  noticeT: number
  /** Sisa detik sebelum Echo berikutnya boleh muncul (echoGap): mengerem spiral kena Echo -> Echo baru. */
  gapT: number
}

const NOTICE_TIME = 3

export function makeEcho(): EchoState {
  return { spawned: 0, noticeT: 0, gapT: 0 }
}

/** Jumlah Echo yang seharusnya sudah muncul untuk damage terbuang ini. */
export function echoTarget(levelIndex: number, wasted: number): number {
  const E = config.delivery.enemies
  if (levelIndex < E.echoFrom) return 0
  return Math.min(E.echoMax, Math.floor(wasted / E.echoEvery))
}

/** Dipanggil index.ts tiap frame main. Memunculkan paling banyak satu Echo; mengembalikannya untuk event. */
export function stepEcho(st: EchoState, levelIndex: number, wasted: number, list: Enemy[], map: TileMap,
  b: PlatformBody, dt: number): Enemy | null {
  st.noticeT = Math.max(0, st.noticeT - dt)
  st.gapT = Math.max(0, st.gapT - dt)
  if (st.gapT > 0 || st.spawned >= echoTarget(levelIndex, wasted)) return null
  const E = config.delivery.enemies
  const G = E.ghost
  const s = map.size
  const cx = b.x + b.w / 2
  // Muncul di sisi yang lebih lapang, masih dalam jangkauan bangun hantu (echoDistance < ghost.wake).
  const side = map.cols * s - cx >= cx ? 1 : -1
  const x = Math.max(s, Math.min(map.cols * s - s - G.w, cx + side * E.echoDistance - G.w / 2))
  const y = Math.max(s, Math.min(map.rows * s - s - G.h, b.y - 40))
  const e = blankEnemy('ghost', x, y, G.w, G.h, -side)
  e.cool = E.echoGrace
  list.push(e)
  st.spawned++
  st.noticeT = NOTICE_TIME
  st.gapT = E.echoGap
  return e
}
