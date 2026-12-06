import { config } from '../../config'
import { gIcon } from './artGemini'
import { diamond, frame, goldText, scroll, UI } from '../../systems/fantasy'
import { ui } from '../../systems/ui'
import { getArtifactState } from './artifact'
import { resultColor, resultText } from './receiver'
import type { DeliveryView } from './types'

/**
 * Pemilik: Low-spec + HUD (#3). HUD digambar SETELAH dunia, resolusi penuh (selalu tajam).
 * Kiri atas: meter relik (bagian terbuang beda warna, label state di dalam bar), kepingan + soket.
 * Kanan atas: LEVEL n/N. Gaya panel fantasi (systems/fantasy). Baris kepingan/soket hanya di level bersoket. Tengah atas: peringatan relik
 * (dan "cukup kepingan" saat dekat batu altar). Dekat soket: prompt E.
 */
export function drawHud(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { texts } = config.delivery
  const { w, h } = config.view
  const def = config.delivery.levels[v.levelIndex]

  // Kiri atas: panel relik (meter + state, lalu kepingan/soket).
  const shardRow = v.sockets.length > 0
  frame(ctx, 14, 12, 352, shardRow ? 110 : 80, 0.88)
  drawDamageMeter(ctx, v.relic.damage, v.relic.wasted, 30, 50)
  gIcon(ctx, 'relic_life', 330, 26)
  if (shardRow) drawShards(ctx, v, 30, 102)

  // Kanan atas: level.
  frame(ctx, w - 194, 12, 180, 58, 0.88)
  goldText(ctx, `${texts.levelLabel} ${v.levelIndex + 1}/${v.levelCount}`, w - 104, 33, 18)
  ui.text(ctx, v.levelName.toUpperCase(), w - 104, 54, { size: 12, weight: 'bold', color: UI.parchment, align: 'center' })

  // Tengah atas: tujuan (dipecah per kalimat supaya muat di antara panel).
  if (def?.goal) {
    const lines = def.goal.split(/(?<=\.) /)
    scroll(ctx, 396, 16, w - 194 - 396 - 30, 18 + lines.length * 17)
    lines.forEach((line, i) => ui.text(ctx, line.toUpperCase(), (384 + w - 212) / 2, 32 + i * 17, { size: 12, weight: 'bold', color: UI.scrollInk, align: 'center', outline: false }))
  }

  if (v.phase === 'play') {
    drawSocketPrompt(ctx, v)
    if (def?.slamHint && v.shards === 0 && v.sockets.every((s) => !s.filled)) drawSlamHint(ctx, v)
    if (v.warning) {
      const warn = v.sockets.length ? texts.noRelic : texts.tooCracked
      const ww = ui.measure(ctx, warn, 18, 'bold') + 48
      frame(ctx, w / 2 - ww / 2, 172, ww, 34, 0.92, UI.danger)
      ui.text(ctx, warn, w / 2, 190, { size: 18, weight: 'bold', color: UI.danger, align: 'center' })
    } else if (v.enough && nearStone(v, 4)) {
      // Bukan bahaya langsung: emas, tanpa kilat/guncangan. Banting lagi tetap menghancurkan relik.
      const ww = ui.measure(ctx, texts.enoughShards, 16, 'bold') + 48
      frame(ctx, w / 2 - ww / 2, 172, ww, 32, 0.92, UI.gold)
      ui.text(ctx, texts.enoughShards, w / 2, 189, { size: 16, weight: 'bold', color: UI.goldHi, align: 'center' })
    }
  }

  // Pesan altar di tengah, di atas area main.
  const r = v.receiver
  const msg = r.scanT > 0 ? texts.scanning : v.phase === 'play' && r.result && r.resultT > 0 ? resultText(r.result) : ''
  if (msg) {
    const col = r.scanT > 0 ? config.delivery.colors.glass : resultColor(r.result!)
    const mw = ui.measure(ctx, msg, 16, 'bold') + 48
    frame(ctx, w / 2 - mw / 2, 134, mw, 32, 0.9, col)
    ui.text(ctx, msg, w / 2, 151, { size: 16, weight: 'bold', color: col, align: 'center' })
  }

  // Bawah: petunjuk kontrol; memudar setelah hintTime detik main (lantai baris bawah tetap terlihat).
  const hintA = v.phase === 'play' ? Math.max(0, Math.min(1, config.delivery.hintTime + 1 - v.time)) : 1
  if (hintA > 0) {
    frame(ctx, w / 2 - 280, h - 30, 560, 24, 0.85 * hintA)
    ui.text(ctx, texts.hint, w / 2, h - 18, { size: 12, color: UI.muted, align: 'center', alpha: hintA })
  }
}

function stateColor(dmg: number): string {
  const { states } = config.delivery
  return dmg < states.cracked ? UI.gem : dmg < states.critical ? UI.good : UI.danger
}

/**
 * Angka damage + bar 0-100: bagian kepingan (sengaja) dari kiri, bagian terbuang (tidak sengaja,
 * merah bergaris) dari kanan, penanda di posisi total. (x,y) = kiri-atas bar.
 */
export function drawDamageMeter(ctx: CanvasRenderingContext2D, dmg: number, wasted: number, x: number, y: number): void {
  const { texts, colors } = config.delivery
  const w = 300
  const h = 18
  ui.text(ctx, `${texts.damage}: ${dmg} / 100`, x, y - 19, { size: 17, weight: 'bold', color: UI.parchment })
  // CRITICAL mengubah aturan (input tertunda, lag.ts): penanda tetap di kiri bawah bar.
  if (dmg >= config.delivery.states.critical && dmg < config.delivery.states.shattered) {
    ui.text(ctx, texts.controlsLag, x, y + h + 13, { size: 11, weight: 'bold', color: UI.danger })
  }
  if (wasted > 0) ui.text(ctx, `${texts.wasted} ${wasted}`, x + w, y + h + 13, { size: 11, weight: "bold", color: colors.wasted, align: "right" })
  // Wadah: tinta + bingkai emas tua.
  ctx.fillStyle = UI.ink
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6)
  ctx.fillStyle = UI.goldDark
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4)
  ctx.fillStyle = '#120b24'
  ctx.fillRect(x, y, w, h)
  const planned = Math.max(0, dmg - wasted)
  const pw = (w * planned) / 100
  if (pw > 0) {
    ctx.fillStyle = stateColor(dmg)
    ctx.fillRect(x, y, pw, h)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.fillRect(x, y, pw, 4)
    ctx.fillStyle = 'rgba(0,0,0,0.25)'
    ctx.fillRect(x, y + h - 4, pw, 4)
  }
  // Terbuang tumbuh dari kanan (100) ke kiri; bertemu bagian kepingan = pecah.
  const ww = (w * Math.min(wasted, 100 - planned)) / 100
  const wx = x + w - ww
  if (ww > 0) {
    ctx.fillStyle = colors.wasted
    ctx.fillRect(wx, y, ww, h)
    ctx.fillStyle = 'rgba(20, 8, 20, 0.5)'
    for (let sx = wx + 2; sx < wx + ww; sx += 6) ctx.fillRect(sx, y, 2, h)
    const tx = x + (w * Math.min(dmg, 100)) / 100
    ctx.fillStyle = UI.parchment
    ctx.fillRect(tx - 1, y - 5, 2, h + 10)
    diamond(ctx, tx, y - 7, 4)
  }
  // Label keadaan di dalam bar (gaya mockup): PRISTINE / CHIPPED / CRACKED / CRITICAL / SHATTERED.
  ui.text(ctx, getArtifactState(dmg), x + w / 2, y + h / 2 + 1, { size: 13, weight: 'bold', color: '#fff7e0', align: 'center' })
}

/** Kepingan di tas (berlian kaca) + soket level (permata kosong/terisi). */
function drawShards(ctx: CanvasRenderingContext2D, v: DeliveryView, x: number, y: number): void {
  const { texts, colors } = config.delivery
  ui.text(ctx, texts.shards, x, y, { size: 12, weight: 'bold', color: UI.muted })
  let cx = x + 66
  for (let i = 0; i < Math.max(v.shards, 1); i++) {
    // Ikon kepingan dari icons.png (art/artGemini); cadangan: berlian prosedural.
    ctx.globalAlpha = i < v.shards ? 1 : 0.35
    const drawn = gIcon(ctx, 'shard', cx + 4, y)
    ctx.globalAlpha = 1
    if (!drawn) {
      ctx.fillStyle = UI.ink
      diamond(ctx, cx, y, 9)
      shardIcon(ctx, cx, y, 7, i < v.shards ? colors.shard : '#3a2a5c')
    }
    cx += drawn ? 26 : 18
  }
  cx += 12
  ui.text(ctx, texts.sockets, cx, y, { size: 12, weight: 'bold', color: UI.muted })
  cx += 76
  for (const s of v.sockets) {
    ctx.fillStyle = UI.ink
    diamond(ctx, cx, y, 8)
    ctx.fillStyle = UI.gold
    diamond(ctx, cx, y, 6)
    ctx.fillStyle = s.filled ? colors.shard : '#24183e'
    diamond(ctx, cx, y, 3.5)
    cx += 20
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

/** Prompt di atas soket terdekat: tombol E emas bila ada kepingan, atau cara mendapatkannya. */
function drawSocketPrompt(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const s = v.nearSocket
  if (!s) return
  const { texts, colors } = config.delivery
  const has = v.shards > 0
  const y = s.y - 56
  if (has) {
    frame(ctx, s.x - 12, y - 12, 24, 24, 1, colors.shard)
    goldText(ctx, 'E', s.x, y + 1, 15)
  }
  ui.text(ctx, has ? texts.socketHint : texts.socketEmpty, s.x, y - 24, {
    size: 13, color: has ? colors.shard : UI.parchment, align: 'center',
  })
}

/** Kurir dalam jarak `tiles` tile dari batu altar '=' mana pun (peringatan banting hanya relevan di sana). */
function nearStone(v: DeliveryView, tiles: number): boolean {
  const m = v.level.map
  const cx = (v.courier.x + v.courier.w / 2) / m.size
  const cy = (v.courier.y + v.courier.h / 2) / m.size
  for (let i = 0; i < m.tiles.length; i++) {
    if (m.tiles[i] === '=' && Math.hypot((i % m.cols) + 0.5 - cx, Math.floor(i / m.cols) + 0.5 - cy) <= tiles) return true
  }
  return false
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
