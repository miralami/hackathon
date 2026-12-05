import { events } from '../../core/events'
import { audio } from '../../systems/audio'
import { levelCount } from './level'

/**
 * Pemilik: Audio + layar + rilis (#5). Semua suara Fragile Delivery dipasang lewat event,
 * jadi index.ts tidak memanggil audio langsung. Dipanggil di enter, dilepas di exit.
 */
export function bindSounds(): () => void {
  const offs = [
    // Mendarat = batu halus. Retak: makin besar damage, makin rendah nadanya; terbuang = lebih rendah + 'hurt'.
    events.on('artifact:impact', ({ add, kind, wasted }) => {
      if (kind === 'land') {
        audio.sfx('land')
        return
      }
      if (add <= 0) {
        audio.sfx('hit', 0.9)
        return
      }
      audio.sfx('crack', (wasted ? 0.85 : 1.3) - add / 60)
      if (wasted) audio.sfx('hurt', 0.7)
    }),
    // Banting: nada naik tiap kepingan, terasa seperti mengumpulkan, bukan kehilangan.
    events.on('shard:gain', ({ shards }) => audio.sfx('shard', 1 + 0.12 * Math.max(0, shards - 1))),
    events.on('shard:place', () => audio.sfx('socket')),
    events.on('seal:open', () => audio.sfx('seal')),
    events.on('relic:warning', () => audio.sfx('warning')),
    // Relik berubah keadaan = retak/rusak: glitch digital hanya di sini.
    events.on('artifact:state', ({ to }) => {
      if (to !== 'PRISTINE' && to !== 'SHATTERED') audio.sfx('glitch')
    }),
    events.on('receiver:scan', () => audio.sfx('scan')),
    events.on('receiver:result', ({ result }) => {
      if (result === 'accepted') audio.sfx('accept')
      else if (result === 'shattered') audio.sfx('shatter')
      else audio.sfx('reject')
    }),
    // Level terakhir selesai: gong/choir penutup, tidak dobel dengan accept per level.
    events.on('level:clear', ({ index }) => {
      if (index + 1 >= levelCount()) audio.sfx('clear')
    }),
    // Pecah: kaca + sub. Banner gagal menambah gong rendah di bawahnya (dua lapis, level dijaga).
    events.on('level:fail', () => audio.sfx('fail')),
  ]
  return () => offs.forEach((off) => off())
}
