import { events } from '../../core/events'

/**
 * Pemilik: Low-spec + HUD (#3). Efek layar dari event (partikel, shake, glitch).
 * Dipanggil di enter, dilepas di exit. Gambar partikel sudah dilakukan index.ts
 * lewat particles.render (main.ts yang meng-update).
 * TODO #3: serpihan + shake per 'artifact:impact', glitch per 'artifact:state'.
 */
export function bindEffects(): () => void {
  const offs: Array<() => void> = [
    events.on('artifact:impact', () => {}),
  ]
  return () => offs.forEach((off) => off())
}
