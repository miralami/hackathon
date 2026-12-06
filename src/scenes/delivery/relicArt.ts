import relicUrl from '../../../art/export/relic.png'

/**
 * Relik dari art/export/relic.png (6 frame 24x24: utuh 0, kilau 1, chipped 2, cracked 3, critical 4, pecah 5),
 * dipakai di semua tempat relik digambar: dipegang kurir (art.ts), menu judul, almanac, layar gagal, layar ending.
 * Versi Gemini (relic_states / relic_crystal) hanya cadangan bila gambar ini belum termuat.
 */
const img = new Image()
img.src = relicUrl

/** frame -1 = utuh dengan kilau sesekali. (cx, cy) = pusat. scale dibulatkan supaya piksel tetap tajam. */
export function drawRelicPng(g: CanvasRenderingContext2D, cx: number, cy: number, frame: number, t: number, scale = 2): boolean {
  if (!img.complete || img.naturalWidth === 0) return false
  const i = frame < 0 ? (t % 1.6 < 0.2 ? 1 : 0) : Math.min(5, frame)
  const size = 24 * Math.max(1, Math.round(scale))
  g.imageSmoothingEnabled = false
  g.drawImage(img, i * 24, 0, 24, 24, Math.round(cx - size / 2), Math.round(cy - size / 2), size, size)
  return true
}
