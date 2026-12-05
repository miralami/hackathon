import { config } from '../../config'
import { ui } from '../../systems/ui'
import { resultColor, resultText } from './receiver'
import type { DeliveryView } from './types'

/**
 * Pemilik: Low-spec + HUD (#3). HUD digambar SETELAH dunia, resolusi penuh (selalu tajam).
 * Kiri atas: meter relik (zona 50-79, bagian terbuang beda warna), label state, kepingan + soket.
 * Kanan atas: LEVEL n/5. Baris kepingan/soket hanya di level bersoket. Tengah atas: peringatan relik. Dekat soket: prompt E.
 */
export function drawHud(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const p = config.palette
  const { texts, colors } = config.delivery
  const { w, h } = config.view
  drawDamageMeter(ctx, v.relic.damage, v.relic.wasted, 24, 48)
  ui.text(ctx, v.artifactState, 24 + 260 + 14, 55, { size: 13, weight: 'bold', color: stateColor(v.relic.damage) })
  if (v.sockets.length > 0) drawShards(ctx, v, 24, 92)
  const def = config.delivery.levels[v.levelIndex]

  ui.text(ctx, `${texts.levelLabel} ${v.levelIndex + 1}/${v.levelCount}`, w - 24, 30, { size: 14, weight: 'bold', color: p.fg, align: 'right' })
  ui.text(ctx, v.levelName, w - 24, 50, { size: 12, color: p.dim, align: 'right' })
  if (def?.goal) ui.text(ctx, def.goal, w / 2, 84, { size: 13, color: p.fg, align: 'center', alpha: 0.85 })

  if (v.phase === 'play') {
    drawSocketPrompt(ctx, v)
    if (def?.slamHint && v.shards === 0 && v.sockets.every((s) => !s.filled)) drawSlamHint(ctx, v)
    if (v.warning) ui.text(ctx, v.sockets.length ? texts.noRelic : texts.tooCracked, w / 2, 112, { size: 18, weight: 'bold', color: p.danger, align: 'center', shadow: p.danger })
  }

  const r = v.receiver
  if (r.scanT > 0) ui.text(ctx, texts.scanning, 24, 140, { size: 16, color: colors.glass })
  else if (v.phase === 'play' && r.result && r.resultT > 0) {
    ui.text(ctx, resultText(r.result), 24, 140, { size: 16, weight: 'bold', color: resultColor(r.result) })
  }
  ctx.fillStyle = 'rgba(5, 6, 10, 0.7)'
  ctx.fillRect(w / 2 - 210, h - 24, 420, 20)
  ui.text(ctx, texts.hint, w / 2, h - 14, { size: 12, color: p.dim, align: 'center' })
}

function stateColor(dmg: number): string {
  const p = config.palette
  const { accept } = config.delivery
  return dmg < accept.min ? config.delivery.colors.glass : dmg <= accept.max ? p.accent : p.danger
}

/**
 * Angka damage + bar 0-100: bagian kepingan (sengaja) dari kiri, bagian terbuang (tidak sengaja,
 * merah bergaris) dari kanan, penanda putih di posisi total. Zona terima ditandai kotak. (x,y) = kiri-atas bar.
 */
export function drawDamageMeter(ctx: CanvasRenderingContext2D, dmg: number, wasted: number, x: number, y: number): void {
  const p = config.palette
  const { accept, texts, colors } = config.delivery
  const w = 260
  const h = 14
  ui.text(ctx, `${texts.damage} ${dmg}`, x, y - 18, { size: 18, weight: 'bold', color: p.fg })
  if (wasted > 0) ui.text(ctx, `${texts.wasted} ${wasted}`, x + w, y - 18, { size: 12, color: colors.wasted, align: 'right' })
  ui.bar(ctx, x, y, w, h, 0, { radius: 2 })
  const planned = Math.max(0, dmg - wasted)
  ctx.fillStyle = stateColor(dmg)
  ctx.fillRect(x, y, (w * planned) / 100, h)
  // Terbuang tumbuh dari kanan (100) ke kiri; bertemu bagian kepingan = pecah.
  const ww = (w * Math.min(wasted, 100 - planned)) / 100
  const wx = x + w - ww
  if (ww > 0) {
    ctx.fillStyle = colors.wasted
    ctx.fillRect(wx, y, ww, h)
    ctx.fillStyle = 'rgba(5, 6, 10, 0.45)'
    for (let sx = wx + 2; sx < wx + ww; sx += 6) ctx.fillRect(sx, y, 2, h)
    // Total tidak lagi sama dengan panjang isi kiri: penanda putih di posisi total, dibaca terhadap kotak 50-79.
    const tx = x + (w * Math.min(dmg, 100)) / 100
    ctx.fillStyle = p.fg
    ctx.fillRect(tx - 1, y - 5, 2, h + 10)
    ctx.beginPath()
    ctx.moveTo(tx - 5, y - 10)
    ctx.lineTo(tx + 5, y - 10)
    ctx.lineTo(tx, y - 4)
    ctx.closePath()
    ctx.fill()
  }
  const zx = x + (w * accept.min) / 100
  const zw = (w * (accept.max + 1 - accept.min)) / 100
  ctx.strokeStyle = p.good
  ctx.lineWidth = 2
  ctx.strokeRect(zx, y - 3, zw, h + 6)
  ui.text(ctx, `${accept.min}-${accept.max}`, zx + zw / 2, y + h + 12, { size: 11, color: p.good, align: 'center' })
}

/** Kepingan di tas (berlian) + soket level (lingkaran kosong/terisi). */
function drawShards(ctx: CanvasRenderingContext2D, v: DeliveryView, x: number, y: number): void {
  const { texts, colors } = config.delivery
  ui.text(ctx, texts.shards, x, y, { size: 12, weight: 'bold', color: config.palette.dim })
  let cx = x + 62
  for (let i = 0; i < Math.max(v.shards, 1); i++) {
    shardIcon(ctx, cx, y, 7, i < v.shards ? colors.shard : 'rgba(255,255,255,0.15)')
    cx += 18
  }
  cx += 14
  ui.text(ctx, texts.sockets, cx, y, { size: 12, weight: 'bold', color: config.palette.dim })
  cx += 70
  for (const s of v.sockets) {
    ctx.beginPath()
    ctx.arc(cx, y, 6, 0, Math.PI * 2)
    ctx.lineWidth = 2
    ctx.strokeStyle = colors.socket
    ctx.stroke()
    if (s.filled) {
      ctx.fillStyle = colors.shard
      ctx.fill()
    }
    cx += 18
  }
}

export function shardIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.lineTo(x + r * 0.65, y)
  ctx.lineTo(x, y + r)
  ctx.lineTo(x - r * 0.65, y)
  ctx.closePath()
  ctx.fill()
}

/** Prompt di atas soket terdekat: "E" bila ada kepingan, atau cara mendapatkannya. */
function drawSocketPrompt(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const s = v.nearSocket
  if (!s) return
  const { texts, colors } = config.delivery
  const has = v.shards > 0
  const y = s.y - 40
  if (has) {
    ctx.fillStyle = colors.shard
    ctx.fillRect(s.x - 11, y - 11, 22, 22)
    ui.text(ctx, 'E', s.x, y + 1, { size: 15, weight: 'bold', color: config.palette.bg, align: 'center' })
  }
  ui.text(ctx, has ? texts.socketHint : texts.socketEmpty, s.x, y - 22, {
    size: 12, color: has ? colors.shard : config.palette.fg, align: 'center',
  })
}

/** L1 sampai kepingan pertama: panah + teks di atas cekungan batu altar. */
function drawSlamHint(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const m = v.level.map
  let sx = 0
  let n = 0
  let top = Infinity
  for (let i = 0; i < m.tiles.length; i++) {
    if (m.tiles[i] !== '=') continue
    const r = Math.floor(i / m.cols)
    sx += (i % m.cols) + 0.5
    n++
    top = Math.min(top, r)
  }
  if (!n) return
  const x = (sx / n) * m.size
  const y = (top - 2.2) * m.size + Math.sin(v.time * 4) * 4
  const col = config.delivery.colors.plate
  ui.text(ctx, config.delivery.texts.slamHint, x, y - 40, { size: 14, weight: 'bold', color: col, align: 'center', shadow: col })
  ui.text(ctx, config.delivery.texts.slamHint2, x, y - 22, { size: 12, color: config.palette.fg, align: 'center' })
  ctx.fillStyle = col
  ctx.beginPath()
  ctx.moveTo(x - 9, y - 6)
  ctx.lineTo(x + 9, y - 6)
  ctx.lineTo(x, y + 6)
  ctx.closePath()
  ctx.fill()
}
