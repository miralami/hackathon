import relicUrl from '../../../art/export/crystal_relic.png'

/**
 * Relik gambar tim (art/export/crystal_relic.png, 6 frame 16x16): utuh 0, kilau 1-2, retak 3, retak parah 4,
 * pecah 5. Dipakai di semua tempat relik digambar: dipegang kurir (art.ts), menu judul, almanac, layar gagal,
 * layar ending. Versi Gemini (relic_states / relic_crystal) hanya cadangan bila gambar ini belum termuat.
 *
 * Indeks keadaan yang dipakai pemanggil tetap (warisan relic.png 24x24): 0 utuh, 1 kilau, 2 chipped, 3 cracked,
 * 4 critical, 5 pecah. Dipetakan ke frame baru lewat STATE_FRAME.
 */
const img = new Image()
img.src = relicUrl
const SIZE = 16
const STATE_FRAME = [0, 1, 3, 4, 4, 5]

export const relicReady = (): boolean => img.complete && img.naturalWidth > 0

/** Frame utuh dengan kilau sesekali (dua frame kilau bergantian). */
function shine(t: number): number {
  const p = t % 2.4
  return p < 0.12 ? 1 : p > 1.2 && p < 1.32 ? 2 : 0
}

/** Gambar relik keadaan `state` (-1 = utuh berkilau) berpusat di (cx, cy), skala bilangan bulat `mult`. */
export function drawRelicSprite(g: CanvasRenderingContext2D, cx: number, cy: number, state: number, t: number, mult = 1): boolean {
  if (!relicReady()) return false
  const i = state < 0 || state === 0 ? shine(t) : STATE_FRAME[Math.min(5, state)]!
  const size = SIZE * Math.max(1, Math.round(mult))
  g.imageSmoothingEnabled = false
  g.drawImage(img, i * SIZE, 0, SIZE, SIZE, Math.round(cx - size / 2), Math.round(cy - size / 2), size, size)
  return true
}

/**
 * Untuk pemanggil lama yang memberi `scale` relik 24 px: ukuran tampil dijaga kira-kira sama (16 x 1,5 = 24),
 * dibulatkan ke kelipatan bilangan bulat supaya piksel tetap tajam.
 */
export function drawRelicPng(g: CanvasRenderingContext2D, cx: number, cy: number, frame: number, t: number, scale = 2): boolean {
  return drawRelicSprite(g, cx, cy, frame, t, Math.max(1, Math.round(scale * 1.5)))
}
