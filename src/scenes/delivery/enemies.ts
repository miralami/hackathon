import { config } from '../../config'
import type { PlatformBody } from '../../systems/platformer'
import type { TileMap } from '../../systems/tilemap'
import { hurt } from './artifact'
import type { Relic } from './artifact'
import { blocked, lowCeiling } from './enemyTiles'
import { makeFireball, stepFireball } from './fireball'
import { pushCue, spawnSpirits, stepSpirit } from './spirits'
import type { Fireball } from './fireball'

/**
 * Pemilik: Lead (#1). PIVOT 2: musuh (RENCANA bagian PIVOT 2, sistem musuh).
 * Patroller = skeleton (L2) dan demon (L3); angka di config.delivery.enemies.skeleton|demon, gambar di enemyArt.ts.
 * Bolak-balik, berbalik di dinding/tepi (jembatan tertutup dan segel lantai '|' = tepi), ancang-ancang lalu
 * menyerang bila kurir di depan: skeleton menusuk sambil maju, demon menyembur api lebih jauh tanpa maju.
 * Demon juga menembakkan bola api (fireball.ts) bila kurir sejajar di depan tetapi di luar jangkauan semburan.
 * Kura-kura batu (L4): ancang-ancang lalu berguling kencang sampai terhalang; cangkangnya kebal lemparan (armored).
 * Sentuhan atau tusukan: +touchAdd terbuang lewat hurt(), kurir terlempar, skeleton tidak bisa mengenai lagi
 * selama `invuln` dtk. Tidak bisa diinjak; rubuh oleh kepingan yang dilempar (F, throw.ts) atau dash (prompt 12).
 * Belum: Drifter, Sentinel, Echo (prompt 13).
 */
export type EnemyKind = 'patroller' | 'demon' | 'turtle' | 'ghost' | 'eye' | 'drifter' | 'sentinel'

/**
 * walk -> (kurir di depan) windup -> thrust -> recover -> walk; cast = demon membuka mulut lalu menembak bola api;
 * turn = jeda sebelum berbalik; dead = rubuh.
 */
export type EnemyMode = 'walk' | 'turn' | 'windup' | 'thrust' | 'cast' | 'recover' | 'dead'

export interface Enemy {
  kind: EnemyKind
  x: number
  y: number
  w: number
  h: number
  vx: number
  vy: number
  alive: boolean
  /** Arah hadap: 1 kanan, -1 kiri. */
  dir: number
  mode: EnemyMode
  /** Detik sejak mode dimulai. */
  t: number
  /** Jeda sebelum boleh menyerang lagi. */
  cool: number
  /** Sisa waktu kurir kebal terhadap musuh ini setelah kena. */
  hitCool: number
  /** Bola api demon yang sedang terbang/meledak (maks satu), dan jeda sebelum boleh menembak lagi. */
  shot: Fireball | null
  shotCool: number
  /** Mata (spirits.ts): ujung laser di sumbu x (sampai tile padat pertama). */
  beamX: number
}

/** Sentuhan atau bunuh satu frame; index.ts memancarkannya sebagai 'enemy:hit' / 'enemy:kill'. */
export interface EnemyEvent {
  type: 'hit' | 'kill'
  kind: EnemyKind
  add: number
  x: number
  y: number
}

interface Box { x: number; y: number; w: number; h: number }

export const overlap = (a: Box, b: Box): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

/** Angka musuh yang berpatroli (lihat komentar config.delivery.enemies.skeleton). */
export interface PatrolTuning {
  w: number; h: number; speed: number; turnPause: number; sight: number; turnNear: number; lunge: number
  windup: number; thrust: number; recover: number; cool: number; reach: number; knockX: number; knockY: number
  /** Kebal kepingan yang dilempar (memantul). */
  armored?: boolean
  /** Hanya melukai saat menyerang (thrust); sentuhan saat jalan/pusing aman. */
  idleSafe?: boolean
}

/** Angka per jenis musuh yang berpatroli. */
export function tuneOf(kind: EnemyKind): PatrolTuning {
  const E = config.delivery.enemies
  return kind === 'demon' ? E.demon : kind === 'turtle' ? E.turtle : E.skeleton
}

/** Musuh awal level dari titik spawn (karakter config.delivery.enemies.chars), berdiri di lantai tile-nya. */
export function spawnEnemies(map: TileMap, enabled: boolean): Enemy[] {
  if (!enabled) return []
  const C = config.delivery.enemies.chars
  const walkers = [...spawnKind(map, 'patroller', C.patroller), ...spawnKind(map, 'demon', C.demon), ...spawnKind(map, 'turtle', C.turtle)]
  return [...walkers, ...spawnSpirits(map)]
}

function spawnKind(map: TileMap, kind: EnemyKind, ch: string): Enemy[] {
  const S = tuneOf(kind)
  return (map.spawns[ch] ?? []).map((p) => blankEnemy(kind, p.x - S.w / 2, p.y + map.size / 2 - S.h, S.w, S.h, -1))
}

/** Musuh baru dalam keadaan awal (dipakai juga spirits.ts). */
export function blankEnemy(kind: EnemyKind, x: number, y: number, w: number, h: number, dir: number): Enemy {
  return { kind, x, y, w, h, vx: 0, vy: 0, alive: true, dir, mode: 'walk', t: 0, cool: 0, hitCool: 0, shot: null, shotCool: 0, beamX: x }
}

/** Gerak semua musuh dan sentuhan ke kurir. Mengembalikan kejadian pertama di frame ini. */
export function stepEnemies(list: Enemy[], map: TileMap, b: PlatformBody, relic: Relic, dashing: boolean, dt: number): EnemyEvent | null {
  let ev: EnemyEvent | null = null
  for (const e of list) ev = stepOne(e, map, b, relic, dashing, dt) ?? ev
  return ev
}

/** Musuh rubuh (dash atau kepingan yang dilempar, throw.ts): berhenti menyerang, animasi rubuh. */
export function killEnemy(e: Enemy): void {
  e.alive = false
  setMode(e, 'dead')
}

export function setMode(e: Enemy, mode: EnemyMode): void {
  e.mode = mode
  e.t = 0
}

function stepOne(e: Enemy, map: TileMap, b: PlatformBody, relic: Relic, dashing: boolean, dt: number): EnemyEvent | null {
  const S = tuneOf(e.kind)
  e.t += dt
  e.cool = Math.max(0, e.cool - dt)
  e.hitCool = Math.max(0, e.hitCool - dt)
  e.shotCool = Math.max(0, e.shotCool - dt)
  const shotHit = stepShot(e, map, b, relic, dt)
  if (e.kind === 'ghost' || e.kind === 'eye') return stepSpirit(e, map, b, relic, dashing, dt)
  if (!e.alive) return shotHit
  const F = config.delivery.enemies.fireball
  const dx = b.x + b.w / 2 - (e.x + e.w / 2)
  const level = Math.abs(b.y + b.h - (e.y + e.h)) < 40
  const ahead = level && Math.sign(dx) === e.dir
  const canCast = e.kind === 'demon' && !e.shot && e.shotCool === 0 && ahead && Math.abs(dx) < F.range && !lowCeiling(map, b)
  if (e.mode === 'walk') {
    // Demon juga tidak menyembur ke kurir di lorong rendah (sama dengan bola api): lorong itu tempat aman.
    if (ahead && e.cool === 0 && Math.abs(dx) < S.sight && !(e.kind === 'demon' && lowCeiling(map, b))) {
      setMode(e, 'windup')
      if (e.kind === 'turtle' || e.kind === 'patroller') pushCue(e, 'charge')
    }
    else if (canCast && Math.abs(dx) >= S.sight) setMode(e, 'cast')
    else if (level && !ahead && Math.abs(dx) < S.turnNear) setMode(e, 'turn')
    else if (blocked(e, map)) setMode(e, 'turn')
    else e.x += e.dir * S.speed * dt
  } else if (e.mode === 'turn' && e.t >= S.turnPause) {
    e.dir = -e.dir
    setMode(e, 'walk')
  } else if (e.mode === 'cast' && e.t >= F.cast) {
    // Mulut demon kira-kira 14 px di bawah puncak badan, di depan muka.
    e.shot = makeFireball(e.x + e.w / 2 + e.dir * 12, e.y + 14, e.dir)
    e.shotCool = F.cool
    pushCue(e, 'dash')
    setMode(e, 'recover')
  } else if (e.mode === 'windup' && e.t >= S.windup) {
    setMode(e, 'thrust')
    if (e.kind === 'turtle') pushCue(e, 'dash')
    else if (e.kind === 'patroller' || e.kind === 'demon') pushCue(e, 'fire')
  }
  else if (e.mode === 'thrust') {
    // Terhalang saat menyerang maju (tusukan skeleton, gulingan kura-kura) = serangan selesai.
    if (blocked(e, map)) {
      if (e.kind === 'turtle') pushCue(e, 'crash')
      setMode(e, 'recover')
    }
    else e.x += e.dir * S.lunge * dt
    if (e.mode === 'thrust' && e.t >= S.thrust) setMode(e, 'recover')
  }
  else if (e.mode === 'recover' && e.t >= S.recover) {
    e.cool = S.cool
    setMode(e, 'walk')
  }
  return touch(e, b, relic, dashing, dx) ?? shotHit
}

/** Gerakkan bola api musuh ini; mengenai kurir = sama seperti sentuhan (dorong searah terbangnya). */
function stepShot(e: Enemy, map: TileMap, b: PlatformBody, relic: Relic, dt: number): EnemyEvent | null {
  if (!e.shot) return null
  const res = stepFireball(e.shot, map, b, dt)
  const dir = e.shot.dir
  if (res === 'wall' || res === 'hit') pushCue(e, 'boom')
  if (res === 'gone') e.shot = null
  if (res !== 'hit' || e.hitCool > 0) return null
  return strike(e, b, relic, dir)
}

/** Badan skeleton, atau ujung pedang saat menusuk, mengenai kurir. */
function touch(e: Enemy, b: PlatformBody, relic: Relic, dashing: boolean, dx: number): EnemyEvent | null {
  const E = config.delivery.enemies
  const S = tuneOf(e.kind)
  if (e.hitCool > 0 || (S.idleSafe && e.mode !== 'thrust')) return null
  const blade = e.mode === 'thrust' && overlap({ x: e.dir > 0 ? e.x + e.w : e.x - S.reach, y: e.y + 8, w: S.reach, h: 12 }, b)
  if (!blade && !overlap(e, b)) return null
  const x = b.x + b.w / 2
  const y = b.y + b.h / 2
  if (dashing) {
    killEnemy(e)
    return { type: 'kill', kind: e.kind, add: 0, x, y }
  }
  return strike(e, b, relic, Math.sign(dx) || e.dir)
}

/** Kurir kena: +touchAdd terbuang, terlempar ke arah `away`, kebal `invuln` dtk terhadap musuh ini. */
export function strike(e: Enemy, b: PlatformBody, relic: Relic, away: number): EnemyEvent {
  const E = config.delivery.enemies
  const S = tuneOf(e.kind)
  const x = b.x + b.w / 2
  const y = b.y + b.h / 2
  e.hitCool = E.invuln
  const hit = hurt(relic, { kind: 'hazard', speed: 0, add: E.touchAdd, x, y }, true, false)
  b.vx = away * S.knockX
  b.vy = -S.knockY
  b.onGround = false
  return { type: 'hit', kind: e.kind, add: hit.add, x, y }
}
