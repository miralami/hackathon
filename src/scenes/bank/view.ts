import { config } from '../../config'
import { ARENA, DESK } from './banker'
import type { Banker } from './banker'
import { INK, hatch, inkCircle, inkLine, inkRect, inkText } from './ink'
import type { BankSketchScene, Receipt } from './sketch'

/** Semua gambar sketsa Death Bank: buku besar, meja Bankir, struk. */

function drawLedger(ctx: CanvasRenderingContext2D): void {
  const { w, h } = config.view
  ctx.fillStyle = INK.paper
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(63,127,143,0.16)'
  ctx.lineWidth = 1
  for (let y = 48; y < h; y += 24) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  inkLine(ctx, 22, 0, 22, h, 900, 'rgba(184,50,42,0.45)', 1.5, 0.6)
  inkRect(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 11, INK.ink, 2.5)
}

function drawBanker(ctx: CanvasRenderingContext2D, b: Banker, time: number): void {
  const d = DESK
  // Badan di balik meja.
  inkRect(ctx, b.x - 38, b.y + 22, 76, 60, 31, INK.ink, 2, INK.ink)
  inkLine(ctx, b.x, b.y + 26, b.x, b.y + 70, 32, INK.paper, 2)
  // Kepala tengkorak, topi tinggi, monokel.
  const bob = Math.sin(time * 2) * 2
  const hy = b.y + bob
  inkCircle(ctx, b.x, hy, 26, 21, INK.ink, 2.5, INK.paper)
  inkRect(ctx, b.x - 20, hy - 62, 40, 34, 22, INK.ink, 2, INK.ink)
  inkLine(ctx, b.x - 32, hy - 28, b.x + 32, hy - 28, 23, INK.ink, 4)
  inkCircle(ctx, b.x - 9, hy - 2, 5, 24, INK.ink, 2, INK.ink)
  inkCircle(ctx, b.x + 10, hy - 2, 8, 25, INK.gold, 2)
  inkLine(ctx, b.x + 17, hy + 2, b.x + 24, hy + 30, 26, INK.gold, 1)
  inkLine(ctx, b.x - 10, hy + 14, b.x + 10, hy + 14, 27, INK.ink, 2)
  for (let i = -8; i <= 8; i += 4) inkLine(ctx, b.x + i, hy + 11, b.x + i, hy + 17, 28 + i, INK.ink, 1)
  // Meja dengan arsiran.
  inkRect(ctx, d.x, d.y + 90, d.w, d.h - 90, 41, INK.ink, 2.5, INK.paperDark)
  hatch(ctx, d.x, d.y + 90, d.w, d.h - 90, 42)
  inkText(ctx, 'BANK KEMATIAN', d.x + d.w / 2, d.y + 125, 15, INK.stamp, 'center', 43)
  // Gelembung bicara.
  const q = b.current.quote
  inkRect(ctx, 735, 345, 200, 92, 51, INK.ink, 2, INK.paper)
  inkLine(ctx, 800, 345, 815, 300, 52, INK.ink, 2)
  inkText(ctx, b.current.name, 835, 365, 15, INK.stamp, 'center', 53)
  wrap(q, 26).forEach((line, i) => inkText(ctx, line, 835, 392 + i * 20, 13, INK.ink, 'center', 54 + i))
}

function wrap(str: string, max: number): string[] {
  const out: string[] = []
  let cur = ''
  for (const word of str.split(' ')) {
    if ((cur + ' ' + word).trim().length > max) {
      out.push(cur.trim())
      cur = word
    } else cur += ' ' + word
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

export function drawWorld(ctx: CanvasRenderingContext2D, s: BankSketchScene): void {
  drawLedger(ctx)
  drawBanker(ctx, s.banker, s.time)
  for (const st of s.banker.stamps) {
    inkCircle(ctx, st.x, st.y, 18 + st.t * 30, st.x, INK.stamp, 2)
    inkText(ctx, 'TAGIH', st.x, st.y, 12, INK.stamp, 'center', st.y)
  }
  for (const b of s.banker.bullets) {
    if (b.kind === 'note') {
      inkRect(ctx, b.x - 7, b.y - 4, 14, 8, b.y, b.grazed ? INK.gold : INK.ink, 1.5, INK.paper)
    } else {
      inkCircle(ctx, b.x, b.y, 5, b.x, b.grazed ? INK.gold : INK.ink, 1.5, b.grazed ? INK.gold : INK.paper)
    }
  }
  if (s.receipt) return
  const grazeA = 0.25 + Math.min(0.6, s.chain / 30)
  inkCircle(ctx, s.px, s.py, config.bank.player.grazeR, 61, `rgba(192,138,30,${grazeA})`, 1)
  inkCircle(ctx, s.px, s.py, 9, 62, INK.soul, 2.5, INK.paper)
  inkCircle(ctx, s.px, s.py, 3, 63, INK.soul, 2, INK.soul)
}

export function drawHud(ctx: CanvasRenderingContext2D, s: BankSketchScene): void {
  inkText(ctx, `Jiwa: ${s.souls}`, 40, 30, 22, INK.ink, 'left', 71)
  if (s.chain > 2) inkText(ctx, `rantai ${s.chain}`, 175, 32, 14, INK.gold, 'left', 72)
  inkText(ctx, `x${s.mult.toFixed(2)}`, 380, 30, 30, INK.stamp, 'center', 73)
  inkText(ctx, 'pengali bila jual nyawa', 380, 52, 11, INK.faded, 'center', 74)
  inkText(ctx, `Utang: ${s.debt}`, 930, 30, 20, INK.stamp, 'right', 75)
  inkText(ctx, 'WASD gerak · SHIFT dash · E jual nyawa (dibayar penuh) · kena peluru = cuma 10%', 370, 522, 13, INK.faded, 'center', 76)
}

export function drawReceipt(ctx: CanvasRenderingContext2D, r: Receipt): void {
  const { w, h } = config.view
  ctx.fillStyle = 'rgba(42,36,32,0.35)'
  ctx.fillRect(0, 0, w, h)
  const x = w / 2 - 190
  inkRect(ctx, x, 70, 380, 400, 81, INK.ink, 2, INK.paper)
  inkText(ctx, 'STRUK KEMATIAN', w / 2, 108, 26, INK.ink, 'center', 82)
  inkLine(ctx, x + 20, 132, x + 360, 132, 83, INK.faded, 1)
  r.lines.forEach((line, i) => inkText(ctx, line, x + 30, 165 + i * 32, 15, INK.ink, 'left', 84 + i))
  inkLine(ctx, x + 20, 330, x + 360, 330, 90, INK.faded, 1)
  inkText(ctx, `Sisa utang: ${r.debt}`, w / 2, 360, 22, INK.stamp, 'center', 91)
  ctx.save()
  ctx.translate(w / 2 + 110, 300)
  ctx.rotate(-0.25)
  const label = r.debt <= 0 ? 'LUNAS' : r.sold ? 'DIBAYAR' : 'DITOLAK'
  inkRect(ctx, -70, -24, 140, 48, 92, INK.stamp, 3)
  inkText(ctx, label, 0, 2, 24, INK.stamp, 'center', 93)
  ctx.restore()
  inkText(ctx, 'Enter / klik: hidup lagi · Esc: menu', w / 2, 440, 13, INK.faded, 'center', 94)
}
