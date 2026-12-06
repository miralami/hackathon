import { config } from '../../config'
import { draw } from '../../systems/draw'
import * as fx from '../../systems/fantasy'
import { bannerText, divider, goldText, UI, veil } from '../../systems/fantasy'
import { screenBorder } from '../../systems/fantasyDeco'
import { ui } from '../../systems/ui'
import { drawMossCanopy, drawPlaqueArt, drawUiSprite } from '../../systems/uiOvergrown'
import { drawBackgroundArt, drawRelicFrame, relicFrameFor } from './art'
import type { DeliveryView } from './types'

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
const TONE: Record<string, string> = { gold: UI.goldHi, gem: '#c9b4ff', dust: '#c48672' }

/**
 * Overlay per phase ("Chaos But Proper"):
 * - intro: pita judul sinematik tanpa kotak berat;
 * - clear: Altar Pedestal + Relik kanonis + segel rank dicap + bukti visual soket/retakan;
 * - fail: layar retak dikerubungi sudut akar duri merah + pecahan relik kanonis;
 * - ending: tapestry kuil layar penuh (MENDED / SCARRED / DUST) berbingkai akar rimbun.
 */
export function drawScreen(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  switch (v.phase) {
    case 'intro': return drawIntro(ctx, v)
    case 'clear': return drawClear(ctx, v)
    case 'fail': return drawFail(ctx, v)
    case 'ending': return drawEnding(ctx, v)
    default: return
  }
}

function drawIntro(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { w, h } = config.view
  const t = config.delivery.texts
  const a = Math.min(1, v.phaseT * 4)
  veil(ctx, w, h, 0.52 * a)
  ctx.save()
  ctx.globalAlpha = a
  const cy = h / 2
  const bh = v.run.scarStart > 0 ? 186 : 162
  const g = ctx.createLinearGradient(0, cy - bh / 2, w, cy - bh / 2)
  g.addColorStop(0, 'rgba(14, 9, 6, 0)')
  g.addColorStop(0.18, 'rgba(16, 10, 7, 0.88)')
  g.addColorStop(0.82, 'rgba(16, 10, 7, 0.88)')
  g.addColorStop(1, 'rgba(14, 9, 6, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, cy - bh / 2, w, bh)

  const num = NUMERALS[v.levelIndex] ?? String(v.levelIndex + 1)
  ui.text(ctx, `ALTAR ${num}`, w / 2, cy - 54, { size: 13, weight: 'bold', color: UI.gold, align: 'center' })
  goldText(ctx, v.levelName.toUpperCase(), w / 2, cy - 18, 44)
  divider(ctx, w / 2, cy + 16, 320)
  ui.text(ctx, v.levelHint, w / 2, cy + 44, { size: 14, color: UI.parchment, align: 'center' })
  if (v.run.scarStart > 0) {
    ui.text(ctx, `${t.scarIntro} ${v.run.scarStart}.`, w / 2, cy + 68, { size: 13, weight: 'bold', color: '#c9b4ff', align: 'center' })
  }
  ui.text(ctx, t.skip, w / 2, h - 38, { size: 12, color: UI.muted, align: 'center' })
  ctx.restore()
}

function drawClear(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { w, h } = config.view
  const t = config.delivery.texts
  const a = Math.min(1, v.phaseT * 3)
  const a2 = Math.min(1, Math.max(0, v.phaseT * 3 - 0.8))
  const cx = w / 2

  const shade = ctx.createRadialGradient(cx, h * 0.44, 50, cx, h * 0.5, w * 0.62)
  shade.addColorStop(0, `rgba(20, 26, 18, ${0.58 * a})`)
  shade.addColorStop(1, `rgba(10, 7, 5, ${0.92 * a})`)
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, w, h)

  ctx.save()
  ctx.globalAlpha = a
  drawMossCanopy(ctx, 0, -4, 300, 1.4, 0.82)
  drawMossCanopy(ctx, w - 300, -4, 300, 1.4, 0.82, true)

  const shardLevel = v.sockets.length > 0
  const rank = t.ranks.find((r) => v.wasted <= r.maxWasted) ?? t.ranks[t.ranks.length - 1]!
  const sealKey = !shardLevel || v.wasted === 0 ? 'seal_gold' : v.wasted <= 10 ? 'seal_rune' : 'seal_stone'
  const glowCol = !shardLevel || v.wasted === 0 ? UI.gold : v.wasted <= 10 ? '#c9b4ff' : UI.good

  const bob = Math.sin(v.time * 2.2) * 3
  draw.glow(ctx, cx, 128, 86, glowCol, 0.4 + 0.08 * Math.sin(v.time * 3))
  drawUiSprite(ctx, 'shrine_pedestal', cx, 166, 1.35)
  drawRelicFrame(ctx, cx, 114 + bob, relicFrameFor(v.relic.damage, v.time), 2.35, v.time)

  goldText(ctx, t.clear, cx, 232, 46, true)
  divider(ctx, cx, 268, 330)

  if (shardLevel) {
    ctx.globalAlpha = a * a2
    const rw = Math.max(270, Math.ceil(ui.measure(ctx, rank.name, 19, 'bold')) + 84)
    drawPlaqueArt(ctx, cx - rw / 2, 290, rw, 44, 0.96)
    drawUiSprite(ctx, sealKey, cx - rw / 2 - 4, 312, 0.95)
    const rCol = v.wasted === 0 ? UI.goldHi : v.wasted <= 10 ? '#d8c8ff' : UI.parchment
    bannerText(ctx, rank.name, cx + 10, 313, 19, rCol, a * a2)
    ui.text(ctx, rank.line, cx, 354, { size: 14, color: UI.parchment, align: 'center', alpha: a * a2 })

    const n = v.sockets.length
    const totalW = n * 28 + 18 + 132
    let sx = cx - totalW / 2 + 14
    for (const s of v.sockets) {
      drawUiSprite(ctx, s.filled ? 'socket_filled' : 'socket_empty', sx, 392, 0.9)
      sx += 28
    }
    const bx = sx + 10
    const bw = 132
    ctx.fillStyle = UI.ink
    ctx.fillRect(bx - 2, 386, bw + 4, 12)
    ctx.fillStyle = '#1b1418'
    ctx.fillRect(bx, 388, bw, 8)
    const pw = (bw * Math.max(0, v.relic.damage - v.wasted)) / 100
    ctx.fillStyle = '#c8b8ff'
    ctx.fillRect(bx, 388, pw, 8)
    if (v.wasted > 0) {
      const ww = (bw * Math.min(v.wasted, 100)) / 100
      ctx.fillStyle = UI.danger
      ctx.fillRect(bx + bw - ww, 388, ww, 8)
    }
  }

  ctx.globalAlpha = a
  const nextLabel = v.levelIndex + 1 < v.levelCount ? 'NEXT ALTAR' : 'CONTINUE'
  fx.button(ctx, cx - 115, 428, 230, 42, nextLabel, true, 17, v.time)
  ui.text(ctx, `${t.next}  ·  ${t.replay}`, cx, 492, {
    size: 12, color: UI.muted, align: 'center',
  })
  ctx.restore()
}

function drawFail(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { w, h } = config.view
  const t = config.delivery.texts
  const a = Math.min(1, v.phaseT * 3)
  const cx = w / 2

  const shade = ctx.createRadialGradient(cx, h * 0.42, 40, cx, h * 0.5, w * 0.65)
  shade.addColorStop(0, `rgba(62, 14, 20, ${0.58 * a})`)
  shade.addColorStop(1, `rgba(10, 4, 6, ${0.95 * a})`)
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, w, h)

  ctx.save()
  ctx.globalAlpha = a
  drawUiSprite(ctx, 'thorn_corner', w - 68, h - 74, 1.95, false, false)
  drawUiSprite(ctx, 'thorn_corner', 68, h - 74, 1.95, true, false)
  drawUiSprite(ctx, 'thorn_corner', w - 68, 74, 1.95, false, true)
  drawUiSprite(ctx, 'thorn_corner', 68, 74, 1.95, true, true)

  draw.glow(ctx, cx, 152, 92, UI.danger, 0.44 + 0.1 * Math.sin(v.time * 4))
  drawUiSprite(ctx, 'shrine_pedestal', cx, 206, 1.65)
  drawRelicFrame(ctx, cx, 126 + Math.sin(v.time * 1.5) * 2, 5, 2.8, v.time)

  bannerText(ctx, t.fail, cx, 292, 54, UI.danger, a)
  ctx.fillStyle = 'rgba(232, 82, 88, 0.7)'
  ctx.fillRect(cx - 150, 326, 300, 2)
  if (v.failReason) ui.text(ctx, v.failReason, cx, 354, { size: 15, color: '#f0d8d8', align: 'center' })

  fx.button(ctx, cx - 108, 396, 216, 42, 'TRY AGAIN', true, 18, v.time)
  ui.text(ctx, t.retry, cx, 460, { size: 12, color: UI.muted, align: 'center' })
  ctx.restore()
}

function drawEnding(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { w, h } = config.view
  const t = config.delivery.texts
  const cx = w / 2
  const id = v.run.ending
  const end = id ? t.endings[id] : { name: t.ending, line: t.endingLine, tone: 'gold', relic: -1 }
  const color = TONE[end.tone] ?? UI.goldHi
  const step = (delay: number): number => Math.min(1, Math.max(0, (v.phaseT - delay) * 2.4))

  ctx.save()
  ctx.globalAlpha = step(0)
  if (!drawBackgroundArt(ctx)) {
    ctx.fillStyle = '#0e0b0a'
    ctx.fillRect(0, 0, w, h)
  }
  const sky = ctx.createRadialGradient(cx, h * 0.34, 40, cx, h * 0.45, w * 0.65)
  if (end.tone === 'gold') {
    sky.addColorStop(0, 'rgba(130, 92, 30, 0.42)')
    sky.addColorStop(1, 'rgba(10, 7, 5, 0.9)')
  } else if (end.tone === 'gem') {
    sky.addColorStop(0, 'rgba(54, 46, 98, 0.48)')
    sky.addColorStop(1, 'rgba(9, 7, 14, 0.94)')
  } else {
    sky.addColorStop(0, 'rgba(64, 34, 34, 0.45)')
    sky.addColorStop(1, 'rgba(9, 7, 8, 0.96)')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  screenBorder(ctx, w, h, v.time)

  const bob = end.relic === 5 ? 0 : Math.sin(v.time * 1.8) * 3.5
  draw.glow(ctx, cx, 166, 110, color, 0.42 + 0.08 * Math.sin(v.time * 2.4))
  drawUiSprite(ctx, 'shrine_pedestal', cx, 232, 1.9)
  drawRelicFrame(ctx, cx, 148 + bob, end.relic, end.relic < 0 ? 3 : 3, v.time)
  ctx.restore()

  const aTitle = step(0.35)
  if (end.tone === 'gold') goldText(ctx, end.name, cx, 320, 52, true, aTitle)
  else bannerText(ctx, end.name, cx, 320, 52, color, aTitle)
  divider(ctx, cx, 356, 330, aTitle)
  ui.text(ctx, end.line, cx, 386, { size: 16, color: UI.parchment, align: 'center', alpha: step(0.75) })

  const r = v.run
  const note = id
    ? `◆ ${r.slams} ${t.statSlams}   ·   ✦ ${r.waste} ${t.statWasted}   ·   ❖ ${r.scars} ${t.statScars}`
    : t.practice
  ui.text(ctx, note, cx, 418, { size: 12, color: id ? color : UI.muted, align: 'center', alpha: step(1.1) * 0.85 })

  const aBtn = step(1.5)
  if (aBtn > 0.05) {
    ctx.save()
    ctx.globalAlpha = aBtn
    fx.button(ctx, cx - 105, 442, 210, 38, 'MAIN MENU', true, 16, v.time)
    ui.text(ctx, t.toMenu, cx, 500, { size: 12, color: UI.muted, align: 'center' })
    ctx.restore()
  }
}
