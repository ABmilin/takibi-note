// XP・レベル・景色の解放・連続記録の計算
import type { AppData, DateKey } from '../types'
import { BASE_STARS, STARS_PER_STEP, TITLES, UNLOCKS, type Unlock } from '../config/unlocks'
import { REST_TICKETS_PER_WEEK } from '../config/xp'
import { addDays, startOfWeek, todayKey } from './date'

export function totalXp(d: AppData): number {
  return d.xp.reduce((s, e) => s + e.amount, 0)
}

export function xpOnDate(d: AppData, date: DateKey): number {
  return d.xp.filter((e) => e.date === date).reduce((s, e) => s + e.amount, 0)
}

export function unlockedCount(xp: number): number {
  let n = 0
  while (n < UNLOCKS.length && UNLOCKS[n].xp <= xp) n++
  return n
}

export interface GameProgress {
  xp: number
  level: number
  title: string
  unlocked: Unlock[]
  next: Unlock | null
  /** 次の段階までの進み具合（0〜1） */
  toNext: number
  items: string[]
  lights: string[]
  starCount: number
  meteorSteps: number
  constellationSlots: number
}

export function progress(d: AppData): GameProgress {
  const xp = totalXp(d)
  const n = unlockedCount(xp)
  const unlocked = UNLOCKS.slice(0, n)
  const next = UNLOCKS[n] ?? null
  const prevXp = n === 0 ? 0 : UNLOCKS[n - 1].xp
  const level = n + 1
  const title = [...TITLES].reverse().find((t) => level >= t.level)?.name ?? TITLES[0].name
  return {
    xp,
    level,
    title,
    unlocked,
    next,
    toNext: next ? (xp - prevXp) / (next.xp - prevXp) : 1,
    items: unlocked.filter((u) => u.kind === 'item').map((u) => u.key!),
    lights: unlocked.filter((u) => u.kind === 'light').map((u) => u.key!),
    starCount: BASE_STARS + unlocked.filter((u) => u.kind === 'stars').length * STARS_PER_STEP,
    meteorSteps: unlocked.filter((u) => u.kind === 'meteor').length,
    constellationSlots: unlocked.filter((u) => u.kind === 'constellation').length,
  }
}

/** 何かしらXPが入った日（＝活動した日） */
export function activeDates(d: AppData): Set<DateKey> {
  return new Set(d.xp.filter((e) => e.amount > 0).map((e) => e.date))
}

export interface StreakInfo {
  /** 連続記録（活動した日の数） */
  days: number
  /** 今週残っているおやすみ券 */
  ticketsLeftThisWeek: number
  /** おやすみ券を使った日 */
  restDates: DateKey[]
}

/**
 * 連続記録：活動しなかった日は、その週のおやすみ券（週2枚）を自動で使う。
 * 券が足りない日があったら、そこで連続が途切れる。
 * 今日はまだ活動していなくても、途切れたことにはしない。
 */
export function streak(d: AppData): StreakInfo {
  const active = activeDates(d)
  const today = todayKey()
  const usedPerWeek = new Map<DateKey, number>()
  const restDates: DateKey[] = []
  let days = 0
  if (active.size === 0) return { days: 0, ticketsLeftThisWeek: REST_TICKETS_PER_WEEK, restDates: [] }
  let day = active.has(today) ? today : addDays(today, -1)
  // さかのぼるのは最大2年
  for (let i = 0; i < 730; i++) {
    if (active.has(day)) {
      days++
    } else {
      const wk = startOfWeek(day)
      const used = usedPerWeek.get(wk) ?? 0
      if (used >= REST_TICKETS_PER_WEEK) break
      usedPerWeek.set(wk, used + 1)
      restDates.push(day)
    }
    day = addDays(day, -1)
    // 最初の活動日より前になったら終わり
    if (d.xp.length && day < d.xp[0].date) break
  }
  // 連続の最後尾についた「おやすみ」は数えない
  const firstActive = [...active].sort()[0]
  const validRest = restDates.filter((r) => firstActive && r > firstActive)
  const thisWeek = startOfWeek(today)
  const usedThisWeek = validRest.filter((r) => startOfWeek(r) === thisWeek).length
  return {
    days,
    ticketsLeftThisWeek: Math.max(0, REST_TICKETS_PER_WEEK - usedThisWeek),
    restDates: validRest,
  }
}
