import { events } from '../../core/events'
import { audio } from '../../systems/audio'

/**
 * Pemilik: Audio + layar + rilis (#5). Semua suara Fragile Delivery dipasang lewat event,
 * jadi index.ts tidak memanggil audio langsung. Dipanggil di enter, dilepas di exit.
 */
export function bindSounds(): () => void {
  const offs = [
    // Retak tidak sengaja: makin besar damage, makin rendah nadanya. Banting punya suara 'shard'.
    events.on('artifact:impact', ({ add }) => {
      if (add > 0) audio.sfx('crack', 1.3 - add / 60)
    }),
    events.on('shard:gain', () => audio.sfx('shard')),
    events.on('shard:place', () => audio.sfx('socket')),
    events.on('seal:open', () => audio.sfx('seal')),
    events.on('relic:warning', () => audio.sfx('warning')),
    events.on('artifact:state', ({ to }) => {
      if (to !== 'PRISTINE' && to !== 'SHATTERED') audio.sfx('glitch')
    }),
    events.on('receiver:result', ({ result }) => {
      if (result === 'accepted') audio.sfx('accept')
      else if (result === 'shattered') audio.sfx('shatter')
      else audio.sfx('reject')
    }),
  ]
  return () => offs.forEach((off) => off())
}
