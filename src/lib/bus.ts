// 画面の部品どうしで「できごと」を知らせ合うためのしくみ
// （例：ポモドーロが終わった → 背景で薪をくべる）

export type BusEvent =
  | { type: 'log-added' }
  | { type: 'special-meteor' }
  | { type: 'meteor'; big?: boolean }
  | { type: 'xp'; amount: number; reason: string }
  | { type: 'unlock'; name: string }
  | { type: 'badge'; name: string }
  | { type: 'toast'; text: string }
  | { type: 'timer-end'; phase: 'work' | 'break' }
  | { type: 'say'; text: string }
  | { type: 'goal'; title: string }
  | { type: 'wish-done' }
  | { type: 'burn' }
  | { type: 'morning' }

type Handler = (e: BusEvent) => void
const handlers = new Set<Handler>()

export function emit(e: BusEvent) {
  handlers.forEach((h) => h(e))
}

export function on(h: Handler) {
  handlers.add(h)
  return () => {
    handlers.delete(h)
  }
}
