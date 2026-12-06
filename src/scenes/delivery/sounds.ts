import { events } from '../../core/events'
import { audio } from '../../systems/audio'
import { levelCount } from './level'

/**
 * Pemilik: Audio + layar + rilis (#5). Semua suara Fragile Delivery dipasang lewat event,
 * jadi index.ts tidak memanggil audio langsung. Dipanggil di enter, dilepas di exit.
 */
export function bindSounds(): () => void {
  const offs = [
    // Mendarat tanpa retak = batu halus. Retak: makin besar damage, makin rendah nadanya;
    // terbuang = lebih rendah + 'hurt'. (Retak dari mendarat juga harus berbunyi crack.)
    events.on('artifact:impact', ({ add, kind, wasted }) => {
      if (add <= 0) {
        audio.sfx(kind === 'land' ? 'land' : 'hit', kind === 'land' ? 1 : 0.9)
        return
      }
      // Guncangan sprint: retak kecil bernada tinggi, tanpa 'hurt' (terjadi berulang).
      if (kind === 'jostle') return audio.sfx('crack', 1.5)
      audio.sfx('crack', (wasted ? 0.85 : 1.3) - add / 60)
      if (wasted) audio.sfx('hurt', 0.7)
    }),
    // Banting: nada naik tiap kepingan, terasa seperti mengumpulkan, bukan kehilangan.
    events.on('shard:gain', ({ shards }) => audio.sfx('shard', 1 + 0.12 * Math.max(0, shards - 1))),
    events.on('courier:jump', () => audio.sfx('jump')),
    events.on('courier:step', () => audio.sfx('step', 0.92 + Math.random() * 0.16)),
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
    // Skeleton: tusukan = retak terbuang (crack rendah + hurt); rubuh = tulang pecah.
    events.on('enemy:hit', () => {
      audio.sfx('crack', 0.8)
      audio.sfx('hurt', 0.7)
    }),
    events.on('enemy:kill', () => audio.sfx('enemyKill')),
    // Aba-aba musuh: mata (laser), hantu (arwah), kura-kura batu, skeleton, demon + bola api.
    events.on('enemy:cue', ({ kind, cue }) => {
      if (kind === 'eye') audio.sfx(cue === 'fire' ? 'laserFire' : 'laserCharge')
      else if (kind === 'ghost') audio.sfx(cue === 'dash' ? 'ghostDash' : 'ghostCharge')
      else if (kind === 'turtle') {
        audio.sfx(cue === 'bounce' ? 'turtleBounce' : cue === 'crash' ? 'turtleCrash' : cue === 'dash' ? 'turtleRoll' : 'turtleWindup')
      } else if (kind === 'patroller') {
        audio.sfx(cue === 'fire' ? 'skeletonThrust' : 'skeletonWindup')
      } else if (kind === 'demon') {
        audio.sfx(cue === 'boom' ? 'fireballBoom' : cue === 'dash' ? 'fireballCast' : 'demonBreath')
      }
    }),
    // Lempar & mendarat kepingan (F), pungut lagi.
    events.on('shard:throw', () => audio.sfx('shardThrow')),
    events.on('shard:land', () => audio.sfx('shardLand')),
    events.on('shard:pickup', () => audio.sfx('shard', 1.2)),
    // Kemampuan Pivot 2 (aktif di level abilities: true).
    events.on('ability:unlock', () => audio.sfx('abilityUnlock')),
    events.on('ability:use', ({ id }) => audio.sfx(id === 'dash' ? 'abilityDash' : 'abilityDoubleJump')),
  ]
  return () => offs.forEach((off) => off())
}
