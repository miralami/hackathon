/**
 * Pemilik: Level (#2). Aturan jarak antar-aset: minimal 1 tile kosong antara dua objek berbeda
 * (segel, soket, jembatan, batu altar, hazard, foam, spawn, altar/finish beserta bingkainya).
 * Dipanggil loadLevel saat dev (peringatan di konsol) dan oleh uji headless.
 */
const OBJECTS = '|o%=^~P'

/** Mengembalikan daftar pelanggaran (kosong = lolos). */
export function spacingIssues(rows: readonly string[]): string[] {
  const at = (c: number, r: number): string => rows[r]?.[c] ?? '#'
  const out: string[] = []
  // Bingkai altar: pilar menjorok 1 tile ke kiri/kanan zona R, ambang 2 tile di atasnya.
  let c0 = Infinity, c1 = -1, r0 = Infinity, r1 = -1
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== 'R') return
    c0 = Math.min(c0, c); c1 = Math.max(c1, c); r0 = Math.min(r0, r); r1 = Math.max(r1, r)
  }))
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (!OBJECTS.includes(ch)) return
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const n = at(c + dx, r + dy)
        if (n !== ch && OBJECTS.includes(n) && (dy > 0 || (dy === 0 && dx > 0))) out.push(`'${ch}' (${c},${r}) menempel '${n}'`)
      }
    }
    // Zona bingkai altar + 1 tile jarak.
    if (c1 >= 0 && c >= c0 - 2 && c <= c1 + 2 && r >= r0 - 3 && r <= r1 + 1) out.push(`'${ch}' (${c},${r}) terlalu dekat altar`)
  }))
  return out
}

/** Tile yang bisa jadi pijakan objek (jembatan tidak dihitung: objek tidak boleh berdiri di atasnya). */
const GROUND = '#=~^'

/**
 * Objek yang harus berdiri di tanah: soket `o`, dasar kolom segel `|` (bukan trapdoor mendatar), baris bawah zona altar `R`.
 * Tile tepat di bawahnya wajib padat; bila tidak, objek tampak melayang (dikembalikan sebagai masalah).
 * Soket di pilar selebar 1 tile juga dilaporkan karena idol 48 px menggantung di kedua sisi.
 */
export function floatingIssues(rows: readonly string[]): string[] {
  const at = (c: number, r: number): string => rows[r]?.[c] ?? '#'
  const out: string[] = []
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    const below = at(c, r + 1)
    if (ch === 'o' || ch === 'R' || ch === '|') {
      if (below === ch) return
      // Segel mendatar (trapdoor di lantai) memang di atas lorong: bukan objek berdiri.
      if (ch === '|' && (at(c - 1, r) === '|' || at(c + 1, r) === '|')) return
      if (!GROUND.includes(below)) out.push(`'${ch}' (${c},${r}) melayang: tile bawah '${below}' bukan tanah`)
      else if (ch === 'o' && !GROUND.includes(at(c - 1, r + 1)) && !GROUND.includes(at(c + 1, r + 1))) {
        out.push(`'o' (${c},${r}) di pilar selebar 1 tile: idol menggantung, lebarkan pijakan`)
      }
    }
  }))
  return out
}
