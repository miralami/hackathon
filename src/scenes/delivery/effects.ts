import { config } from '../../config'
import { events } from '../../core/events'
import { juice } from '../../systems/juice'
import { particles } from '../../systems/particles'
import { postfx } from '../../systems/postfx'

/**
 * Pemilik: Low-spec + HUD (#3). Efek layar dari event (partikel, shake, glitch).
 * Dipanggil di enter, dilepas di exit. Gambar partikel sudah dilakukan index.ts
 * lewat particles.render (main.ts yang meng-update).
 */
export function bindEffects(): () => void {
  const c = config.delivery.colors
  const p = config.palette
  const offs: Array<() => void> = [
    // Retak tidak sengaja: serpihan merah + shake sebanding damage. Benturan ringan: debu kecil.
    events.on('artifact:impact', ({ add, x, y }) => {
      if (add <= 0) {
        particles.burst({ x, y, count: 3, color: p.dim, speed: 60, angle: -Math.PI / 2, spread: 2, life: 0.25, size: 2 })
        return
      }
      particles.burst({ x, y, count: 6 + add, color: c.wasted, speed: 160, angle: -Math.PI / 2, spread: 2.4, life: 0.5, size: 3, gravity: 500, shape: 'spark' })
      juice.shake(3 + add * 0.4)
    }),
    // Kepingan lepas: serpihan kaca + kilat biru, teks "+1 SHARD".
    events.on('shard:gain', ({ x, y }) => {
      particles.burst({ x, y: y - 8, count: 18, color: c.shard, speed: 220, angle: -Math.PI / 2, spread: 2.2, life: 0.6, size: 3, gravity: 600, shape: 'spark' })
      juice.flash(c.shard, 0.12, 0.25)
      juice.shake(8)
      juice.text(x, y - 40, config.delivery.texts.shardGain, c.shard)
    }),
    events.on('shard:place', ({ x, y }) => {
      particles.burst({ x, y, count: 14, color: c.socket, speed: 140, life: 0.5, size: 3 })
    }),
    // Segel terbuka: glitch singkat (bukan flicker berulang).
    events.on('seal:open', () => {
      postfx.glitch(10, 0.22)
      juice.shake(5)
    }),
    events.on('relic:warning', () => {
      juice.flash(p.danger, 0.2, 0.25)
      juice.shake(6)
    }),
    events.on('artifact:state', ({ to }) => {
      if (to !== 'PRISTINE') postfx.glitch(6, 0.15)
    }),
  ]
  return () => offs.forEach((off) => off())
}
