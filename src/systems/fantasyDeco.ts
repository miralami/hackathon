import { diamond, h01, leafAt, R, UI, vine } from './fantasy'
import * as uiArt from './uiArt'

/** Hiasan layar judul (bingkai layar penuh + sulur menjuntai), dipisah dari fantasy.ts. */

/** Sulur yang menjuntai vertikal dari (x, y0) sepanjang len, daun ke kiri-kanan. */
export function hangingVine(ctx: CanvasRenderingContext2D, x: number, y0: number, len: number, seed = 0, t = 0, k = 2): void {
  if (uiArt.hangingVineArt(ctx, x, y0, len, seed, t, k)) return
  ctx.save()
  for (let y = y0; y < y0 + len; y += 2) {
    const sway = Math.sin(y * 0.05 + seed + t * 0.8) * (y - y0) * 0.04
    ctx.fillStyle = UI.leafDark
    ctx.fillRect(R(x + sway), R(y), 2 * k - 1, 2)
  }
  for (let y = y0 + 8; y < y0 + len - 4; y += 12 + R(h01(seed, y) * 10)) {
    const sway = Math.sin(y * 0.05 + seed + t * 0.8) * (y - y0) * 0.04
    const dir = h01(y, seed) > 0.5 ? 1 : -1
    leafAt(ctx, x + sway + (dir > 0 ? 2 * k : 0), y, dir, 0, k)
  }
  ctx.restore()
}

/** Bingkai layar penuh (layar menu/levels/almanac): akar berdaun + ornamen sudut + lumut menjuntai lebat. */
export function screenBorder(ctx: CanvasRenderingContext2D, w: number, h: number, t = 0): void {
  const b = 12
  // Tirai lumut menjuntai panjang di sisi kiri/kanan (lebih rimbun seperti referensi)
  hangingVine(ctx, b + 2, b + 24, 185, 3, t, 2)
  hangingVine(ctx, w - b - 24, b + 24, 210, 5, t, 2)
  hangingVine(ctx, b + 40, b + 16, 105, 8, t, 2)
  hangingVine(ctx, w - b - 62, b + 16, 120, 2, t, 2)
  if (uiArt.screenBorderArt(ctx, w, h)) return
  ctx.save()
  ctx.fillStyle = UI.ink
  ctx.fillRect(0, 0, w, b + 2); ctx.fillRect(0, h - b - 2, w, b + 2); ctx.fillRect(0, 0, b + 2, h); ctx.fillRect(w - b - 2, 0, b + 2, h)
  ctx.fillStyle = UI.panelHi
  ctx.fillRect(0, 0, w, b); ctx.fillRect(0, h - b, w, b); ctx.fillRect(0, 0, b, h); ctx.fillRect(w - b, 0, b, h)
  ctx.fillStyle = UI.gold
  ctx.fillRect(b, b, w - 2 * b, 2); ctx.fillRect(b, h - b - 2, w - 2 * b, 2); ctx.fillRect(b, b, 2, h - 2 * b); ctx.fillRect(w - b - 2, b, 2, h - 2 * b)
  ctx.restore()
  vine(ctx, 40, w * 0.4, b + 2, 1, t, 2)
  vine(ctx, w * 0.6, w - 40, b + 2, 4, t, 2)
  vine(ctx, 40, w * 0.33, h - b - 2, 7, t, 2)
  vine(ctx, w * 0.67, w - 40, h - b - 2, 9, t, 2)
  for (const [cx, cy, sx, sy] of [[b, b, 1, 1], [w - b, b, -1, 1], [b, h - b, 1, -1], [w - b, h - b, -1, -1]] as const) {
    ctx.save()
    ctx.fillStyle = UI.ink
    ctx.fillRect(Math.min(cx - sx * 4, cx + sx * 40), Math.min(cy - sy * 4, cy + sy * 4), 44, 8)
    ctx.fillRect(Math.min(cx - sx * 4, cx + sx * 4), Math.min(cy - sy * 4, cy + sy * 40), 8, 44)
    ctx.fillStyle = UI.gold
    ctx.fillRect(Math.min(cx - sx * 2, cx + sx * 38), Math.min(cy - sy * 2, cy + sy * 2), 40, 4)
    ctx.fillRect(Math.min(cx - sx * 2, cx + sx * 2), Math.min(cy - sy * 2, cy + sy * 38), 4, 40)
    ctx.restore()
    leafAt(ctx, cx + sx * 44, cy, sx, 0, 2)
    leafAt(ctx, cx, cy + sy * 44, 0, sy, 2)
    leafAt(ctx, cx + sx * 20, cy + sy * 8, 0, sy, 2)
    ctx.fillStyle = UI.ink
    diamond(ctx, cx + sx * 6, cy + sy * 6, 9)
    ctx.fillStyle = UI.gold
    diamond(ctx, cx + sx * 6, cy + sy * 6, 7)
    ctx.fillStyle = UI.gem
    diamond(ctx, cx + sx * 6, cy + sy * 6, 3.5)
  }
}
