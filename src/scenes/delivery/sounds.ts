import { events } from '../../core/events'
import { audio } from '../../systems/audio'
import { levelCount } from './level'

/**
 * Pemilik: Audio + layar + rilis (#5). Semua suara Fragile Delivery dipasang lewat event,
 * jadi index.ts tidak memanggil audio langsung. Dipanggil di enter, dilepas di exit.
 */
export function bindSounds(): () => void {
  const offs = [
    // Retak tidak sengaja: makin besar damage, makin rendah nadanya. Mendarat = batu halus.
    events.on('artifact:impact', ({ add, kind }) => {
      if (kind === 'land') {
        audio.sfx('land')
        return
      }
      if (add > 0) audio.sfx('crack', 1.3 - add / 60)
      else audio.sfx('hit', 0.9)
    }),
    // Banting di batu altar: kepingan lepas (kaca + bel).
    events.on('shard:gain', () => audio.sfx('shard')),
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
