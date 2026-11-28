/** Pembungkus localStorage yang aman: game tetap jalan walau storage diblokir. */

const PREFIX = 'minigame:'

let available: boolean | null = null

function storage(): Storage | null {
  if (available === false) return null
  try {
    const s = window.localStorage
    const probe = `${PREFIX}__probe`
    s.setItem(probe, '1')
    s.removeItem(probe)
    available = true
    return s
  } catch {
    available = false
    return null
  }
}

export function readNumber(key: string, fallback = 0): number {
  try {
    const raw = storage()?.getItem(PREFIX + key)
    if (raw == null) return fallback
    const n = Number(raw)
    return Number.isFinite(n) ? n : fallback
  } catch {
    return fallback
  }
}

export function writeNumber(key: string, value: number): void {
  try {
    storage()?.setItem(PREFIX + key, String(value))
  } catch {
    /* diabaikan: mode privat / kuota penuh */
  }
}

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = storage()?.getItem(PREFIX + key)
    if (raw == null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    storage()?.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* diabaikan */
  }
}

export function removeKey(key: string): void {
  try {
    storage()?.removeItem(PREFIX + key)
  } catch {
    /* diabaikan */
  }
}

export function getHighScore(): number {
  return readNumber('highscore', 0)
}

/** Simpan hanya jika lebih tinggi. Mengembalikan true kalau rekor baru. */
export function submitHighScore(score: number): boolean {
  if (score <= getHighScore()) return false
  writeNumber('highscore', score)
  return true
}
