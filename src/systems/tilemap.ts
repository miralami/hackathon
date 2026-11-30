/**
 * Level dari string ASCII. Satu karakter = satu tile.
 *
 *   const map = parseLevel([
 *     '##########',
 *     '#P...c..X#',
 *     '##########',
 *   ], 32)
 *   map.spawns.P   // [{x, y}] titik tengah tile 'P'
 *
 * Karakter di `solid` = tile padat. Karakter lain selain '.' dan spasi dicatat
 * sebagai spawn, lalu tile-nya dikosongkan (kecuali ada di `keep`).
 */

export interface Point {
  x: number
  y: number
}

export interface TileMap {
  cols: number
  rows: number
  size: number
  /** Karakter per tile, indeks = row * cols + col. */
  tiles: string[]
  solid: string
  spawns: Record<string, Point[]>
}

export function parseLevel(rows: readonly string[], size: number, solid = '#', keep = ''): TileMap {
  const cols = rows.reduce((m, r) => Math.max(m, r.length), 0)
  const tiles: string[] = []
  const spawns: Record<string, Point[]> = {}
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = rows[r]![c] ?? '.'
      const isEmpty = ch === '.' || ch === ' '
      if (!isEmpty && !solid.includes(ch)) {
        ;(spawns[ch] ??= []).push({ x: (c + 0.5) * size, y: (r + 0.5) * size })
        tiles.push(keep.includes(ch) ? ch : '.')
      } else {
        tiles.push(isEmpty ? '.' : ch)
      }
    }
  }
  return { cols, rows: rows.length, size, tiles, solid, spawns }
}

export function tileAt(map: TileMap, col: number, row: number): string {
  if (col < 0 || row < 0 || col >= map.cols || row >= map.rows) return map.solid[0] ?? '#'
  return map.tiles[row * map.cols + col]!
}

export function setTile(map: TileMap, col: number, row: number, ch: string): void {
  if (col < 0 || row < 0 || col >= map.cols || row >= map.rows) return
  map.tiles[row * map.cols + col] = ch
}

export function isSolid(map: TileMap, col: number, row: number): boolean {
  return map.solid.includes(tileAt(map, col, row))
}

/** Apakah titik dunia berada di tile padat (luar peta = padat). */
export function solidAt(map: TileMap, x: number, y: number): boolean {
  return isSolid(map, Math.floor(x / map.size), Math.floor(y / map.size))
}

/** Tile (karakter) di titik dunia. */
export function charAt(map: TileMap, x: number, y: number): string {
  return tileAt(map, Math.floor(x / map.size), Math.floor(y / map.size))
}

/** Apakah kotak (x,y = kiri-atas) menyentuh tile padat. */
export function rectSolid(map: TileMap, x: number, y: number, w: number, h: number): boolean {
  const s = map.size
  const c0 = Math.floor(x / s)
  const c1 = Math.floor((x + w - 0.001) / s)
  const r0 = Math.floor(y / s)
  const r1 = Math.floor((y + h - 0.001) / s)
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (isSolid(map, c, r)) return true
  return false
}

export type TileDrawer = (ctx: CanvasRenderingContext2D, ch: string, x: number, y: number, size: number) => void

/** Gambar semua tile non-kosong lewat callback (atau warna solid default). */
export function drawTiles(ctx: CanvasRenderingContext2D, map: TileMap, drawer: TileDrawer | string): void {
  const s = map.size
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const ch = map.tiles[r * map.cols + c]!
      if (ch === '.') continue
      if (typeof drawer === 'string') {
        if (!map.solid.includes(ch)) continue
        ctx.fillStyle = drawer
        ctx.fillRect(c * s, r * s, s, s)
      } else {
        drawer(ctx, ch, c * s, r * s, s)
      }
    }
  }
}
