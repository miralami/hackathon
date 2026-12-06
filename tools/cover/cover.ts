/**
 * Generator thumbnail itch.io 630x500 (khusus dev, tidak ikut build).
 * Semua gambar berasal dari render game sendiri: level Altar Stone, kurir melompat ke batu altar,
 * soket pertama terisi (jembatan terbuka), lalu judul dengan gaya layar judul (goldText).
 * Pakai saat `npm run dev`, di konsol browser:
 *   const m = await import('/tools/cover/cover.ts'); m.downloadCover()
 */
import { config } from '../../src/config'
import { ui } from '../../src/systems/ui'
import { divider, goldText, UI } from '../../src/systems/fantasy'
import { draw } from '../../src/systems/draw'
import { DeliveryScene } from '../../src/scenes/delivery/index'
import { WorldRenderer } from '../../src/scenes/delivery/render'
import { openSocket } from '../../src/scenes/delivery/seals'
import { drawRelicIcon } from '../../src/scenes/delivery/art'

export const COVER_W = 630
export const COVER_H = 500

function coverScene(): DeliveryScene {
  const s = new DeliveryScene(0)
  s.phase = 'play'
  s.time = 1.3
  s.relic.damage = 25
  s.relic.shards = 1
  s.facing = 1
  const b = s.courier
  b.x = 135 - b.w / 2
  b.y = 318
  b.vx = 40
  b.vy = 820
  b.onGround = false
  const first = s.sockets[0]
  if (first) openSocket(s.level.map, first, s.sockets)
  return s
}

export function renderCover(): HTMLCanvasElement {
  const { w, h } = config.view
  const world = document.createElement('canvas')
  world.width = w
  world.height = h
  const wctx = world.getContext('2d')!
  new WorldRenderer().render(wctx, coverScene())

  const out = document.createElement('canvas')
  out.width = COVER_W
  out.height = COVER_H
  const ctx = out.getContext('2d')!
  // Potong ke isi level (kolom 2-32, baris 4-16) lalu skala 0.7; judul di atas latar langit-langit.
  const k = 0.7
  const sx = 60
  const sy = 120
  const top = 212
  ctx.fillStyle = '#05060a'
  ctx.fillRect(0, 0, COVER_W, COVER_H)
  ctx.drawImage(world, sx, sy, COVER_W / k, (COVER_H - top) / k, 0, top, COVER_W, COVER_H - top)
  ctx.drawImage(world, sx, 0, COVER_W / k, sy, 0, 0, COVER_W, top + 2)
  const fade = ctx.createLinearGradient(0, 0, 0, 260)
  fade.addColorStop(0, 'rgba(5,6,10,0.9)')
  fade.addColorStop(0.7, 'rgba(5,6,10,0.6)')
  fade.addColorStop(1, 'rgba(5,6,10,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, COVER_W, 260)

  const cx = COVER_W / 2
  draw.glow(ctx, cx, 46, 52, UI.gem, 0.45)
  drawRelicIcon(ctx, cx, 46, 1.2, 0.4)
  const [first, ...rest] = config.title.split(' ')
  goldText(ctx, first ?? config.title, cx, 112, 54)
  goldText(ctx, rest.join(' '), cx, 164, 54)
  divider(ctx, cx, 198, 380)
  ui.text(ctx, config.subtitle.toUpperCase(), cx, 220, { size: 15, weight: 'bold', color: UI.parchment, align: 'center' })
  return out
}

export function coverDataURL(): string {
  return renderCover().toDataURL('image/png')
}

export function downloadCover(): void {
  const a = document.createElement('a')
  a.href = coverDataURL()
  a.download = 'cover_630x500.png'
  a.click()
}
