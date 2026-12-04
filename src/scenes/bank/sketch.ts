import { config } from '../../config'
import { input } from '../../core/input'
import { clamp, dist } from '../../core/math'
import { scenes } from '../../core/scene'
import type { Scene } from '../../core/scene'
import { audio } from '../../systems/audio'
import { juice } from '../../systems/juice'
import { particles } from '../../systems/particles'
import { postfx } from '../../systems/postfx'
import { MenuScene } from '../menu'
import { ARENA, Banker } from './banker'
import { INK, inkFrame } from './ink'
import { drawWorld, drawHud, drawReceipt } from './view'

/**
 * SKETSA Death Bank v2: kamu tidak bisa menyerang. Serempet tagihan si Bankir
 * untuk dapat jiwa; pengali bayaran naik selama hidup. Tekan E untuk
 * JUAL NYAWA (mati sengaja, dibayar penuh). Kena peluru = kematian tidak sah (10%).
 */
const B = config.bank
let debt: number = B.debt

export interface Receipt { lines: string[]; sold: boolean; debt: number }

export class BankSketchScene implements Scene {
  px = 200
  py = 280
  dashT = 0
  dashCd = 0
  dir = { x: 1, y: 0 }
  souls = 0
  grazes = 0
  chain = 0
  chainT = 0
  time = 0
  banker = new Banker()
  receipt: Receipt | null = null
  private prevBloom = postfx.bloom

  get debt(): number {
    return debt
  }

  get mult(): number {
    return 1 + this.time * 0.06 + this.grazes * 0.015
  }

  enter(): void {
    juice.reset()
    particles.clear()
    this.prevBloom = postfx.bloom
    postfx.bloom = false
    if (debt <= 0) debt = B.debt
  }

  exit(): void {
    postfx.bloom = this.prevBloom
  }

  update(dt: number): void {
    if (input.wasPressed('Escape')) return scenes.fadeTo(new MenuScene())
    if (this.receipt) {
      if (input.wasPressed('Enter', 'Space') || input.mousePressed) scenes.fadeTo(new BankSketchScene())
      return
    }
    this.time += dt
    this.move(dt)
    this.banker.update(dt, this.px, this.py)
    this.updateBullets(dt)
    this.chainT -= dt
    if (this.chainT <= 0) this.chain = 0
    if (input.wasPressed('KeyE')) this.settle(true)
  }

  private move(dt: number): void {
    const P = B.player
    const ax = input.axisX()
    const ay = input.axisY()
    const len = Math.hypot(ax, ay)
    if (len > 0) this.dir = { x: ax / len, y: ay / len }
    this.dashCd -= dt
    if (input.wasPressed('ShiftLeft', 'ShiftRight') && this.dashCd <= 0) {
      this.dashT = P.dashTime
      this.dashCd = P.dashCd
      audio.sfx('dash')
    }
    const sp = this.dashT > 0 ? P.dashSpeed : len > 0 ? P.speed : 0
    this.dashT -= dt
    this.px = clamp(this.px + this.dir.x * sp * dt, ARENA.x + 10, ARENA.x + ARENA.w - 10)
    this.py = clamp(this.py + this.dir.y * sp * dt, ARENA.y + 10, ARENA.y + ARENA.h - 10)
  }

  private updateBullets(dt: number): void {
    const { w, h } = config.view
    for (const b of this.banker.bullets) {
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.x < -20 || b.y < -20 || b.x > w + 20 || b.y > h + 20) b.alive = false
      const d = dist(b.x, b.y, this.px, this.py)
      if (d < B.player.hitR + B.bullet.radius) return this.settle(false)
      if (b.grazed || d > B.player.grazeR) continue
      b.grazed = true
      this.grazes++
      this.chain++
      this.chainT = B.graze.chainWindow
      const gain = 5 * Math.min(B.graze.maxMult, 1 + Math.floor(this.chain / B.graze.chainStep))
      this.souls += gain
      audio.sfx('coin', 1 + Math.min(1, this.chain / 30))
      particles.burst({ x: b.x, y: b.y, count: 3, color: INK.gold, speed: 90, life: 0.3, size: 2 })
    }
    this.banker.bullets = this.banker.bullets.filter((b) => b.alive)
  }

  /** sold = jual nyawa sengaja (dibayar penuh); false = kena peluru (10%). */
  private settle(sold: boolean): void {
    const rate = sold ? this.mult : 0.1
    const pay = Math.round(this.souls * rate)
    const before = debt
    debt = Math.max(0, debt - pay)
    const interest = debt > 0 ? Math.round(debt * B.interest) : 0
    debt += interest
    this.receipt = {
      sold,
      debt,
      lines: [
        `Jiwa terkumpul .......... ${this.souls}`,
        sold ? `Pengali kematian ........ x${this.mult.toFixed(2)}` : 'Kematian tidak sah ...... x0.10',
        `Dibayar ke rekening ..... ${pay}`,
        `Utang lama .............. ${before}`,
        `Bunga ${Math.round(B.interest * 100)}% ................ +${interest}`,
      ],
    }
    audio.sfx(sold ? 'levelup' : 'hurt')
    juice.shake(sold ? 6 : 14)
    juice.flash(sold ? INK.gold : INK.stamp, 0.25, 0.4)
    juice.slowMo(0.3, 0.4)
    particles.burst({ x: this.px, y: this.py, count: 40, color: sold ? INK.gold : INK.stamp, speed: 260, life: 0.8, size: 3 })
  }

  render(ctx: CanvasRenderingContext2D): void {
    inkFrame(this.time + (this.receipt ? performance.now() / 1000 : 0))
    drawWorld(ctx, this)
    particles.render(ctx)
    drawHud(ctx, this)
    if (this.receipt) drawReceipt(ctx, this.receipt)
  }
}
