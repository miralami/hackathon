import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import { rectSolid, setTile, tileAt } from '../../systems/tilemap'
import type { TileMap } from '../../systems/tilemap'

/**
 * Pemilik: Level (#2). Soket 'o', jembatan glitch '%', dinding segel '|'.
 * - Soket: tidak padat (pilar kecil di lantai), tekan E di dekatnya untuk memasang kepingan.
 * - Jembatan '%': tidak padat sampai soketnya terisi, lalu jadi '&' (padat).
 * - Segel '|': padat sampai soketnya terisi, lalu jadi ':' (tidak padat, sisa samar).
 * Pemilik satu kelompok '%' / '|' yang bersambung = soket terdekat ke salah satu tile kelompok
 * itu, asal dalam socketRadius tile. Jadi satu soket membuka seluruh jembatan/segel miliknya.
 */
export interface Socket {
  /** Indeks soket (urutan baca kiri-atas ke kanan-bawah). */
  id: number
  col: number
  row: number
  /** Pusat tile (px). */
  x: number
  y: number
  filled: boolean
}

/** Tile yang berubah karena soket terisi. */
export interface TileChange {
  col: number
  row: number
  from: string
  to: string
}

export function findSockets(map: TileMap): Socket[] {
  const T = config.delivery.tiles
  const out: Socket[] = []
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (tileAt(map, c, r) !== T.socket) continue
      const s = map.size
      out.push({ id: out.length, col: c, row: r, x: (c + 0.5) * s, y: (r + 0.5) * s, filled: false })
    }
  }
  return out
}

/** Kelompok tile bersambung (4 arah) dengan karakter sama, mulai dari (c, r). */
function group(map: TileMap, c: number, r: number, seen: Set<number>): Array<[number, number]> {
  const ch = tileAt(map, c, r)
  const out: Array<[number, number]> = []
  const stack: Array<[number, number]> = [[c, r]]
  while (stack.length) {
    const [x, y] = stack.pop()!
    const k = y * map.cols + x
    if (seen.has(k) || tileAt(map, x, y) !== ch || x < 0 || y < 0 || x >= map.cols || y >= map.rows) continue
    seen.add(k)
    out.push([x, y])
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  return out
}

/** Soket pemilik kelompok: jarak terdekat ke salah satu tile (dalam radius), atau null. */
function ownerOf(tiles: Array<[number, number]>, sockets: readonly Socket[]): Socket | null {
  let best: Socket | null = null
  let bestD = config.delivery.socketRadius + 1e-6
  for (const s of sockets) {
    for (const [c, r] of tiles) {
      const d = Math.hypot(c - s.col, r - s.row)
      if (d < bestD) {
        bestD = d
        best = s
      }
    }
  }
  return best
}

/**
 * Isi soket dan buka jembatan/segel miliknya. Mengembalikan tile yang berubah.
 * body (opsional): kurir yang tertimpa jembatan yang memadat didorong ke atas sampai bebas.
 */
export function openSocket(map: TileMap, socket: Socket, all: readonly Socket[] = [socket], body?: PlatformBody): TileChange[] {
  const T = config.delivery.tiles
  const swap: Record<string, string> = { [T.bridge]: T.bridgeOpen, [T.seal]: T.sealOpen }
  socket.filled = true
  setTile(map, socket.col, socket.row, T.socketFilled)
  const seen = new Set<number>()
  const changes: TileChange[] = []
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const from = tileAt(map, c, r)
      const to = swap[from]
      if (!to || seen.has(r * map.cols + c)) continue
      const tiles = group(map, c, r, seen)
      if (ownerOf(tiles, all) !== socket) continue
      for (const [x, y] of tiles) {
        setTile(map, x, y, to)
        changes.push({ col: x, row: y, from, to })
      }
    }
  }
  for (let i = 0; body && i < 90 && rectSolid(map, body.x, body.y, body.w, body.h); i++) body.y -= 1
  return changes
}

/** Soket kosong terdekat dalam jangkauan (px) dari titik, atau null. */
export function socketNear(sockets: readonly Socket[], x: number, y: number, range: number = config.delivery.socketRange): Socket | null {
  let best: Socket | null = null
  let bestD: number = range
  for (const s of sockets) {
    const d = Math.hypot(s.x - x, s.y - y)
    if (!s.filled && d <= bestD) {
      bestD = d
      best = s
    }
  }
  return best
}

/** Soket yang masih kosong. */
export function emptySockets(sockets: readonly Socket[]): number {
  return sockets.filter((s) => !s.filled).length
}
