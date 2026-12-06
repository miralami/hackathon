import { config } from '../../config'
import { gRelicState } from './artGemini'
import { drawRelicPng } from './relicArt'
import { bannerText, divider, frame, goldText, UI, veil } from '../../systems/fantasy'
import { ui } from '../../systems/ui'
import type { DeliveryView } from './types'

/**
 * Pemilik: Audio + layar + rilis (#5). Overlay per phase, digambar paling atas.
 * Input (Enter/R/Esc) ditangani index.ts; file ini hanya menggambar.
 */
export function drawScreen(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  switch (v.phase) {
    case 'intro':
      return drawIntro(ctx, v)
    case 'clear':
      return drawClear(ctx, v)
    case 'fail':
      return drawBanner(ctx, v, config.delivery.texts.fail, UI.danger, config.delivery.texts.retry, v.failReason)
    case 'ending':
      return drawEnding(ctx, v)
    default:
      return
  }
}

function nextHint(v: DeliveryView): string {
  return v.levelIndex + 1 < v.levelCount ? config.delivery.texts.next : config.delivery.texts.toMenu
}

function dim(ctx: CanvasRenderingContext2D, alpha: number): void {
  veil(ctx, config.view.w, config.view.h, alpha)
}

function drawIntro(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { w, h } = config.view
  const t = config.delivery.texts
  const a = Math.min(1, v.phaseT * 4)
  dim(ctx, 0.5 * a)
  ctx.save()
  ctx.globalAlpha = a
  const scar = v.run.scarStart
  frame(ctx, w / 2 - 330, h / 2 - 92, 660, scar > 0 ? 200 : 176, 0.92)
  ui.text(ctx, `${t.levelLabel} ${v.levelIndex + 1}/${v.levelCount}`, w / 2, h / 2 - 64, { size: 15, color: UI.muted, align: 'center' })
  goldText(ctx, v.levelName.toUpperCase(), w / 2, h / 2 - 26, 44)
  divider(ctx, w / 2, h / 2 + 6, 300)
  ui.text(ctx, v.levelHint, w / 2, h / 2 + 32, { size: 16, color: UI.parchment, align: 'center' })
  // Pivot 2: scar dari level sebelumnya = damage awal relik.
  if (scar > 0) ui.text(ctx, `${t.scarIntro} ${scar}.`, w / 2, h / 2 + 58, { size: 14, weight: 'bold', color: UI.gem, align: 'center' })
  ui.text(ctx, t.skip, w / 2, h / 2 + (scar > 0 ? 86 : 62), { size: 12, color: UI.muted, align: 'center' })
  ctx.restore()
}

/**
 * Clear: judul + rincian kerusakan. Level bersoket diberi peringkat dari damage terbuang,
 * supaya pemain ingin mengulang untuk "merusak dengan rapi" (lose to win yang disengaja).
 */
function drawClear(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { w, h } = config.view
  const t = config.delivery.texts
  const alpha = Math.min(1, v.phaseT * 3)
  const shardLevel = v.sockets.length > 0
  dim(ctx, 0.55 * alpha)
  ctx.save()
  ctx.globalAlpha = alpha
  const ph = shardLevel ? 250 : 180
  frame(ctx, w / 2 - 320, h / 2 - ph / 2, 640, ph, 0.94, UI.good)
  const top = h / 2 - ph / 2
  goldText(ctx, t.clear, w / 2, top + 46, 46)
  divider(ctx, w / 2, top + 82, 340)
  const margin = config.delivery.states.shattered - 1 - v.relic.damage
  const stats = shardLevel
    ? `${t.statShards} ${v.sockets.filter((s) => s.filled).length}   ·   ${t.statWasted} ${v.wasted}   ·   ${t.statMargin} ${margin}`
    : `${t.statCracks} ${v.relic.damage}   ·   ${t.statMargin} ${margin}`
  ui.text(ctx, stats, w / 2, top + 108, { size: 16, color: UI.parchment, align: 'center' })
  let y = top + 140
  if (shardLevel) {
    const rank = t.ranks.find((r) => v.wasted <= r.maxWasted) ?? t.ranks[t.ranks.length - 1]!
    const a2 = Math.min(1, Math.max(0, v.phaseT * 3 - 1.2))
    if (v.wasted === 0) goldText(ctx, rank.name, w / 2, y + 6, 30, true, a2)
    else bannerText(ctx, rank.name, w / 2, y + 6, 28, v.wasted <= 10 ? UI.gem : UI.muted, a2)
    ui.text(ctx, rank.line, w / 2, y + 38, { size: 14, color: UI.parchment, align: 'center', alpha: a2 })
    y += 62
  }
  ui.text(ctx, nextHint(v), w / 2, y + 12, { size: 14, color: UI.muted, align: 'center' })
  ctx.restore()
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  v: DeliveryView,
  title: string,
  color: string,
  hint: string,
  reason = '',
): void {
  const { w, h } = config.view
  const alpha = Math.min(1, v.phaseT * 3)
  dim(ctx, 0.6 * alpha)
  ctx.save()
  ctx.globalAlpha = alpha
  const ph = reason ? 190 : 150
  const top = h / 2 - ph / 2
  frame(ctx, w / 2 - 340, top, 680, ph, 0.94, color)
  // Layar gagal karena hancur: relik pecah di cawannya (relic_states frame 5) di atas panel.
  if (color === UI.danger && v.artifactState === 'SHATTERED') drawRelicPng(ctx, w / 2, top - 30, 5, v.time, 2) || gRelicState(ctx, w / 2, top - 30, 5, v.time)
  if (color === UI.gold) goldText(ctx, title, w / 2, top + 48, 48)
  else bannerText(ctx, title, w / 2, top + 48, 48, color)
  divider(ctx, w / 2, top + 86, 300)
  if (reason) ui.text(ctx, reason, w / 2, top + 116, { size: 16, color: UI.parchment, align: 'center' })
  ui.text(ctx, hint, w / 2, top + (reason ? 156 : 118), { size: 14, color: UI.muted, align: 'center' })
  ctx.restore()
}

const TONE: Record<string, string> = { gold: UI.gold, gem: UI.gem, dust: '#c0846f' }

/**
 * Ending run (prompt 16): MENDED / SCARRED / DUST dari v.run.ending (run.ts, total waste sejak L1).
 * Relik di atas panel menunjukkan nasibnya, lalu teks dan statistik muncul bertahap.
 * v.run.ending null = run latihan (dimulai dari L2/L3): ending lama tanpa statistik.
 * Desain layar dari branch delivery/endings (willsyh), disesuaikan ke Kontrak 3.
 */
function drawEnding(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const { w, h } = config.view
  const t = config.delivery.texts
  const id = v.run.ending
  const end = id ? t.endings[id] : { name: t.ending, line: t.endingLine, tone: 'gold', relic: -1 }
  const color = TONE[end.tone] ?? UI.gold
  const step = (delay: number): number => Math.min(1, Math.max(0, (v.phaseT - delay) * 2.5))
  dim(ctx, 0.7 * step(0))
  ctx.save()
  ctx.globalAlpha = step(0)
  const ph = 250
  const top = h / 2 - ph / 2 + 40
  frame(ctx, w / 2 - 340, top, 680, ph, 0.95, color)
  drawRelicPng(ctx, w / 2, top - 52, end.relic, v.time, 3) || gRelicState(ctx, w / 2, top - 96, end.relic, v.time, 2)
  ctx.restore()
  if (end.tone === 'gold') goldText(ctx, end.name, w / 2, top + 50, 50, true, step(0.4))
  else bannerText(ctx, end.name, w / 2, top + 50, 50, color, step(0.4))
  ctx.save()
  ctx.globalAlpha = step(0.4)
  divider(ctx, w / 2, top + 88, 320)
  ctx.restore()
  ui.text(ctx, end.line, w / 2, top + 118, { size: 16, color: UI.parchment, align: 'center', alpha: step(0.8) })
  const r = v.run
  const stats = id
    ? `${t.statSlams} ${r.slams}   ·   ${t.statWasted} ${r.waste}   ·   ${t.statScars} ${r.scars}`
    : t.practice
  ui.text(ctx, stats, w / 2, top + 160, { size: id ? 18 : 15, color: id ? color : UI.muted, align: 'center', weight: id ? 'bold' : undefined, alpha: step(1.2) })
  ui.text(ctx, t.toMenu, w / 2, top + 206, { size: 14, color: UI.muted, align: 'center', alpha: step(1.8) })
}
