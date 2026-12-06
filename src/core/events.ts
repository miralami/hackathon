/**
 * Event bus tipis. Dipakai untuk reaksi berantai (chain reaction), UI, dan
 * sistem yang tidak boleh saling import langsung.
 */

export interface GameEvents {
  'resource:empty': { name: string }
  'resource:changed': { name: string; value: number; max: number }
  'score:add': { points: number; total: number }
  'player:hit': { hp: number }
  'player:dead': { score: number }
  'twist:start': { duration: number }
  'twist:end': { cooldown: number }
  'modifier:toggle': { key: string; value: boolean | number }
  /** Fragile Delivery. add = damage yang baru ditambahkan (0 = benturan ringan). */
  /** wasted = retak tidak sengaja di level bersoket (tutorial: retak = progres). kind = jenis benturan. */
  'artifact:impact': { speed: number; add: number; damage: number; x: number; y: number; kind: string; wasted: boolean }
  'artifact:state': { from: string; to: string }
  'artifact:pickup': { held: boolean }
  'receiver:scan': { x: number; y: number }
  'receiver:result': { result: 'intact' | 'accepted' | 'damaged' | 'shattered' }
  'level:start': { index: number; name: string }
  'level:clear': { index: number; wasted: number }
  'level:fail': { index: number; reason: string }
  /** Pivot: kepingan relik. shards = jumlah di tas setelah event. */
  'shard:gain': { shards: number; damage: number; x: number; y: number }
  'shard:place': { socket: number; x: number; y: number }
  /** Kepingan dilempar (F, throw.ts) dan dipungut lagi. shards = jumlah di tas setelah event. */
  'shard:throw': { x: number; y: number }
  'shard:land': { x: number; y: number }
  'shard:pickup': { shards: number; x: number; y: number }
  'seal:open': { socket: number }
  'relic:warning': { reason: string }
  /** Pivot 2 (Kontrak 3). Kemampuan dari retak (abilities.ts); terbuka saat damage >= ambang. */
  'ability:unlock': { id: 'doubleJump' | 'dash' | 'wallCling' }
  'ability:use': { id: 'doubleJump' | 'dash' | 'wallCling'; x: number; y: number }
  /** Musuh (enemies.ts). add = damage terbuang dari sentuhan (0 saat kurir masih kebal). */
  'enemy:hit': { kind: string; add: number; x: number; y: number }
  'enemy:kill': { kind: string; x: number; y: number }
  /** Echo (echo.ts): hantu muncul dari damage terbuang. count = Echo ke-n di level ini. */
  'enemy:echo': { x: number; y: number; count: number }
  /** Aba-aba serangan (spirits.ts / enemies.ts / throw.ts) untuk suara musuh. */
  'enemy:cue': { kind: string; cue: 'charge' | 'fire' | 'dash' | 'bounce' | 'crash' | 'boom'; x: number; y: number }
  /** Level selesai dalam run (run.ts). scar = dibawa ke level berikutnya, waste = total run sejauh ini. */
  'run:scar': { scar: number; waste: number }
  /** Gerak kurir (hanya untuk suara/efek). */
  'courier:jump': { x: number; y: number }
  'courier:step': { x: number; y: number }
}

type Handler<T> = (payload: T) => void

export class EventBus<M extends object = Record<string, unknown>> {
  private map = new Map<string, Set<Handler<never>>>()

  /** Berlangganan. Mengembalikan fungsi unsubscribe. */
  on<K extends keyof M & string>(type: K, fn: Handler<M[K]>): () => void {
    let set = this.map.get(type)
    if (!set) {
      set = new Set<Handler<never>>()
      this.map.set(type, set)
    }
    set.add(fn as Handler<never>)
    return () => this.off(type, fn)
  }

  once<K extends keyof M & string>(type: K, fn: Handler<M[K]>): () => void {
    const off = this.on(type, (payload) => {
      off()
      fn(payload)
    })
    return off
  }

  off<K extends keyof M & string>(type: K, fn: Handler<M[K]>): void {
    this.map.get(type)?.delete(fn as Handler<never>)
  }

  emit<K extends keyof M & string>(type: K, payload: M[K]): void {
    const set = this.map.get(type)
    if (!set || set.size === 0) return
    // Snapshot: handler boleh unsubscribe saat event berjalan.
    for (const fn of [...set]) {
      try {
        ;(fn as Handler<M[K]>)(payload)
      } catch (err) {
        console.error(`[events] handler "${type}" gagal`, err)
      }
    }
  }

  clear(type?: keyof M & string): void {
    if (type) this.map.delete(type)
    else this.map.clear()
  }

  get count(): number {
    let n = 0
    for (const set of this.map.values()) n += set.size
    return n
  }
}

export const events = new EventBus<GameEvents>()
