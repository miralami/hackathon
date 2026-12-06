import sheetUrl from '../../art/export/forest_sheet.png'
import { draw } from './draw'
import { goldText, h01, UI } from './fantasy'

/**
 * Pemuat + pemotong aset UI dari art/export/forest_sheet.png (koordinat: forest_sheet.json).
 * Sheet 1:1 digambar skala 2 seperti latar 480x270 di delivery/art.ts; imageSmoothing selalu
 * off dan posisi dibulatkan supaya piksel tajam di 960x540. Setiap fungsi *Art di sini
 * mengembalikan false bila gambar belum termuat atau panel terlalu kecil, lalu pemanggil
 * (fantasy.ts / fantasyDeco.ts) jatuh ke gambar prosedural lama — kode prosedural tidak dihapus.
 * Siklus impor dengan fantasy.ts aman: UI/goldText/h01 hanya dipakai di dalam fungsi.
 */
type R4 = readonly [number, number, number, number]

function load(url: string): HTMLImageElement {
  const img = new Image()
  img.src = url
  return img
}
const IMG = load(sheetUrl)
const ready = (): boolean => IMG.complete && IMG.naturalWidth > 0

/** rect [x,y,w,h] dalam piksel sheet (lihat art/export/forest_sheet.json). */
const A = {
  corner: [3, 220, 82, 48], // sudut layar; anchor kiri-bawah, flip X/Y untuk sudut lain
  stone: [91, 224, 108, 42], // tombol; slice3 [26,26]
  wood: [213, 221, 122, 44], // panel bingkai; slice [12,10,11,11] (kanan 11 supaya bilah emas ikut tetap)
  vine: [341, 233, 138, 24], // divider; permata di src x419..427 (tidak pas di tengah rect)
  moss: [402, 77, 78, 68], // hangingVine; 6 kolom lebar 13px
} as const satisfies Record<string, R4>

/** Gambar potongan sheet ke dest; dibulatkan, tanpa smoothing, flip opsional. */
function drawPart(
  ctx: CanvasRenderingContext2D, r: R4,
  dx: number, dy: number, dw: number, dh: number, fx = false, fy = false,
): void {
  if (dw <= 0 || dh <= 0) return
  ctx.imageSmoothingEnabled = false
  const [sx, sy, sw, sh] = r
  const x = Math.round(dx), y = Math.round(dy), w = Math.round(dw), h = Math.round(dh)
  if (!fx && !fy) {
    ctx.drawImage(IMG, sx, sy, sw, sh, x, y, w, h)
    return
  }
  ctx.save()
  ctx.translate(fx ? x + w : x, fy ? y + h : y)
  ctx.scale(fx ? -1 : 1, fy ? -1 : 1)
  ctx.drawImage(IMG, sx, sy, sw, sh, 0, 0, w, h)
  ctx.restore()
}

/**
 * 9-slice: sudut + tepi atas/bawah tetap 2x, sisanya diregangkan. Bila gem = [y0,y1) berisi
 * baris permata di kolom tepi, kolom kiri/kanan dipecah jadi atas-permata-bawah: hanya bagian
 * atas/bawah kolom yang diregangkan dan permata digambar 2x di tengah tinggi panel.
 */
function nineSlice(
  ctx: CanvasRenderingContext2D, r: R4, s: readonly [number, number, number, number],
  x: number, y: number, w: number, h: number, gem?: readonly [number, number],
): void {
  const [sx, sy, sw, sh] = r
  const [l, t, rr, b] = s
  const L = l * 2, T = t * 2, Rr = rr * 2, B = b * 2
  drawPart(ctx, [sx, sy, l, t], x, y, L, T)
  drawPart(ctx, [sx + sw - rr, sy, rr, t], x + w - Rr, y, Rr, T)
  drawPart(ctx, [sx, sy + sh - b, l, b], x, y + h - B, L, B)
  drawPart(ctx, [sx + sw - rr, sy + sh - b, rr, b], x + w - Rr, y + h - B, Rr, B)
  drawPart(ctx, [sx + l, sy, sw - l - rr, t], x + L, y, w - L - Rr, T)
  drawPart(ctx, [sx + l, sy + sh - b, sw - l - rr, b], x + L, y + h - B, w - L - Rr, B)
  const midT = sy + t, midH = sh - t - b, bandY = y + T, bandH = h - T - B
  if (!gem) {
    drawPart(ctx, [sx, midT, l, midH], x, bandY, L, bandH)
    drawPart(ctx, [sx + sw - rr, midT, rr, midH], x + w - Rr, bandY, Rr, bandH)
    drawPart(ctx, [sx + l, midT, sw - l - rr, midH], x + L, bandY, w - L - Rr, bandH)
    return
  }
  const [g0, g1] = gem
  const gh = Math.min((g1 - g0) * 2, bandH)
  const gy = bandY + Math.round((bandH - gh) / 2)
  for (const [ox, rw, rsx] of [[x, L, sx], [x + w - Rr, Rr, sx + sw - rr]] as const) {
    drawPart(ctx, [rsx, midT, rw / 2, g0 - t], ox, bandY, rw, gy - bandY)
    drawPart(ctx, [rsx, sy + g0, rw / 2, g1 - g0], ox, gy, rw, gh)
    drawPart(ctx, [rsx, sy + g1, rw / 2, t + midH - g1], ox, gy + gh, rw, bandY + bandH - gy - gh)
  }
  drawPart(ctx, [sx + l, midT, sw - l - rr, midH], x + L, bandY, w - L - Rr, bandH)
}

/** Regang horizontal saja (slice3), tinggi diskalakan ke h; tepi sempit dikecilkan bila perlu. */
function threeSlice(
  ctx: CanvasRenderingContext2D, r: R4, s: readonly [number, number],
  x: number, y: number, w: number, h: number,
): void {
  const [sx, sy, sw, sh] = r
  let L = s[0] * 2, Rr = s[1] * 2
  if (L + Rr + 16 > w) {
    const k = Math.max(0.3, (w - 16) / (L + Rr))
    L = Math.round(L * k)
    Rr = Math.round(Rr * k)
  }
  drawPart(ctx, [sx, sy, s[0], sh], x, y, L, h)
  drawPart(ctx, [sx + sw - s[1], sy, s[1], sh], x + w - Rr, y, Rr, h)
  drawPart(ctx, [sx + s[0], sy, sw - s[0] - s[1], sh], x + L, y, w - L - Rr, h)
}

/** Panel kayu 9-slice; gem = tint tipis pada bingkai bila bukan warna default. */
export function frameArt(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
  alpha: number, gem: string,
): boolean {
  if (!ready() || w < 46 || h < 42) return false
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  ctx.save()
  ctx.globalAlpha = alpha
  nineSlice(ctx, A.wood, [12, 10, 11, 11], x, y, w, h, [15, 25])
  if (gem !== UI.gem) {
    ctx.globalCompositeOperation = 'source-atop'
    ctx.globalAlpha = 0.14
    ctx.fillStyle = gem
    ctx.fillRect(x, y, w, h)
  }
  ctx.restore()
  return true
}

/** Tombol batu (slice3) + label goldText; hover: naik 2px, glow emas tipis, label terang. */
export function buttonArt(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
  label: string, hovered: boolean, size: number, t: number,
): boolean {
  if (!ready() || w < 40 || h < 20) return false
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  const dy = hovered ? -2 : 0
  ctx.save()
  if (hovered) {
    draw.glow(ctx, x + w / 2, y + h / 2 + dy, Math.max(w, h) * 0.7, UI.gold, 0.14 + 0.05 * Math.sin(t * 6))
  }
  threeSlice(ctx, A.stone, [26, 26], x, y + dy, w, h)
  ctx.restore()
  goldText(ctx, label, x + w / 2, y + dy + h / 2 + 1, size, hovered)
  return true
}

/** Pembatas sulur: skala 2x, dipotong ke lebar w, permata tetap di tengah cx (ubin bila perlu). */
export function dividerArt(
  ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, alpha: number,
): boolean {
  if (!ready() || w < 40) return false
  const iw = 138 * 2, ih = 24 * 2, gemOff = (419 - 341 + 4) * 2 // permata di 419..427 -> pusat 423
  const left = Math.round(cx - w / 2)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.beginPath()
  ctx.rect(left, Math.round(y - ih / 2), Math.round(w), ih)
  ctx.clip()
  // Ubin ke kiri/kanan supaya lebar tercakup; salinan lain bergeming di luar klip kecuali pusat.
  for (let n = -2; n <= 2; n++) drawPart(ctx, A.vine, cx - gemOff + n * iw, y - ih / 2, iw, ih)
  ctx.restore()
  return true
}

/** Empat ornamen sudut (asli = kiri-bawah; flip X/Y untuk sudut lain), skala 2. */
export function screenBorderArt(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  if (!ready()) return false
  const cw = 82 * 2, ch = 48 * 2
  drawPart(ctx, A.corner, 0, h - ch, cw, ch)
  drawPart(ctx, A.corner, w - cw, h - ch, cw, ch, true)
  drawPart(ctx, A.corner, 0, 0, cw, ch, false, true)
  drawPart(ctx, A.corner, w - cw, 0, cw, ch, true, true)
  return true
}

/** Sulur menjuntai: potongan world.hangingMoss (kolom = seed), dipotong ke len, goyang dari t. */
export function hangingVineArt(
  ctx: CanvasRenderingContext2D, x: number, y0: number, len: number, seed: number, t: number, k: number,
): boolean {
  if (!ready() || len <= 0 || k <= 0) return false
  const colW = 13, natural = 68 * k
  const col = Math.floor(h01(seed, x) * 6) % 6
  const sway = Math.round(Math.sin(t * 0.8 + seed) * 3)
  const stretch = len > natural
  const srcH = stretch ? 68 : len / k
  drawPart(ctx, [A.moss[0] + col * colW, A.moss[1], colW, srcH], x + sway, y0, colW * k, stretch ? len : srcH * k)
  return true
}
