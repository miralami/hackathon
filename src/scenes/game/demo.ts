import { config } from '../../config'
import { clamp } from '../../core/math'
import { integrate, makeBody } from '../../entities/entity'
import { circleCircle } from '../../systems/collision'
import { applySpring, solveLink } from '../../systems/link'
import { input } from '../../core/input'
import { audio } from '../../systems/audio'
import { modifiers, toggleModifier } from '../../systems/modifiers'
import { resources } from '../../systems/resources'
import { particles } from '../../systems/particles'
import { recorder } from '../../systems/recorder'
import { damageEnemy } from './combat'
import type { GameCtx } from './context'

/** Dua satelit yang terikat ke pemain dan satu sama lain (flag `link`). */
export function spawnSatellites(g: GameCtx): void {
  const p = g.player
  g.satellites = [makeBody(p.x - 64, p.y, 7), makeBody(p.x + 64, p.y, 7)]
}

export function updateSatellites(g: GameCtx, dt: number): void {
  if (!modifiers.link) return
  const a = g.satellites[0]
  const b = g.satellites[1]
  if (!a || !b) return

  applySpring(a, g.player, 64, 9, 2.5, dt)
  applySpring(b, g.player, 64, 9, 2.5, dt)
  solveLink(a, b, 132, 0.25)

  for (const s of g.satellites) {
    integrate(s, dt, 1.2)
    s.x = clamp(s.x, s.r, config.view.w - s.r)
    s.y = clamp(s.y, s.r, config.view.h - s.r)
    for (const e of g.enemies) {
      if (!e.alive || e.flash > 0.04 || !circleCircle(s, e)) continue
      damageEnemy(g, e, 1, s.x, s.y)
    }
  }
}

/** Ghost memutar ulang 5 detik terakhir rekaman (flag `ghost`). */
export function updateGhost(g: GameCtx, dt: number): void {
  if (!modifiers.ghost || recorder.length < 12) {
    g.ghost = null
    return
  }
  g.ghostT += dt
  const window = Math.max(0.2, Math.min(recorder.seconds, 5))
  const sample = recorder.sampleAt(g.ghostT % window)
  g.ghost = sample ? { x: sample.x, y: sample.y } : null
  if (g.ghost && Math.random() < 0.3) {
    particles.trail(g.ghost.x, g.ghost.y, config.palette.accent2, 1.5)
  }
}

/**
 * Tombol demo modifier: 1 kontrol terbalik, 2 satu nyawa, 3 dunia berbalik,
 * 4 ghost, 5 satelit terikat. Mengembalikan true bila H (dev) ditekan = toggle hitbox.
 */
export function handleDebugKeys(g: GameCtx): boolean {
  if (input.wasPressed('Digit1')) toggleModifier('invertControls')
  if (input.wasPressed('Digit2')) {
    toggleModifier('oneLife')
    g.stats.maxHp = modifiers.oneLife ? 1 : config.player.maxHp
    g.stats.hp = g.stats.maxHp
    resources.define('lives', g.stats.hp, g.stats.maxHp)
  }
  if (input.wasPressed('Digit3')) toggleModifier('worldFlip')
  if (input.wasPressed('Digit4')) {
    toggleModifier('ghost')
    g.ghostT = 0
  }
  if (input.wasPressed('Digit5')) {
    toggleModifier('link')
    if (modifiers.link) spawnSatellites(g)
  }
  if (input.wasPressed('Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5')) audio.sfx('ui')
  return import.meta.env.DEV && input.wasPressed('KeyH')
}
