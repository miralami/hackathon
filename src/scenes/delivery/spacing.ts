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
