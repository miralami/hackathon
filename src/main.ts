import { config } from './config'
import { input } from './core/input'
import { loop } from './core/loop'
import { scenes } from './core/scene'
import { audio } from './systems/audio'
import { juice } from './systems/juice'
import { modifiers } from './systems/modifiers'
import { particles } from './systems/particles'
import { postfx } from './systems/postfx'
import { tweens } from './systems/tween'
import { ui } from './systems/ui'
import { warpGrid } from './systems/warpgrid'
import { MenuScene } from './scenes/menu'

const canvas = document.querySelector<HTMLCanvasElement>('#game')
if (!canvas) throw new Error('Canvas #game tidak ditemukan di index.html')

const ctx = canvas.getContext('2d', { alpha: false })
if (!ctx) throw new Error('Canvas 2D tidak didukung browser ini')

const view = config.view
let dpr = 1
let scale = 1
let offX = 0
let offY = 0

/** Hitung letterbox: canvas penuh jendela, gambar tetap 16:9 di tengah. */
function resize(): void {
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.max(1, window.innerWidth)
  const h = Math.max(1, window.innerHeight)
  canvas!.width = Math.round(w * dpr)
  canvas!.height = Math.round(h * dpr)
  canvas!.style.width = `${w}px`
  canvas!.style.height = `${h}px`
  scale = Math.min(w / view.w, h / view.h)
  offX = (w - view.w * scale) / 2
  offY = (h - view.h * scale) / 2
  postfx.setViewport(offX, offY, scale, dpr)
}

/** Koordinat layar (clientX/Y) -> koordinat logis game. */
function toLogical(clientX: number, clientY: number): { x: number; y: number } {
  return { x: (clientX - offX) / scale, y: (clientY - offY) / scale }
}

function worldTransform(c: CanvasRenderingContext2D): void {
  c.setTransform(scale * dpr, 0, 0, scale * dpr, offX * dpr, offY * dpr)
}

input.attach(canvas, toLogical)
window.addEventListener('resize', resize)
window.addEventListener('orientationchange', resize)

// AudioContext hanya boleh dibuat setelah interaksi pertama.
const unlock = (): void => {
  audio.unlock()
  audio.startMusic()
  window.removeEventListener('pointerdown', unlock)
  window.removeEventListener('keydown', unlock)
}
window.addEventListener('pointerdown', unlock)
window.addEventListener('keydown', unlock)

resize()
warpGrid.init(view.w, view.h, 40)
scenes.push(new MenuScene())

loop.attach(ctx, {
  update(dt) {
    if (input.wasPressed('KeyM')) audio.toggleMute()
    scenes.update(dt)
    tweens.update(dt)
    particles.update(dt)
    juice.update(dt)
    warpGrid.update(dt)
    postfx.update(dt)
    // Tekanan tombol dibaca tepat satu step update. Bila dibersihkan per frame gambar, layar
    // >60 Hz (frame tanpa update) membuang tekanan sebelum sempat dibaca.
    input.endFrame()
  },

  render(c, alpha) {
    // Bar letterbox.
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.fillStyle = '#000'
    c.fillRect(0, 0, canvas!.width, canvas!.height)

    worldTransform(c)
    c.fillStyle = config.palette.bg
    c.fillRect(0, 0, view.w, view.h)

    c.save()
    juice.applyShake(c)
    scenes.render(c, alpha)
    c.restore()

    postfx.apply(c, canvas!)
    juice.renderOverlay(c)

    const fade = scenes.fadeAlpha
    if (fade > 0) {
      c.fillStyle = `rgba(0,0,0,${fade})`
      c.fillRect(0, 0, view.w, view.h)
    }

    if (import.meta.env.DEV) {
      ui.text(c, `${loop.fps} fps · ${loop.cost.toFixed(1)} ms`, view.w - 10, 6, {
        size: 11,
        color: config.palette.accent,
        alpha: 0.6,
        align: 'right',
        baseline: 'top',
      })
    }
  },
})

loop.start()

// Hook debug khusus dev (tidak ikut ke build produksi).
if (import.meta.env.DEV) {
  ;(window as Window & { __dev?: unknown }).__dev = {
    loop,
    scenes,
    particles,
    juice,
    tweens,
    input,
    audio,
    config,
    modifiers,
    postfx,
    warpGrid,
  }
}
