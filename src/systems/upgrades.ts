/**
 * Sistem upgrade berbasis data. Definisi ada di config (nama, deskripsi,
 * efek deklaratif), jadi reskin tema tidak menyentuh kode.
 *
 *   const deck = new UpgradeDeck(config.upgrades)
 *   const choices = deck.draft(3)
 *   deck.pick(choices[0], stats)   // menerapkan efek ke objek stat
 */

export interface UpgradeEffect {
  /** Nama field numerik di objek stat. */
  stat: string
  /** Ditambahkan ke nilai. */
  add?: number
  /** Dikalikan ke nilai (diterapkan setelah add). */
  mul?: number
  /** Batas bawah/atas hasil. */
  min?: number
  max?: number
}

export interface UpgradeDef {
  id: string
  name: string
  desc: string
  /** Berapa kali boleh diambil (default 99). */
  max?: number
  /** Bobot peluang muncul (default 1). */
  weight?: number
  effects: readonly UpgradeEffect[]
}

export function applyEffects(target: Record<string, number>, effects: readonly UpgradeEffect[]): void {
  for (const e of effects) {
    let v = target[e.stat] ?? 0
    if (e.add !== undefined) v += e.add
    if (e.mul !== undefined) v *= e.mul
    if (e.min !== undefined) v = Math.max(e.min, v)
    if (e.max !== undefined) v = Math.min(e.max, v)
    target[e.stat] = v
  }
}

export class UpgradeDeck {
  private taken = new Map<string, number>()

  constructor(private defs: readonly UpgradeDef[]) {}

  level(id: string): number {
    return this.taken.get(id) ?? 0
  }

  /** Ambil n pilihan unik, berbobot, yang belum mencapai max. */
  draft(n: number, random: () => number = Math.random): UpgradeDef[] {
    const pool = this.defs.filter((d) => this.level(d.id) < (d.max ?? 99))
    const out: UpgradeDef[] = []
    while (out.length < n && pool.length > 0) {
      const total = pool.reduce((s, d) => s + (d.weight ?? 1), 0)
      let roll = random() * total
      let idx = 0
      for (; idx < pool.length - 1; idx++) {
        roll -= pool[idx]!.weight ?? 1
        if (roll <= 0) break
      }
      out.push(pool.splice(idx, 1)[0]!)
    }
    return out
  }

  pick(def: UpgradeDef, target: Record<string, number>): void {
    this.taken.set(def.id, this.level(def.id) + 1)
    applyEffects(target, def.effects)
  }

  reset(): void {
    this.taken.clear()
  }
}
