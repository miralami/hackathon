import { events } from '../../core/events'
import { audio } from '../../systems/audio'

/**
 * Pemilik: Audio + layar + rilis (#5). Semua suara Fragile Delivery dipasang lewat event,
 * jadi index.ts tidak memanggil audio langsung. Dipanggil di enter, dilepas di exit.
 */
export function bindSounds(): () => void {
  const offs = [
    // Retak: makin besar damage, makin rendah nadanya. Terbuang = lebih rendah + bunyi tumpul 'hurt'.
    events.on('artifact:impact', ({ add, wasted }) => {
      if (add <= 0) return
      audio.sfx('crack', (wasted ? 0.85 : 1.3) - add / 60)
      if (wasted) audio.sfx('hurt', 0.7)
    }),
    // Banting: nada naik tiap kepingan, terasa seperti mengumpulkan, bukan kehilangan.
    events.on('shard:gain', ({ shards }) => audio.sfx('shard', 1 + 0.12 * Math.max(0, shards - 1))),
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
