import { config } from '../../config'
import { draw } from '../../systems/draw'
import { diamond, frame, goldText, UI } from '../../systems/fantasy'
import { ui } from '../../systems/ui'
import {
  drawHudBarArt, drawMossCanopy, drawPlaqueArt, drawSquareStone, drawUiSprite, HUD_BAR_GEO, overgrownReady,
} from '../../systems/uiOvergrown'
import { drawRelicFrame, relicFrameFor } from './art'
import { getArtifactState } from './artifact'
import { resultColor, resultText } from './receiver'
import type { DeliveryView } from './types'

/** Geometri HUD bar kiri-atas (dipakai bersama oleh abilityHud.ts agar tanda par/scar/ambang presisi). */
export const HUD_X = 12
export const HUD_Y = 8
export const HUD_BAR = {
  x: HUD_X + HUD_BAR_GEO.bar[0],
  y: HUD_Y + HUD_BAR_GEO.bar[1],
  w: HUD_BAR_GEO.bar[2],
  h: HUD_BAR_GEO.bar[3],
}
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

/**
 * HUD Gameplay "Chaos But Proper": bertekstur batu, akar, dan lumut yang menyatu dengan hutan,
 * tanpa kotak teks programmer (DAMAGE/SHARDS/SOCKETS), tanpa scroll tujuan permanen, dan tanpa bar footer.
 * Disembunyikan saat layar ritual clear/fail/ending aktif agar tidak bentrok dengan overlay.
 */
export function drawHud(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  if (v.phase === 'clear' || v.phase === 'fail' || v.phase === 'ending') return
  const { texts } = config.delivery
  const { w } = config.view
  const def = config.delivery.levels[v.levelIndex]

  // Kanopi lumut tipis di pojok atas agar HUD menyatu dengan rimbunan pohon
  drawMossCanopy(ctx, 0, -6, 330, 0.9, 0.55)
  drawMossCanopy(ctx, w - 210, -6, 210, 0.9, 0.5, true)

  // Kiri atas: Relic Cradle + bilah fraktur berakar (atau fallback meter bila gambar belum termuat)
  if (overgrownReady()) {
    drawOvergrownVesselHud(ctx, v)
  } else {
    frame(ctx, 14, 12, 340, v.sockets.length ? 104 : 76, 0.9)
    drawDamageMeter(ctx, v.relic.damage, v.relic.wasted, 28, 44)
  }

  // Kanan atas: plakat kayu berlumut mungil (I · ALTAR STONE)
  const num = NUMERALS[v.levelIndex] ?? String(v.levelIndex + 1)
  const title = v.levelName.toUpperCase()
  const pw = Math.max(166, Math.min(236, Math.ceil(ui.measure(ctx, `${num}  ·  ${title}`, 13, 'bold')) + 48))
  const px = w - pw - 12
  if (!drawPlaqueArt(ctx, px, 10, pw, 44, 0.96)) frame(ctx, px, 10, pw, 44, 0.9)
  goldText(ctx, `${num}  ·  ${title}`, px + pw / 2, 33, 13, false)

  if (v.phase === 'play') {
    drawSocketPrompt(ctx, v)
    if (def?.slamHint && v.shards === 0 && v.sockets.every((s) => !s.filled)) drawSlamHint(ctx, v)
    if (v.warning) {
      const warn = v.sockets.length ? texts.noRelic : texts.tooCracked
      drawBannerPlaque(ctx, w / 2, 86, warn, UI.danger)
    } else if (v.enough && nearStone(v, 4)) {
      drawBannerPlaque(ctx, w / 2, 86, texts.enoughShards, UI.goldHi)
    }
  }

  // Pesan altar saat scan / hasil singkat di atas arena
  const r = v.receiver
  const msg = r.scanT > 0 ? texts.scanning : v.phase === 'play' && r.result && r.resultT > 0 ? resultText(r.result) : ''
  if (msg) {
    const col = r.scanT > 0 ? config.delivery.colors.glass : resultColor(r.result!)
    drawBannerPlaque(ctx, w / 2, 86, msg, col)
  }
}

function drawBannerPlaque(ctx: CanvasRenderingContext2D, cx: number, y: number, msg: string, color: string): void {
  const mw = Math.ceil(ui.measure(ctx, msg, 14, 'bold')) + 56
  if (!drawPlaqueArt(ctx, cx - mw / 2, y - 20, mw, 40, 0.94)) frame(ctx, cx - mw / 2, y - 18, mw, 36, 0.92, color)
  ui.text(ctx, msg, cx, y + 1, { size: 14, weight: 'bold', color, align: 'center' })
}

function barFillColor(dmg: number): string {
  const { states } = config.delivery
  return dmg < states.cracked ? '#c8b8ff' : dmg < states.critical ? '#f0be50' : UI.danger
}

/** Wadah Relik bundar + bilah fraktur 4-notch berakar + deretan shard & soket menggantung (tanpa teks label). */
function drawOvergrownVesselHud(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const dmg = v.relic.damage
  const wasted = v.relic.wasted
  const isCrit = dmg >= config.delivery.states.critical && dmg < config.delivery.states.shattered
  const [vx, vy, vr] = HUD_BAR_GEO.vessel
  const vcx = HUD_X + vx
  const vcy = HUD_Y + vy

  // 1. Latar gelap di balik rongga Vessel & track bar
  ctx.save()
  ctx.fillStyle = '#140e12'
  ctx.beginPath()
  ctx.arc(vcx, vcy, vr + 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(HUD_BAR.x, HUD_BAR.y, HUD_BAR.w, HUD_BAR.h)

  // 2. Isi retakan disengaja (kiri) + terbuang (kanan menjalar ke kiri)
  const planned = Math.max(0, dmg - wasted)
  const pw = (HUD_BAR.w * Math.min(100, planned)) / 100
  if (pw > 0) {
    ctx.fillStyle = barFillColor(dmg)
    ctx.fillRect(HUD_BAR.x, HUD_BAR.y, pw, HUD_BAR.h)
    ctx.fillStyle = 'rgba(255,255,255,0.32)'
    ctx.fillRect(HUD_BAR.x, HUD_BAR.y, pw, 4)
    ctx.fillStyle = 'rgba(0,0,0,0.28)'
    ctx.fillRect(HUD_BAR.x, HUD_BAR.y + HUD_BAR.h - 4, pw, 4)
  }
  const ww = (HUD_BAR.w * Math.min(wasted, 100 - planned)) / 100
  if (ww > 0) {
    const wx = HUD_BAR.x + HUD_BAR.w - ww
    ctx.fillStyle = config.delivery.colors.wasted
    ctx.fillRect(wx, HUD_BAR.y, ww, HUD_BAR.h)
    ctx.fillStyle = 'rgba(24, 8, 12, 0.55)'
    for (let sx = wx + 2; sx < wx + ww; sx += 6) ctx.fillRect(sx, HUD_BAR.y, 2, HUD_BAR.h)
  }
  ctx.restore()

  // 3. Bingkai batu-akar hud_bar di atas isi (notch batu otomatis membagi 4 segmen!)
  drawHudBarArt(ctx, HUD_X, HUD_Y)

  // 4. Relik kanonis (relic.png ungu-mutiara berurat emas) hidup & retak di tengah Vessel
  const glowCol = isCrit ? UI.danger : '#c9b4ff'
  draw.glow(ctx, vcx, vcy, 28, glowCol, isCrit ? 0.5 + 0.2 * Math.sin(v.time * 8) : 0.34)
  drawRelicFrame(ctx, vcx, vcy, relicFrameFor(dmg, v.time), 1.65, v.time)

  // 5. Angka kecil di bibir bawah Vessel (tanpa kata DAMAGE)
  ctx.save()
  ctx.fillStyle = '#1b120c'
  ctx.fillRect(vcx - 15, vcy + vr - 2, 30, 15)
  ctx.strokeStyle = isCrit ? UI.danger : UI.goldDark
  ctx.lineWidth = 1.5
  ctx.strokeRect(vcx - 15, vcy + vr - 2, 30, 15)
  ctx.restore()
  ui.text(ctx, String(dmg), vcx, vcy + vr + 6, {
    size: 11, weight: 'bold', color: isCrit ? '#ff9999' : UI.goldHi, align: 'center',
  })

  // 6. Baris ikon menggantung di bawah bilah: kepingan + soket (tanpa teks SHARDS/SOCKETS)
  const rowY = HUD_Y + HUD_BAR_GEO.h + 8
  if (v.sockets.length > 0) {
    let cx = HUD_BAR.x + 12
    const shownShards = Math.max(v.shards, 1)
    for (let i = 0; i < shownShards; i++) {
      const has = i < v.shards
      if (has) draw.glow(ctx, cx, rowY, 16, '#c9b4ff', 0.48)
      ctx.save()
      ctx.globalAlpha = has ? 1 : 0.28
      if (!drawUiSprite(ctx, 'icon_shard', cx, rowY, 0.95)) {
        shardIcon(ctx, cx, rowY, 7, config.delivery.colors.shard)
      }
      ctx.restore()
      cx += 22
    }
    // Pemisah kayu tipis
    ctx.fillStyle = 'rgba(138, 90, 30, 0.65)'
    ctx.fillRect(cx + 2, rowY - 8, 2, 16)
    cx += 18
    for (const s of v.sockets) {
      if (!drawUiSprite(ctx, s.filled ? 'socket_filled' : 'socket_empty', cx, rowY, 0.85)) {
        ctx.fillStyle = UI.ink
        diamond(ctx, cx, rowY, 8)
        ctx.fillStyle = s.filled ? config.delivery.colors.shard : '#2b2038'
        diamond(ctx, cx, rowY, 5)
      }
      cx += 26
    }
  }

  // Penanda kritis ringkas (ikon warning prosedural Aseprite + LAG)
  if (isCrit) {
    const ly = HUD_Y + HUD_BAR_GEO.h + 32
    drawUiSprite(ctx, 'icon_warning', HUD_BAR.x + 12, ly, 0.85)
    ui.text(ctx, config.delivery.texts.controlsLag, HUD_BAR.x + 28, ly + 1, {
      size: 11, weight: 'bold', color: UI.danger,
    })
  }
}

/** Meter ringkas dipakai cadangan + ilustrasi halaman Almanac ("The Breaking Point"). */
export function drawDamageMeter(ctx: CanvasRenderingContext2D, dmg: number, wasted: number, x: number, y: number): void {
  const { colors } = config.delivery
  const w = 280
  const h = 16
  ctx.fillStyle = UI.ink
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6)
  ctx.fillStyle = UI.goldDark
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4)
  ctx.fillStyle = '#140e18'
  ctx.fillRect(x, y, w, h)
  const planned = Math.max(0, dmg - wasted)
  const pw = (w * planned) / 100
  if (pw > 0) {
    ctx.fillStyle = barFillColor(dmg)
    ctx.fillRect(x, y, pw, h)
  }
  const ww = (w * Math.min(wasted, 100 - planned)) / 100
  if (ww > 0) {
    const wx = x + w - ww
    ctx.fillStyle = colors.wasted
    ctx.fillRect(wx, y, ww, h)
    ctx.fillStyle = 'rgba(20, 8, 12, 0.5)'
    for (let sx = wx + 2; sx < wx + ww; sx += 6) ctx.fillRect(sx, y, 2, h)
  }
  ui.text(ctx, `${getArtifactState(dmg)} · ${dmg}/100`, x + w / 2, y + h / 2 + 1, {
    size: 11, weight: 'bold', color: '#fff7e0', align: 'center',
  })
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

/** Prompt diegetik di atas soket terdekat: batu kotak berlumut [E] + teks singkat hanya bila kosong. */
function drawSocketPrompt(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const s = v.nearSocket
  if (!s) return
  const { texts, colors } = config.delivery
  const has = v.shards > 0
  const y = s.y - 54
  if (has) {
    if (!drawSquareStone(ctx, s.x - 14, y - 14, 28, 28, 'key', true, v.time)) {
      frame(ctx, s.x - 13, y - 13, 26, 26, 1, colors.shard)
    }
    goldText(ctx, 'E', s.x, y, 15, true)
  } else {
    ui.text(ctx, texts.socketEmpty, s.x, y - 6, { size: 12, color: UI.parchment, align: 'center' })
  }
}

function nearStone(v: DeliveryView, tiles: number): boolean {
  const m = v.level.map
  const cx = (v.courier.x + v.courier.w / 2) / m.size
  const cy = (v.courier.y + v.courier.h / 2) / m.size
  for (let i = 0; i < m.tiles.length; i++) {
    if (m.tiles[i] === '=' && Math.hypot((i % m.cols) + 0.5 - cx, Math.floor(i / m.cols) + 0.5 - cy) <= tiles) return true
  }
  return false
}

function drawSlamHint(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const m = v.level.map
  let sx = 0, n = 0, top = Infinity
  for (let i = 0; i < m.tiles.length; i++) {
    if (m.tiles[i] !== '=') continue
    sx += (i % m.cols) + 0.5
    n++
    top = Math.min(top, Math.floor(i / m.cols))
  }
  if (!n) return
  const x = (sx / n) * m.size
  const y = (top - 2.2) * m.size + Math.sin(v.time * 4) * 4
  const col = config.delivery.colors.plate
  ui.text(ctx, config.delivery.texts.slamHint, x, y - 34, { size: 13, weight: 'bold', color: col, align: 'center', shadow: col })
  ui.text(ctx, config.delivery.texts.slamHint2, x, y - 18, { size: 11, color: UI.parchment, align: 'center' })
  ctx.fillStyle = col
  ctx.beginPath()
  ctx.moveTo(x - 8, y - 5); ctx.lineTo(x + 8, y - 5); ctx.lineTo(x, y + 6)
  ctx.closePath()
  ctx.fill()
}
