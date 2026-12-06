import { draw } from '../../systems/draw'
import { gSprite } from './artGemini'
import { tuneOf } from './enemies'
import type { Enemy } from './enemies'

/**
 * Pemilik: Art (#4). Kura-kura batu (L4): sprite e_patroller0-3 di enemies.png (38x35, kepala menghadap kanan,
 * hasil bersih raw Gemini, aset AI). Tidak ada frame berguling: saat menyerang sprite diputar seperti batu yang
 * menggelinding; ancang-ancang = gemetar + rune menyala; pulih = bintang pusing. Cadangan: cangkang prosedural.
 */
const SHELL_R = 17

function sprite(g: CanvasRenderingContext2D, frame: number, x: number, y: number, flip: boolean): void {
  if (gSprite(g, 'enemies', 'e_patroller' + frame, x, y, flip)) return
  g.fillStyle = '#5b6b5a'
  g.beginPath()
  g.ellipse(x, y - 13, 17, 13, 0, Math.PI, 0)
  g.fill()
  g.fillRect(x - 17, y - 13, 34, 9)
}

export function drawTurtle(g: CanvasRenderingContext2D, e: Enemy, t: number): void {
  const cx = Math.round(e.x + e.w / 2)
  const foot = Math.round(e.y + e.h)
  const flip = e.dir < 0
  if (e.mode === 'thrust') {
    const ang = ((e.t * tuneOf(e.kind).lunge) / SHELL_R) * e.dir
    g.save()
    g.translate(cx, foot - SHELL_R)
    g.rotate(ang)
    sprite(g, 0, 0, SHELL_R, flip)
    g.restore()
    return
  }
  if (e.mode === 'windup') {
    draw.glow(g, cx - e.dir * 4, foot - 22, 14 + 5 * Math.sin(e.t * 30), '#5ff2ff', 0.75)
    sprite(g, 0, cx + Math.round(Math.sin(e.t * 70)), foot, flip)
    return
  }
  const frame = e.mode === 'walk' ? Math.floor(t / 0.18) % 4 : 0
  g.save()
  if (e.mode === 'dead') g.globalAlpha *= 0.5
  sprite(g, frame, cx, foot, flip)
  g.restore()
  if (e.mode === 'recover') {
    g.fillStyle = '#ffe27a'
    for (let k = 0; k < 3; k++) {
      const a = e.t * 6 + (k * Math.PI * 2) / 3
      g.fillRect(Math.round(cx + Math.cos(a) * 10) - 1, Math.round(foot - 34 + Math.sin(a) * 3) - 1, 3, 3)
    }
  }
}
