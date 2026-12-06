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
    // Retak tidak sengaja (level bersoket) = terbuang: serpihan merah kusam, shake, "WASTED +N".
    // Di tutorial retak adalah progres: serpihan kaca + "CRACK +N". Benturan ringan: debu kecil.
    events.on('artifact:impact', ({ add, x, y, wasted, kind }) => {
      if (add <= 0) {
        particles.burst({ x, y, count: 3, color: p.dim, speed: 60, angle: -Math.PI / 2, spread: 2, life: 0.25, size: 2 })
        return
      }
      const T = config.delivery.texts
      // Guncangan sprint (berulang): serpihan kecil + teks, shake ringan supaya tidak melelahkan.
      if (kind === 'jostle') {
        particles.burst({ x, y: y - 20, count: 4, color: c.wasted, speed: 80, angle: -Math.PI / 2, spread: 2, life: 0.35, size: 2, gravity: 500 })
        juice.shake(1.2)
        juice.text(x, y - 36, `${wasted ? T.wasted : T.crack} +${add}`, c.wasted)
        return
      }
      if (wasted) {
        particles.burst({ x, y, count: 6 + add, color: c.wasted, speed: 120, angle: -Math.PI / 2, spread: 2.4, life: 0.45, size: 3, gravity: 700 })
        particles.burst({ x, y, count: 8, color: p.dim, speed: 50, angle: -Math.PI / 2, spread: 3, life: 0.6, size: 2, drag: 3 })
        juice.shake(3 + add * 0.4)
        juice.text(x, y - 36, `${T.wasted} +${add}`, c.wasted)
        return
      }
      particles.burst({ x, y, count: 8 + add, color: c.glass, speed: 180, angle: -Math.PI / 2, spread: 2.2, life: 0.55, size: 3, gravity: 500, shape: 'spark' })
      juice.shake(3 + add * 0.3)
      juice.punch(0.02)
      juice.text(x, y - 36, `${T.crack} +${add}`, c.glass)
    }),
    // Kepingan lepas = hadiah: hit-stop, zoom kecil, cincin + serpihan berkilau, "+1 SHARD".
    events.on('shard:gain', ({ x, y, shards }) => {
      juice.hitStop(0.08)
      juice.punch(0.05)
      particles.ring(x, y - 8, c.shard, 26)
      particles.burst({ x, y: y - 8, count: 22, color: c.shard, speed: 240, angle: -Math.PI / 2, spread: 2.2, life: 0.7, size: 3, gravity: 600, shape: 'spark' })
      particles.burst({ x, y: y - 8, count: 10, color: p.fg, speed: 90, life: 0.8, size: 2, drag: 2 })
      juice.flash(c.shard, 0.14, 0.3)
      juice.shake(8)
      juice.text(x, y - 44, `${config.delivery.texts.shardGain} (${shards})`, c.shard)
    }),
    events.on('shard:place', ({ x, y }) => {
      particles.ring(x, y, c.socket, 20)
      particles.burst({ x, y, count: 16, color: c.socket, speed: 150, life: 0.55, size: 3 })
      juice.punch(0.03)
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
      // Masuk CRITICAL: aturan berubah (kontrol tertunda), jadi beri tahu dengan jelas.
      if (to === 'CRITICAL') {
        postfx.glitch(14, 0.4)
        juice.text(config.view.w / 2, 230, config.delivery.texts.criticalLag, p.danger)
      }
    }),
    // Serangan musuh: serpihan tulang (skeleton) atau bara api (demon) + retak terbuang, kilat merah, "WASTED +N".
    events.on('enemy:hit', ({ add, x, y, kind }) => {
      particles.burst({ x, y, count: 10, color: debrisColor(kind), speed: 160, angle: -Math.PI / 2, spread: 2.6, life: 0.4, size: 2, gravity: 600 })
      particles.burst({ x, y, count: 6 + add, color: c.wasted, speed: 120, angle: -Math.PI / 2, spread: 2.4, life: 0.45, size: 3, gravity: 700 })
      juice.shake(5)
      juice.flash(p.danger, 0.12, 0.22)
      juice.hitStop(0.06)
      if (add > 0) juice.text(x, y - 36, `${config.delivery.texts.wasted} +${add}`, c.wasted)
    }),
    events.on('enemy:kill', ({ x, y, kind }) => {
      particles.burst({ x, y, count: 16, color: debrisColor(kind), speed: 200, angle: -Math.PI / 2, spread: 3, life: 0.6, size: 3, gravity: 700 })
      juice.shake(4)
    }),
    // Lempar kepingan (F): kilau kecil di tangan. Pungut lagi: serpihan kaca + "+1 SHARD".
    events.on('shard:throw', ({ x, y }) => {
      particles.burst({ x, y, count: 6, color: c.shard, speed: 90, angle: -Math.PI / 2, spread: 3, life: 0.3, size: 2 })
    }),
    events.on('shard:pickup', ({ x, y }) => {
      particles.burst({ x, y, count: 10, color: c.shard, speed: 120, angle: -Math.PI / 2, spread: 2.4, life: 0.45, size: 2, shape: 'spark' })
      juice.text(x, y - 24, config.delivery.texts.shardGain, c.shard)
    }),
  ]
  return () => offs.forEach((off) => off())
}

/** Warna serpihan musuh: bara (demon), batu berlumut (kura-kura), tulang (skeleton). */
function debrisColor(kind: string): string {
  if (kind === 'ghost') return '#b89cff'
  if (kind === 'eye') return '#ff3b5c'
  return kind === 'demon' ? '#ff9a2e' : kind === 'turtle' ? '#7d8b6e' : '#e8e0cc'
}
