import { config } from '../../config'

/**
 * Pemilik: Lead (#1). PIVOT 2: scar antar level, waste, dan ending (RENCANA bagian PIVOT 2, rumus
 * USULAN_PIVOT2.md bagian 3). Scar keluar level disimpan di `carry` (clearLevel), lalu jadi damage awal
 * level berikutnya lewat enterLevel (dibatasi scarMax). Ulang level (R) memakai carry yang sama.
 */
export type EndingId = (typeof config.delivery.run.endings)[number]['id']

export interface RunState {
  /** Run dihitung untuk ending (dimulai dari L1). Mulai dari level lain = latihan: scar 0, tanpa ending. */
  counted: boolean
  /** Damage wajib level ini: soket x shardCost. */
  par: number
  /** Damage awal level ini (scar dari level sebelumnya, sudah dibatasi scarMax). Bukan damage terbuang. */
  scarStart: number
  /** Scar keluar dari level terakhir yang selesai, belum dibatasi; dibawa ke level berikutnya. */
  carry: number
  /** Scar maksimum yang boleh masuk level ini. */
  scarMax: number
  /** Total waste run dari level yang sudah selesai. */
  waste: number
  /** Total banting (kepingan dibuat) di level yang sudah selesai, untuk layar ending. */
  slams: number
  /** Total scar yang benar-benar dibawa masuk level yang selesai (jumlah scarStart), untuk layar ending. */
  scars: number
  /** Ending setelah level terakhir; null = belum, atau run tidak dihitung. */
  ending: EndingId | null
}

export function makeRun(counted: boolean): RunState {
  return { counted, par: 0, scarStart: 0, scarMax: 0, carry: 0, waste: 0, slams: 0, scars: 0, ending: null }
}

export function parOf(sockets: number): number {
  return sockets * config.delivery.shardCost
}

/** 99 - par - margin: sisa ruang salah minimal tetap ada walau scar maksimum. */
export function scarMaxOf(par: number, enemies: boolean): number {
  const R = config.delivery.run
  return Math.max(0, config.delivery.states.shattered - 1 - par - (enemies ? R.enemyMinMargin : R.minMargin))
}

/** Siapkan run untuk level yang baru dimuat (juga saat ulang). Mengembalikan damage awal relik (scarStart). */
export function enterLevel(r: RunState, sockets: number, enemies: boolean): number {
  r.par = parOf(sockets)
  r.scarMax = scarMaxOf(r.par, enemies)
  r.scarStart = r.counted ? Math.min(r.carry, r.scarMax) : 0
  return r.scarStart
}

/** Damage baru di atas par level ini: retak ceroboh + banting berlebih (scar bawaan tidak dihitung lagi). */
export function levelWaste(damageEnd: number, scarStart: number, par: number): number {
  return Math.max(0, damageEnd - scarStart - par)
}

/**
 * Scar yang dibawa keluar level ini, belum dibatasi (enterLevel membatasi dengan scarMax level berikutnya).
 * damageEnd memuat scarStart, jadi level yang bersih memotong scar jadi setengah.
 */
export function scarAfter(damageEnd: number, par: number): number {
  return Math.max(0, Math.floor(config.delivery.run.scarRate * (damageEnd - par)))
}

/** Level selesai: catat waste, banting, scar; scar keluar disimpan di carry. Mengembalikan scar keluar ('run:scar'). */
export function clearLevel(r: RunState, damageEnd: number, slams: number): number {
  if (!r.counted) return 0
  const scar = scarAfter(damageEnd, r.par)
  r.waste += levelWaste(damageEnd, r.scarStart, r.par)
  r.slams += slams
  r.scars += r.scarStart
  r.carry = scar
  return scar
}

export function endingOf(waste: number): EndingId {
  const E = config.delivery.run.endings
  return (E.find((e) => waste <= e.maxWaste) ?? E[E.length - 1]!).id
}
