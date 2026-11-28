import { config } from '../../config'
import { clamp } from '../../core/math'
import { integrate, makeBody, sweepDead } from '../../entities/entity'
import { circleCircle } from '../../systems/collision'
import { applySpring, solveLink } from '../../systems/link'
import { modifiers } from '../../systems/modifiers'
import { particles } from '../../systems/particles'
import { recorder } from '../../systems/recorder'
import type { GameCtx } from './context'
import { killEnemy } from './world'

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
      if (!e.alive || !circleCircle(s, e)) continue
      e.alive = false
      killEnemy(g, e)
    }
  }
  sweepDead(g.enemies)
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
