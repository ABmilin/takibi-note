// 繰り返しの予定・タスクの計算
import type { DateKey, EventItem, RepeatRule } from '../types'
import { addDays, diffDays, fromKey } from './date'

/** start から始まる繰り返しが、その日に当たるか */
export function occursOn(rule: RepeatRule, start: DateKey, day: DateKey): boolean {
  if (day < start) return false
  if (rule.until && day > rule.until) return false
  const s = fromKey(start)
  const d = fromKey(day)
  switch (rule.freq) {
    case 'daily':
      return true
    case 'weekly': {
      const wds = rule.weekdays && rule.weekdays.length ? rule.weekdays : [s.getDay()]
      return wds.includes(d.getDay())
    }
    case 'monthly':
      return d.getDate() === s.getDate()
  }
}

export interface EventOccurrence {
  event: EventItem
  /** この回の開始日・終了日 */
  start: DateKey
  end: DateKey
  /** 繰り返しのうちの1回か */
  recurring: boolean
}

/** 期間 [from, to] に表示する予定の一覧（繰り返しを展開する） */
export function eventsInRange(events: EventItem[], from: DateKey, to: DateKey): EventOccurrence[] {
  const out: EventOccurrence[] = []
  for (const ev of events) {
    const len = Math.max(0, diffDays(ev.startDate, ev.endDate))
    if (!ev.repeat) {
      if (ev.endDate >= from && ev.startDate <= to) {
        out.push({ event: ev, start: ev.startDate, end: ev.endDate, recurring: false })
      }
      continue
    }
    // 繰り返し：期間の少し前から調べる（複数日の予定がはみ出す分）
    for (let day = addDays(from, -len); day <= to; day = addDays(day, 1)) {
      if (!occursOn(ev.repeat, ev.startDate, day)) continue
      if (ev.excludedDates?.includes(day)) continue
      out.push({ event: ev, start: day, end: addDays(day, len), recurring: true })
    }
  }
  return out.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : (a.event.startTime ?? '') < (b.event.startTime ?? '') ? -1 : 1))
}

export function describeRule(rule: RepeatRule | undefined): string {
  if (!rule) return 'なし'
  const W = ['日', '月', '火', '水', '木', '金', '土']
  const until = rule.until ? `（${rule.until}まで）` : ''
  if (rule.freq === 'daily') return `毎日${until}`
  if (rule.freq === 'monthly') return `毎月${until}`
  const wds = (rule.weekdays ?? []).slice().sort()
  return `毎週${wds.length ? wds.map((w) => W[w]).join('・') : ''}${until}`
}
