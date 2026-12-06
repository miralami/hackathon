import sheetUrl from '../../art/export/forest_sheet.png'
import { draw } from './draw'
import { goldText, h01, UI } from './fantasy'
import * as ov from './uiOvergrown'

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
  wood: [213, 221, 122, 44], // panel bingkai cadangan; slice [12,10,11,11]
  vine: [341, 233, 138, 24], // divider cadangan
  moss: [402, 77, 78, 68], // hangingVine; 6 kolom lebar 13px
  roots: [83, 73, 74, 66], // akar besar sudut bawah layar menu
  mush: [329, 92, 72, 50], // jamur bercahaya dekor menu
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

/** Panel kayu-batu berlumut 9-slice (DI-TILE, tidak melar, bebas bug halo source-atop). */
export function frameArt(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
  alpha: number, gem: string,
): boolean {
  if (ov.drawBarkPanel(ctx, x, y, w, h, alpha, gem)) return true
  if (!ready() || w < 46 || h < 42) return false
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  ctx.save()
  ctx.globalAlpha = alpha
  nineSlice(ctx, A.wood, [12, 10, 11, 11], x, y, w, h, [15, 25])
  if (gem !== UI.gem) {
    ctx.strokeStyle = gem
    ctx.lineWidth = 2
    ctx.strokeRect(x + 8, y + 8, w - 16, h - 16)
  }
  ctx.restore()
  return true
}

/** Tombol batu bertekstur (stonePanel); otomatis pakai batu kotak/panah bila tombol sempit. */
export function buttonArt(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
  label: string, hovered: boolean, size: number, t: number,
): boolean {
  if ((label === '<' || label === '>') && w <= 68) {
    if (ov.drawSquareStone(ctx, x, y, w, h, label === '<' ? 'left' : 'right', hovered, t)) return true
  }
  if (w <= 48 && h <= 48 && ov.drawSquareStone(ctx, x, y, w, h, 'key', hovered, t)) {
    goldText(ctx, label, x + w / 2, y + (hovered ? -2 : 0) + h / 2 + 1, size, hovered)
    return true
  }
  if (!ready() || w < 40 || h < 20) return false
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  const dy = hovered ? -2 : 0
  ctx.save()
  if (hovered) {
    draw.glow(ctx, x + w / 2, y + h / 2 + dy, Math.max(w, h) * 0.72, UI.gold, 0.18 + 0.05 * Math.sin(t * 6))
  }
  threeSlice(ctx, A.stone, [26, 26], x, y + dy, w, h)
  ctx.restore()
  if (hovered) {
    const bob = Math.sin(t * 6) * 2.5
    ov.drawUiSprite(ctx, 'cursor_shard', x - 14 - bob, y + dy + h / 2, 1)
  }
  goldText(ctx, label, x + w / 2, y + dy + h / 2 + 1, size, hovered)
  return true
}

/** Pembatas akar emas berdaun ramping (24px, tidak menabrak teks) dengan fallback vineBorder. */
export function dividerArt(
  ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, alpha: number,
): boolean {
  if (ov.drawRootDivider(ctx, cx, y, w, alpha)) return true
  if (!ready() || w < 40) return false
  const iw = 138 * 2, ih = 24 * 2, gemOff = (419 - 341 + 4) * 2
  const left = Math.round(cx - w / 2)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.beginPath()
  ctx.rect(left, Math.round(y - ih / 2), Math.round(w), ih)
  ctx.clip()
  for (let n = -2; n <= 2; n++) drawPart(ctx, A.vine, cx - gemOff + n * iw, y - ih / 2, iw, ih)
  ctx.restore()
  return true
}

/** Bingkai layar penuh rimbun (akar emas + tirai lumut + akar sudut bawah + 4 ornamen sudut). */
export function screenBorderArt(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  if (!ready()) return false
  // Akar pohon besar & jamur bercahaya mengerubungi sisi bawah kiri-kanan layar menu
  ctx.save()
  ctx.globalAlpha = 0.82
  drawPart(ctx, A.roots, 10, h - 132, 148, 132)
  drawPart(ctx, A.roots, w - 158, h - 132, 148, 132, true)
  ctx.globalAlpha = 0.72
  drawPart(ctx, A.mush, 118, h - 98, 108, 75)
  drawPart(ctx, A.mush, w - 226, h - 92, 96, 66, true)
  ctx.restore()
  // Tepi akar melilit emas 4 sisi + lumut lebat di kanopi atas
  ov.drawRootEdge(ctx, 110, 0, w - 220, false, false)
  ov.drawRootEdge(ctx, 110, h - 24, w - 220, false, true)
  ov.drawRootEdge(ctx, 12, 72, h - 144, true, false)
  ov.drawRootEdge(ctx, w - 12, 72, h - 144, true, true)
  ov.drawMossCanopy(ctx, 96, 12, w - 192, 1.35, 0.82)
  // 4 ornamen sudut emas berdaun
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
