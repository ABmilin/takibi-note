// 習慣の計算
import type { DateKey, Habit } from '../types'
import { addDays, fromKey, todayKey } from './date'

/** その日が、その習慣をやる日か */
export function isHabitDay(h: Habit, day: DateKey): boolean {
  return h.weekdays.length === 0 || h.weekdays.includes(fromKey(day).getDay())
}

/** 続いている回数（やる日だけを数える。今日まだなら昨日から数える） */
export function habitStreak(h: Habit, done: DateKey[]): number {
  const set = new Set(done)
  let day = todayKey()
  if (!set.has(day)) day = addDays(day, -1)
  let n = 0
  for (let i = 0; i < 400; i++) {
    if (isHabitDay(h, day)) {
      if (set.has(day)) n++
      else break
    }
    day = addDays(day, -1)
    if (day < h.createdAt.slice(0, 10)) break
  }
  return n
}
