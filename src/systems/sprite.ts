/**
 * Sprite pixel-art dari string ASCII. AI cukup menulis baris karakter,
 * tanpa file gambar. Hasil di-cache sebagai canvas sekali buat.
 *
 *   const hero = makeSprite(['.XX.', 'XXXX', '.X X'], { X: '#3ef0c8' })
 *   drawSprite(ctx, hero, x, y, { scale: 4, flipX: true })
 *
 * Karakter yang tidak ada di palet (mis. '.' atau spasi) = transparan.
 */

export interface Sprite {
  canvas: HTMLCanvasElement
  /** Ukuran dalam piksel sumber (sebelum scale). */
  w: number
  h: number
}

const cache = new Map<string, Sprite>()

export function makeSprite(rows: readonly string[], palette: Readonly<Record<string, string>>): Sprite {
  const key = rows.join('\n') + '|' + JSON.stringify(palette)
  const hit = cache.get(key)
  if (hit) return hit

  const h = rows.length
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, w)
  canvas.height = Math.max(1, h)
  const g = canvas.getContext('2d')!
  for (let y = 0; y < h; y++) {
    const row = rows[y]!
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]!]
      if (!color) continue
      g.fillStyle = color
      g.fillRect(x, y, 1, 1)
    }
  }
  const sprite = { canvas, w, h }
  cache.set(key, sprite)
  return sprite
}

/** Beberapa frame animasi dari daftar grid. */
export function makeFrames(
  frames: readonly (readonly string[])[],
  palette: Readonly<Record<string, string>>,
): Sprite[] {
  return frames.map((f) => makeSprite(f, palette))
}

/** Pilih frame berdasarkan waktu. */
export function frameAt(frames: readonly Sprite[], time: number, fps = 8): Sprite {
  return frames[Math.floor(time * fps) % frames.length]!
}

export interface SpriteOpts {
  scale?: number
  flipX?: boolean
  flipY?: boolean
  rot?: number
  alpha?: number
  /** Titik jangkar 0..1; default tengah (0.5, 0.5). */
  ax?: number
  ay?: number
}

export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number, o: SpriteOpts = {}): void {
  const scale = o.scale ?? 1
  const w = s.w * scale
  const h = s.h * scale
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.globalAlpha = o.alpha ?? 1
  ctx.translate(x, y)
  if (o.rot) ctx.rotate(o.rot)
  ctx.scale(o.flipX ? -1 : 1, o.flipY ? -1 : 1)
  ctx.drawImage(s.canvas, -w * (o.ax ?? 0.5), -h * (o.ay ?? 0.5), w, h)
  ctx.restore()
}
