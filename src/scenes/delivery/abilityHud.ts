import { config } from '../../config'
import { diamond, frame, UI } from '../../systems/fantasy'
import { ui } from '../../systems/ui'
import type { AbilityId } from './abilities'
import type { DeliveryView } from './types'

/**
 * Pemilik: Lead (#1). HUD Pivot 2, digambar index.ts tepat setelah drawHud (hud.ts tidak diubah):
 * - meter: bagian scar bawaan (kiri, berarsir), penanda target = scar + par, tanda ambang kemampuan;
 * - baris kemampuan (terbuka/terkunci) di bawah panel relik, hanya di level `abilities: true`;
 * - pemberitahuan saat kemampuan terbuka (AbilityState.notice, diatur abilities.ts) dan saat Echo muncul (echo.ts).
 * Hanya teks dan bentuk; tidak ada logika (timer ada di abilities.ts).
 */

/** Posisi dan ukuran bar meter di hud.ts (drawDamageMeter(ctx, ..., 30, 50), lebar 300, tinggi 18). */
const MX = 30
const MY = 50
const MW = 300
const MH = 18
/** Kemampuan yang ditampilkan (wall cling belum ada, P2). */
const SHOWN: readonly AbilityId[] = ['doubleJump', 'dash']

export function drawAbilityHud(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  drawMeterMarks(ctx, v)
  if (v.phase === 'play' && v.echo.noticeT > 0) drawEchoNotice(ctx, v.echo.noticeT)
  if (!v.abilities.enabled) return
  drawAbilityRow(ctx, v)
  if (v.phase === 'play' && v.abilities.notice && v.abilities.noticeT > 0) drawNotice(ctx, v.abilities.notice, v.abilities.noticeT)
}

const px = (dmg: number): number => MX + (MW * Math.min(100, Math.max(0, dmg))) / 100

function drawMeterMarks(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const t = config.delivery.texts
  const scar = v.run.scarStart
  if (scar > 0) {
    // Scar bawaan: bagian kiri bar digelapkan dan diarsir (damage awal, bukan terbuang).
    const sw = px(scar) - MX
    ctx.save()
    ctx.beginPath()
    ctx.rect(MX, MY, sw, MH)
    ctx.clip()
    ctx.fillStyle = 'rgba(30, 14, 40, 0.55)'
    ctx.fillRect(MX, MY, sw, MH)
    ctx.strokeStyle = 'rgba(243, 227, 184, 0.45)'
    ctx.lineWidth = 1
    for (let sx = MX - MH; sx < MX + sw; sx += 6) {
      ctx.beginPath()
      ctx.moveTo(sx, MY + MH)
      ctx.lineTo(sx + MH, MY)
      ctx.stroke()
    }
    ctx.restore()
    ui.text(ctx, `${t.scar} ${scar}`, MX + MW / 2, MY + MH + 13, { size: 11, weight: 'bold', color: UI.muted, align: 'center' })
  }
  // Target: damage setelah semua soket terisi (scar + par). Di atasnya = terbuang.
  if (v.sockets.length > 0) {
    const tx = px(Math.min(config.delivery.states.shattered - 1, scar + v.run.par))
    ctx.fillStyle = UI.goldHi
    ctx.fillRect(Math.round(tx) - 1, MY - 3, 2, MH + 6)
  }
  if (!v.abilities.enabled) return
  const A = config.delivery.abilities
  for (const id of SHOWN) {
    const on = v.abilities.active.has(id)
    ctx.fillStyle = UI.ink
    diamond(ctx, px(A[id].at), MY - 5, 5)
    ctx.fillStyle = on ? UI.gold : UI.goldDark
    diamond(ctx, px(A[id].at), MY - 5, 3.5)
  }
}

/** Di bawah panel relik: DOUBLE JUMP / DASH, terang bila terbuka, redup + ambang bila belum. */
function drawAbilityRow(ctx: CanvasRenderingContext2D, v: DeliveryView): void {
  const t = config.delivery.texts
  const A = config.delivery.abilities
  const top = 12 + (v.sockets.length > 0 ? 110 : 80) + 4
  frame(ctx, 14, top, 352, 28, 0.85)
  SHOWN.forEach((id, i) => {
    const on = v.abilities.active.has(id)
    const label = on ? t.abilityNames[id] : `${t.abilityNames[id]} ${A[id].at}`
    ui.text(ctx, label, 30 + i * 168, top + 15, {
      size: 12, weight: 'bold', color: on ? UI.goldHi : UI.muted, alpha: on ? 1 : 0.6,
    })
  })
}

function drawNotice(ctx: CanvasRenderingContext2D, id: AbilityId, left: number): void {
  const t = config.delivery.texts
  const { w } = config.view
  const msg = `${t.abilityNames[id]} ${t.abilityUnlocked}  ·  ${t.abilityHow[id]}`
  const a = Math.min(1, left / 0.4)
  const mw = ui.measure(ctx, msg, 16, 'bold') + 48
  ctx.save()
  ctx.globalAlpha = a
  frame(ctx, w / 2 - mw / 2, 214, mw, 32, 0.92, UI.gold)
  ctx.restore()
  ui.text(ctx, msg, w / 2, 231, { size: 16, weight: 'bold', color: UI.goldHi, align: 'center', alpha: a })
}

/** Echo muncul (echo.ts): banner merah di bawah banner kemampuan. */
function drawEchoNotice(ctx: CanvasRenderingContext2D, left: number): void {
  const msg = config.delivery.texts.echoNotice
  const { w } = config.view
  const a = Math.min(1, left / 0.4)
  const mw = ui.measure(ctx, msg, 15, 'bold') + 48
  ctx.save()
  ctx.globalAlpha = a
  frame(ctx, w / 2 - mw / 2, 254, mw, 30, 0.92, UI.danger)
  ctx.restore()
  ui.text(ctx, msg, w / 2, 270, { size: 15, weight: 'bold', color: UI.danger, align: 'center', alpha: a })
}
