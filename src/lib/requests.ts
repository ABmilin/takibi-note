// お客さんのおねがい：進み具合の計算
import type { AppData, VisitorRequest } from '../types'
import { fromKey, isoToKey } from './date'

/** その日にやった数（受ける前にやった分も数える。ゆるく達成できるように） */
export function requestProgress(d: AppData, r: Pick<VisitorRequest, 'kind' | 'date'>): number {
  const date = r.date
  switch (r.kind) {
    case 'pomo':
      return d.pomodoros.filter((p) => isoToKey(p.end) === date).length
    case 'task':
      return d.tasks.filter((t) => t.done && t.doneAt && isoToKey(t.doneAt) === date).length
    case 'heavy':
      return d.tasks.filter((t) => t.done && t.weight === 'heavy' && t.doneAt && isoToKey(t.doneAt) === date).length
    case 'memo':
      return d.memos.filter((m) => isoToKey(m.createdAt) === date).length
    case 'habit':
      return Object.values(d.habitLog).filter((days) => days.includes(date)).length
  }
}

/** その日にやる予定の習慣の数 */
export function habitsDueOn(d: AppData, date: string): number {
  const wd = fromKey(date).getDay()
  return d.habits.filter((h) => h.weekdays.length === 0 || h.weekdays.includes(wd)).length
}

/** 今日のおねがい（あれば） */
export function requestOn(d: AppData, date: string): VisitorRequest | undefined {
  return d.game.requests.find((r) => r.date === date)
}
