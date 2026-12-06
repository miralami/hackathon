import { config } from '../../config'
import { draw } from '../../systems/draw'
import { diamond, frame, UI } from '../../systems/fantasy'
import { ui } from '../../systems/ui'
import { drawPlaqueArt, drawUiSprite, HUD_BAR_GEO, overgrownReady } from '../../systems/uiOvergrown'
import type { OvergrownKey } from '../../systems/uiOvergrown'
import type { AbilityId } from './abilities'
import { HUD_BAR, HUD_Y } from './hud'
import type { DeliveryView } from './types'

/**
 * HUD Pivot 2 (digambar index.ts setelah drawHud):
 * - tanda scar (arsir gelap kiri), penanda target par (pin emas), tanda ambang 25/50 di bibir bar;
 * - medali kayu berbingkai dengan ikon prosedural ui_overgrown.png (icon_double_jump, icon_dash);
 * - banner plakat saat kemampuan terbuka dan saat Echo muncul (echo.ts).
 */
const SHOWN: readonly AbilityId[] = ['doubleJump', 'dash']
const ICON_KEY: Record<AbilityId, OvergrownKey> = {
  doubleJump: 'icon_double_jump',
  dash: 'icon_dash',
  wallCling: 'icon_double_jump',
}

export function drawAbilityHud(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  if (v.phase === 'clear' || v.phase === 'fail' || v.phase === 'ending') return
  drawMeterMarks(ctx, v)
  if (v.phase === 'play' && v.echo.noticeT > 0) drawEchoNotice(ctx, v.echo.noticeT)
  if (!v.abilities.enabled) return
  drawAbilityMedallions(ctx, v)
  if (v.phase === 'play' && v.abilities.notice && v.abilities.noticeT > 0) {
    drawNotice(ctx, v.abilities.notice, v.abilities.noticeT)
  }
}

const px = (dmg: number): number => HUD_BAR.x + (HUD_BAR.w * Math.min(100, Math.max(0, dmg))) / 100

function drawMeterMarks(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const scar = v.run.scarStart
  if (scar > 0) {
    const sw = px(scar) - HUD_BAR.x
    ctx.save()
    ctx.beginPath()
    ctx.rect(HUD_BAR.x, HUD_BAR.y, sw, HUD_BAR.h)
    ctx.clip()
    ctx.fillStyle = 'rgba(22, 12, 26, 0.65)'
    ctx.fillRect(HUD_BAR.x, HUD_BAR.y, sw, HUD_BAR.h)
    ctx.strokeStyle = 'rgba(243, 227, 184, 0.5)'
    ctx.lineWidth = 1
    for (let sx = HUD_BAR.x - HUD_BAR.h; sx < HUD_BAR.x + sw; sx += 6) {
      ctx.beginPath()
      ctx.moveTo(sx, HUD_BAR.y + HUD_BAR.h)
      ctx.lineTo(sx + HUD_BAR.h, HUD_BAR.y)
      ctx.stroke()
    }
    ctx.restore()
  }
  if (v.sockets.length > 0) {
    const tx = px(Math.min(config.delivery.states.shattered - 1, scar + v.run.par))
    ctx.fillStyle = UI.ink
    diamond(ctx, tx, HUD_BAR.y - 4, 6)
    ctx.fillStyle = UI.goldHi
    diamond(ctx, tx, HUD_BAR.y - 4, 4)
  }
  if (!v.abilities.enabled) return
  const A = config.delivery.abilities
  for (const id of SHOWN) {
    const on = v.abilities.active.has(id)
    const ax = px(A[id].at)
    ctx.fillStyle = UI.ink
    diamond(ctx, ax, HUD_BAR.y + HUD_BAR.h + 4, 5)
    ctx.fillStyle = on ? UI.goldHi : UI.goldDark
    diamond(ctx, ax, HUD_BAR.y + HUD_BAR.h + 4, 3.2)
  }
}

/** Medali kayu bulat (ability_frame) + ikon icons.png tepat di baris charm di bawah bilah fraktur. */
function drawAbilityMedallions(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const A = config.delivery.abilities
  const rowY = HUD_Y + HUD_BAR_GEO.h + 8
  const baseX = v.sockets.length > 0 ? HUD_BAR.x + 150 : HUD_BAR.x + 18
  SHOWN.forEach((id, i) => {
    const cx = baseX + i * 36
    const on = v.abilities.active.has(id)
    if (on) draw.glow(ctx, cx, rowY, 20, UI.gold, 0.35 + 0.08 * Math.sin(v.time * 4 + i))
    ctx.save()
    ctx.globalAlpha = on ? 1 : 0.45
    if (overgrownReady()) {
      drawUiSprite(ctx, 'ability_frame', cx, rowY, 1.08)
    } else {
      frame(ctx, cx - 14, rowY - 14, 28, 28, 0.9, on ? UI.gold : UI.muted)
    }
    if (!drawUiSprite(ctx, ICON_KEY[id], cx, rowY, 0.85)) {
      ui.text(ctx, id === 'doubleJump' ? '2J' : 'DS', cx, rowY + 1, { size: 10, weight: 'bold', color: UI.goldHi, align: 'center' })
    }
    ctx.restore()
    if (!on) {
      ui.text(ctx, String(A[id].at), cx, rowY + 18, { size: 9, weight: 'bold', color: UI.muted, align: 'center' })
    }
  })
}

function drawNotice(ctx: CanvasRenderingContext2D, id: AbilityId, left: number): void {
  const t = config.delivery.texts
  const { w } = config.view
  const msg = `${t.abilityNames[id]} ${t.abilityUnlocked}  ·  ${t.abilityHow[id]}`
  const a = Math.min(1, left / 0.4)
  const mw = Math.ceil(ui.measure(ctx, msg, 14, 'bold')) + 60
  ctx.save()
  ctx.globalAlpha = a
  if (!drawPlaqueArt(ctx, w / 2 - mw / 2, 118, mw, 40, 0.95)) {
    frame(ctx, w / 2 - mw / 2, 120, mw, 36, 0.92, UI.gold)
  }
  ctx.restore()
  ui.text(ctx, msg, w / 2, 139, { size: 14, weight: 'bold', color: UI.goldHi, align: 'center', alpha: a })
}

/** Echo muncul (echo.ts): plakat peringatan merah di bawah banner kemampuan. */
function drawEchoNotice(ctx: CanvasRenderingContext2D, left: number): void {
  const msg = config.delivery.texts.echoNotice
  const { w } = config.view
  const a = Math.min(1, left / 0.4)
  const mw = Math.ceil(ui.measure(ctx, msg, 14, 'bold')) + 60
  ctx.save()
  ctx.globalAlpha = a
  if (!drawPlaqueArt(ctx, w / 2 - mw / 2, 162, mw, 38, 0.95)) {
    frame(ctx, w / 2 - mw / 2, 162, mw, 34, 0.92, UI.danger)
  }
  ctx.restore()
  ui.text(ctx, msg, w / 2, 182, { size: 14, weight: 'bold', color: UI.danger, align: 'center', alpha: a })
}
