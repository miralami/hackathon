import { events } from '../../core/events'
import { audio } from '../../systems/audio'

/**
 * Pemilik: Audio + layar + rilis (#5). Semua suara Fragile Delivery dipasang lewat event,
 * jadi index.ts tidak memanggil audio langsung. Dipanggil di enter, dilepas di exit.
 * TODO #5: ganti dengan SFX baru ('crack', 'accept', 'reject', 'shatter', 'glitch').
 */
export function bindSounds(): () => void {
  const offs = [
    events.on('artifact:pickup', ({ held }) => audio.sfx('pickup', held ? 1 : 0.8)),
    events.on('artifact:impact', ({ add }) => {
      if (add > 0) audio.sfx('hit', 1.3 - add / 100)
    }),
    events.on('receiver:result', ({ result }) => {
      if (result === 'accepted') audio.sfx('levelup')
      else if (result === 'shattered') audio.sfx('hurt', 0.7)
      else audio.sfx('hurt', 1.2)
    }),
  ]
  return () => offs.forEach((off) => off())
}
