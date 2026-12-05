import type { TileMap } from '../../systems/tilemap'

/**
 * Pemilik: Level (#2). Soket 'o', jembatan glitch '%', dinding segel '|'.
 * Kontrak 2 (Lead): tanda tangan saja; isi di prompt 8.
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

export function findSockets(_map: TileMap): Socket[] {
  return []
}

/** Isi soket dan buka jembatan/segel miliknya. Mengembalikan tile yang berubah. */
export function openSocket(_map: TileMap, socket: Socket, _all: readonly Socket[] = []): TileChange[] {
  socket.filled = true
  return []
}

/** Soket kosong terdekat dalam jangkauan (px) dari titik, atau null. */
export function socketNear(_sockets: readonly Socket[], _x: number, _y: number, _range = 0): Socket | null {
  return null
}
