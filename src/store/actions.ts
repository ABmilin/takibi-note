// データを変更する処理をまとめたファイル
// XPの付与、バッジ・景色の解放の判定もここで行う。
import type {
  AppData,
  Category,
  Constellation,
  DateKey,
  EnergyLevel,
  EventItem,
  Goal,
  ID,
  Memo,
  PanelId,
  Place,
  RepeatRule,
  Settings,
  Task,
  TaskStep,
  ViewMode,
  VisitorRequest,
} from '../types'
import { getState, update } from './store'
import { addDays, isoToKey, newId, todayKey } from '../lib/date'
import { occursOn } from '../lib/repeat'
import { progress, unlockedCount, totalXp } from '../lib/game'
import { BADGES } from '../config/badges'
import { UNLOCKS } from '../config/unlocks'
import { XP } from '../config/xp'
import { emit } from '../lib/bus'
import { daylight, meteorShowerToday, moonIllumination, seasonEvent, seasonOf } from '../lib/sky'
import { currentWeather } from '../lib/realWeather'
import { FINDS, FISH, friendshipOf, MARSHMALLOWS, MEALS, RARITY_WEIGHT, VISITORS, type TimeOfDay } from '../config/fun'
import { pick, pickWeighted } from '../lib/random'
import { LUCKY_ADVICE, LUCKY_ITEMS, OMIKUJI_HOURS, OMIKUJI_RANKS } from '../config/omikuji'
import { REQUEST_CHANCE, REQUEST_XP, REQUESTS, TIER_WEIGHTS } from '../config/requests'
import { habitsDueOn, requestOn, requestProgress } from '../lib/requests'
import { omikujiLine, requestDoneLine, requestOfferLine } from '../config/fireTalk'
import { isOutside, MAX_PLACES } from '../lib/places'
import { ANY_PLACE, type PlaceDef } from '../types'

const now = () => new Date().toISOString()

/** 変更して、XP・バッジ・解放の変化を知らせる */
function act(recipe: (d: AppData) => void) {
  const beforeXp = totalXp(getState())
  const achievedBefore = new Set(getState().goals.filter((g) => g.achievedAt).map((g) => g.id))
  const newBadges: string[] = []
  const after: (() => void)[] = []
  update((d) => {
    recipe(d)
    checkRequest(d, after)
    for (const b of BADGES) {
      if (!d.game.badges[b.id] && b.check(d)) {
        d.game.badges[b.id] = now()
        newBadges.push(b.name)
      }
    }
  })
  const afterXp = totalXp(getState())
  const a = unlockedCount(beforeXp)
  const b = unlockedCount(afterXp)
  for (let i = a; i < b; i++) emit({ type: 'unlock', name: UNLOCKS[i].name })
  newBadges.forEach((name) => emit({ type: 'badge', name }))
  after.forEach((f) => f())
  // ゴールを達成したら、花火
  for (const g of getState().goals) {
    if (g.achievedAt && !achievedBefore.has(g.id)) {
      emit({ type: 'goal', title: g.title })
      emit({ type: 'toast', text: `ゴール「${g.title}」達成！` })
    }
  }
}

function addXp(d: AppData, amount: number, reason: string, date: DateKey = todayKey()) {
  if (amount <= 0) return
  d.xp.push({ at: now(), date, amount: Math.round(amount), reason })
  emit({ type: 'xp', amount: Math.round(amount), reason })
}

function removeXp(d: AppData, reason: string) {
  d.xp = d.xp.filter((e) => e.reason !== reason)
}

// ---------------- 種類 ----------------
export function addCategory(name: string, color: string) {
  act((d) => {
    d.categories.push({ id: newId(), name, color })
  })
}
export function updateCategory(id: ID, patch: Partial<Category>) {
  act((d) => {
    const c = d.categories.find((x) => x.id === id)
    if (c) Object.assign(c, patch)
  })
}
export function deleteCategory(id: ID) {
  act((d) => {
    d.categories = d.categories.filter((c) => c.id !== id)
    const clear = <T extends { categoryId: ID | null }>(arr: T[]) =>
      arr.forEach((x) => {
        if (x.categoryId === id) x.categoryId = null
      })
    clear(d.tasks)
    clear(d.taskSeries)
    clear(d.events)
    clear(d.memos)
    clear(d.goals)
    clear(d.pomodoros)
  })
}

// ---------------- ToDo ----------------
export type TaskInput = Pick<Task, 'title' | 'categoryId' | 'place' | 'weight' | 'date' | 'goalId' | 'note' | 'steps'>

/** 手順をまっさらにした写し（繰り返しの次の回に使う） */
const freshSteps = (steps?: TaskStep[]) => (steps && steps.length ? steps.map((x) => ({ id: newId(), text: x.text, done: false })) : undefined)

/** 繰り返しタスクの実体を、今日から2週間先まで作る */
function generateSeriesTasks(d: AppData) {
  const until = addDays(todayKey(), 13)
  for (const s of d.taskSeries) {
    let day = s.generatedUntil >= s.startDate ? addDays(s.generatedUntil, 1) : s.startDate
    // 何か月も開いていなかった場合、過去の分は作らない
    if (day < addDays(todayKey(), -1)) day = addDays(todayKey(), -1) < s.startDate ? s.startDate : addDays(todayKey(), -1)
    for (; day <= until; day = addDays(day, 1)) {
      if (!occursOn(s.rule, s.startDate, day)) continue
      d.tasks.push({
        id: newId(),
        title: s.title,
        categoryId: s.categoryId,
        place: s.place,
        weight: s.weight,
        goalId: s.goalId,
        note: s.note,
        steps: freshSteps(s.steps),
        date: day,
        done: false,
        seriesId: s.id,
        createdAt: now(),
      })
    }
    if (until > s.generatedUntil) s.generatedUntil = until
  }
}

export function refreshSeries() {
  act(generateSeriesTasks)
}

/** タスクを追加する。繰り返しでないときは、作ったタスクの id を返す */
export function addTask(input: TaskInput, repeat?: RepeatRule): ID | null {
  let id: ID | null = null
  act((d) => {
    if (repeat) {
      d.taskSeries.push({ id: newId(), ...input, startDate: input.date, rule: repeat, generatedUntil: addDays(input.date, -1) })
      generateSeriesTasks(d)
    } else {
      id = newId()
      d.tasks.push({ id, ...input, done: false, createdAt: now() })
    }
  })
  return id
}

/** applyToSeries: 繰り返しの、まだ終わっていない今後の分にも反映する */
export function updateTask(id: ID, patch: Partial<TaskInput>, applyToSeries = false) {
  act((d) => {
    const t = d.tasks.find((x) => x.id === id)
    if (!t) return
    Object.assign(t, patch)
    if (applyToSeries && t.seriesId) {
      const s = d.taskSeries.find((x) => x.id === t.seriesId)
      const { date: _date, ...rest } = patch
      void _date
      if (s) Object.assign(s, rest)
      d.tasks.forEach((x) => {
        if (x.seriesId === t.seriesId && !x.done && x.date >= t.date && x.id !== id) Object.assign(x, rest, 'steps' in rest ? { steps: freshSteps(rest.steps) } : {})
      })
    }
    syncGoals(d)
  })
}

/** scope: 'one' = このタスクだけ, 'series' = 繰り返しをやめて今後の分も消す */
export function deleteTask(id: ID, scope: 'one' | 'series' = 'one') {
  act((d) => {
    const t = d.tasks.find((x) => x.id === id)
    if (!t) return
    if (scope === 'series' && t.seriesId) {
      const sid = t.seriesId
      d.taskSeries = d.taskSeries.filter((s) => s.id !== sid)
      d.tasks = d.tasks.filter((x) => !(x.seriesId === sid && !x.done && x.date >= t.date))
    } else {
      d.tasks = d.tasks.filter((x) => x.id !== id)
    }
    removeXp(d, `task:${id}`)
    syncGoals(d)
  })
}

export function deleteTasks(ids: ID[]) {
  act((d) => {
    d.tasks = d.tasks.filter((x) => !ids.includes(x.id))
    syncGoals(d)
  })
}

export function moveTasks(ids: ID[], date: DateKey) {
  act((d) => {
    d.tasks.forEach((t) => {
      if (ids.includes(t.id)) t.date = date
    })
  })
}

/** 手順のチェック（XPは入らない。タスクを終えたときに入る） */
export function toggleStep(taskId: ID, stepId: ID) {
  act((d) => {
    const st = d.tasks.find((x) => x.id === taskId)?.steps?.find((x) => x.id === stepId)
    if (st) st.done = !st.done
  })
}

function taskXp(d: AppData, t: Task): number {
  let xp = t.weight === 'heavy' ? XP.taskHeavy : XP.taskLight
  // 外の場所のタスク（「どこでも」なら、今いる場所）で 1.5倍
  if (isOutside(d, t.place === ANY_PLACE ? d.ui.place : t.place)) xp *= XP.libraryMultiplier
  if (d.energy[todayKey()] === 1) xp *= XP.tiredMultiplier
  return xp
}

/** その日のキャンプ飯を決める（季節のものは、その季節だけ出る） */
function serveMeal(d: AppData, today: DateKey): string {
  if (d.game.mealDates[today]) return d.game.mealDates[today]
  const season = seasonOf(new Date())
  const birthday = seasonEvent(new Date(), d.settings.birthday) === 'birthday'
  const candidates = MEALS.filter((x) => (birthday ? x.birthdayOnly : !x.birthdayOnly && (!x.season || x.season === season)))
  const meal = pickWeighted(candidates, (x) => RARITY_WEIGHT[x.rarity])
  d.game.mealDates[today] = meal.name
  const rec = d.game.meals[meal.name]
  d.game.meals[meal.name] = { count: (rec?.count ?? 0) + 1, first: rec?.first ?? now() }
  return meal.name
}

export function toggleTask(id: ID) {
  let special = false
  let meal: string | null = null
  act((d) => {
    const t = d.tasks.find((x) => x.id === id)
    if (!t) return
    t.done = !t.done
    if (t.done) {
      t.doneAt = now()
      addXp(d, taskXp(d, t), `task:${id}`)
      // その日のToDoを全部終えたか
      const today = todayKey()
      const todays = d.tasks.filter((x) => x.date === today)
      if (t.date === today && todays.length > 0 && todays.every((x) => x.done) && !d.game.allDoneDates.includes(today)) {
        d.game.allDoneDates.push(today)
        addXp(d, XP.allDoneBonus, `alldone:${today}`)
        special = true
        meal = serveMeal(d, today)
      }
    } else {
      t.doneAt = undefined
      removeXp(d, `task:${id}`)
    }
    syncGoals(d)
  })
  if (special) emit({ type: 'special-meteor' })
  if (meal) {
    emit({ type: 'toast', text: `ぜんぶ終わった！今日のキャンプ飯：${meal}` })
    emit({ type: 'say', text: `今夜は${meal}にしよう` })
  }
}

// ---------------- ゴール ----------------
function syncGoals(d: AppData) {
  for (const g of d.goals) {
    const linked = d.tasks.filter((t) => t.goalId === g.id)
    const done = linked.length > 0 && linked.every((t) => t.done)
    if (done && !g.achievedAt) g.achievedAt = now()
    if (!done && g.achievedAt) g.achievedAt = undefined
  }
}

export type GoalInput = Pick<Goal, 'title' | 'deadline' | 'categoryId' | 'note'>
export function addGoal(input: GoalInput) {
  act((d) => {
    d.goals.push({ id: newId(), ...input, createdAt: now() })
  })
}
export function updateGoal(id: ID, patch: Partial<GoalInput>) {
  act((d) => {
    const g = d.goals.find((x) => x.id === id)
    if (g) Object.assign(g, patch)
  })
}
export function deleteGoal(id: ID) {
  act((d) => {
    d.goals = d.goals.filter((g) => g.id !== id)
    d.tasks.forEach((t) => {
      if (t.goalId === id) t.goalId = null
    })
    d.taskSeries.forEach((t) => {
      if (t.goalId === id) t.goalId = null
    })
  })
}

// ---------------- 予定 ----------------
export type EventInput = Omit<EventItem, 'id' | 'excludedDates'>
export function addEvent(input: EventInput) {
  act((d) => {
    d.events.push({ id: newId(), ...input })
  })
}
/** 繰り返し予定で scope='one' のとき、その日だけ別の予定として切り出す */
export function updateEvent(id: ID, patch: Partial<EventInput>, scope: 'all' | 'one' = 'all', occurrence?: DateKey) {
  act((d) => {
    const ev = d.events.find((x) => x.id === id)
    if (!ev) return
    if (scope === 'one' && ev.repeat && occurrence) {
      ev.excludedDates = [...(ev.excludedDates ?? []), occurrence]
      const { id: _id, excludedDates: _ex, repeat: _r, ...base } = ev
      void _id
      void _ex
      void _r
      d.events.push({ id: newId(), ...base, ...patch, repeat: undefined })
    } else {
      Object.assign(ev, patch)
    }
  })
}
export function deleteEvent(id: ID, scope: 'all' | 'one' = 'all', occurrence?: DateKey) {
  act((d) => {
    const ev = d.events.find((x) => x.id === id)
    if (!ev) return
    if (scope === 'one' && ev.repeat && occurrence) {
      ev.excludedDates = [...(ev.excludedDates ?? []), occurrence]
    } else {
      d.events = d.events.filter((x) => x.id !== id)
    }
  })
}

// ---------------- メモ ----------------
export function addMemo(date: DateKey, text: string, categoryId: ID | null) {
  act((d) => {
    const m: Memo = { id: newId(), date, text, categoryId, createdAt: now(), updatedAt: now() }
    d.memos.push(m)
    const today = todayKey()
    const countToday = d.xp.filter((e) => e.date === today && e.reason.startsWith('memo:')).length
    if (countToday < XP.memoDailyLimit) addXp(d, XP.memo, `memo:${m.id}`)
  })
}
export function updateMemo(id: ID, patch: Partial<Pick<Memo, 'date' | 'text' | 'categoryId'>>) {
  act((d) => {
    const m = d.memos.find((x) => x.id === id)
    if (m) Object.assign(m, patch, { updatedAt: now() })
  })
}
export function deleteMemo(id: ID) {
  act((d) => {
    d.memos = d.memos.filter((m) => m.id !== id)
  })
}

// ---------------- 元気度 ----------------
export function setEnergy(date: DateKey, level: EnergyLevel) {
  act((d) => {
    d.energy[date] = level
  })
}

// ---------------- ポモドーロ ----------------
export function startWork(taskId: ID | null = null) {
  act((d) => {
    const task = taskId ? d.tasks.find((t) => t.id === taskId) : undefined
    const ms = d.settings.timer.work * 60000
    d.timer = {
      ...d.timer,
      phase: 'work',
      endAt: Date.now() + ms,
      pausedRemaining: null,
      startedAt: Date.now(),
      taskId: task?.id ?? null,
      categoryId: task?.categoryId ?? null,
      place: d.ui.place,
      interruptions: 0,
      marshmallow: null,
    }
  })
}

export function pauseTimer() {
  act((d) => {
    if (!d.timer.endAt) return
    d.timer.pausedRemaining = Math.max(0, d.timer.endAt - Date.now())
    d.timer.endAt = null
  })
}

export function resumeTimer() {
  act((d) => {
    if (d.timer.pausedRemaining == null) return
    d.timer.endAt = Date.now() + d.timer.pausedRemaining
    d.timer.pausedRemaining = null
  })
}

export function stopTimer() {
  act((d) => {
    d.timer = { ...d.timer, phase: 'idle', endAt: null, pausedRemaining: null, startedAt: null, interruptions: 0, marshmallow: null }
  })
}

export function startBreakNow() {
  act((d) => beginBreak(d))
}

function beginBreak(d: AppData) {
  const long = d.timer.completedWorkCount > 0 && d.timer.completedWorkCount % d.settings.timer.longEvery === 0
  const min = long ? d.settings.timer.longBreak : d.settings.timer.shortBreak
  d.timer.phase = long ? 'long' : 'short'
  d.timer.endAt = Date.now() + min * 60000
  d.timer.pausedRemaining = null
  d.timer.startedAt = Date.now()
  d.timer.marshmallow = pickWeighted([...MARSHMALLOWS], (x) => x.weight).key
}

export function countInterruption() {
  const t = getState().timer
  if (t.phase !== 'work' || !t.endAt) return
  act((d) => {
    d.timer.interruptions++
  })
}

/** 作業1回ぶんを記録して、休憩に入る */
function completeWork(d: AppData, minutes: number, endMs: number) {
  const start = d.timer.startedAt ?? endMs - minutes * 60000
  const session = {
    id: newId(),
    start: new Date(start).toISOString(),
    end: new Date(endMs).toISOString(),
    minutes,
    categoryId: d.timer.categoryId,
    taskId: d.timer.taskId,
    place: d.timer.place,
    interruptions: d.timer.interruptions,
  }
  d.pomodoros.push(session)
  let xp = (XP.pomodoroPer25min * minutes) / 25
  if (isOutside(d, session.place)) xp *= XP.libraryMultiplier
  addXp(d, xp, `pomo:${session.id}`, isoToKey(session.end))
  if (meteorShowerToday(new Date(endMs))) d.game.seenRare.shower = now()
  if (currentWeather(d, new Date(endMs)).weather === 'snow' && daylight(new Date(endMs)).light < 0.3) d.game.seenRare.snowPomo = now()
  d.timer.completedWorkCount++
  beginBreak(d)
}

/** 時間が来ていたら、作業・休憩を終わらせる。画面に戻ったときにも呼ぶ */
export function tickTimer() {
  const t = getState().timer
  if (!t.endAt || Date.now() < t.endAt) return
  if (t.phase === 'work') {
    act((d) => completeWork(d, d.settings.timer.work, d.timer.endAt!))
    emit({ type: 'log-added' })
    emit({ type: 'timer-end', phase: 'work' })
  } else {
    let result: string | null = null
    act((d) => {
      result = recordMarshmallow(d)
      d.timer = { ...d.timer, phase: 'idle', endAt: null, pausedRemaining: null, startedAt: null, marshmallow: null }
    })
    emit({ type: 'timer-end', phase: 'break' })
    if (result) emit({ type: 'toast', text: `マシュマロ：${result}` })
  }
}

/** 休憩が終わったら、マシュマロの焼け具合を記録する */
function recordMarshmallow(d: AppData): string | null {
  const key = d.timer.marshmallow
  if (!key) return null
  d.game.marshmallows[key] = (d.game.marshmallows[key] ?? 0) + 1
  return MARSHMALLOWS.find((x) => x.key === key)?.name ?? null
}

/** 予定より早く作業を区切る。やった分（1分以上）だけ記録して休憩に入る */
export function finishWorkEarly() {
  const t = getState().timer
  if (t.phase !== 'work') return
  const total = getState().settings.timer.work * 60000
  const remaining = t.endAt ? Math.max(0, t.endAt - Date.now()) : t.pausedRemaining ?? total
  const minutes = Math.floor((total - remaining) / 60000)
  if (minutes < 1) {
    stopTimer()
    return
  }
  act((d) => completeWork(d, minutes, Date.now()))
  emit({ type: 'log-added' })
}

export function setTimerTask(id: ID | null) {
  update((d) => {
    d.timer.taskId = id
    d.timer.categoryId = d.tasks.find((x) => x.id === id)?.categoryId ?? null
  })
}

// ---------------- 出かけるまで・寝る前 ----------------
export function setOutingSteps(steps: { id: ID; text: string }[]) {
  act((d) => {
    d.outingSteps = steps
  })
}
export function completeOuting() {
  act((d) => {
    const today = todayKey()
    // 出かけたら、最後に使った外の場所にする（はじめは図書館）
    const last = d.ui.lastOutside && d.places.some((p) => p.id === d.ui.lastOutside && p.outside) ? d.ui.lastOutside : null
    d.ui.place = last ?? d.places.find((p) => p.outside)?.id ?? 'library'
    if (!d.game.outingDates.includes(today)) {
      d.game.outingDates.push(today)
      addXp(d, XP.outing, `outing:${today}`)
    }
  })
}

export function addReading(title: string, note: string) {
  act((d) => {
    d.reading.push({ id: newId(), title, note, done: false, createdAt: now() })
  })
}
export function updateReading(id: ID, patch: Partial<{ title: string; note: string; done: boolean }>) {
  act((d) => {
    const r = d.reading.find((x) => x.id === id)
    if (r) Object.assign(r, patch)
  })
}
export function deleteReading(id: ID) {
  act((d) => {
    d.reading = d.reading.filter((r) => r.id !== id)
  })
}

// ---------------- キャンプ（ゲーム） ----------------
export function placeItem(key: string, x: number, y: number) {
  update((d) => {
    d.game.placements[key] = { x, y }
  })
}
export function resetPlacements() {
  update((d) => {
    d.game.placements = {}
  })
}
export function saveConstellation(c: Omit<Constellation, 'id' | 'createdAt'>, id?: ID) {
  act((d) => {
    if (id) {
      const ex = d.game.constellations.find((x) => x.id === id)
      if (ex) Object.assign(ex, c)
    } else {
      d.game.constellations.push({ id: newId(), createdAt: now(), ...c })
    }
  })
}
export function deleteConstellation(id: ID) {
  act((d) => {
    d.game.constellations = d.game.constellations.filter((c) => c.id !== id)
  })
}
export function markRare(key: string) {
  if (getState().game.seenRare[key]) return
  act((d) => {
    d.game.seenRare[key] = now()
  })
}

export function recordVisitor(key: string) {
  const v = VISITORS.find((x) => x.key === key)
  if (!v) return
  act((d) => {
    const r = d.game.visitors[key]
    d.game.visitors[key] = { count: (r?.count ?? 0) + 1, first: r?.first ?? now(), last: now() }
    d.game.visitLog.push({ date: todayKey(), key })
    if (d.game.visitLog.length > 500) d.game.visitLog.splice(0, d.game.visitLog.length - 500)
  })
  emit({ type: 'toast', text: `${v.name}が遊びに来たよ` })
}

/** お客さんが帰るときに、ときどき落とし物を置いていく */
export function dropFind(visitorKey: string, x: number, y: number) {
  const visits = getState().game.visitors[visitorKey]?.count ?? 0
  const close = (friendshipOf(visits)?.level ?? 0) >= 3
  // 仲良しなら、半分くらいの確率でおみやげ
  const gifts = FINDS.filter((f) => f.from === visitorKey && f.gift)
  const list = close && gifts.length && Math.random() < 0.5 ? gifts : FINDS.filter((f) => f.from === visitorKey && !f.gift)
  if (!list.length) return
  const f = pickWeighted(list, (x) => x.weight)
  update((d) => {
    d.game.drop = { key: f.key, x, y, date: todayKey() }
  })
}

/** 落とし物を拾う */
export function pickDrop() {
  const drop = getState().game.drop
  if (!drop) return
  const f = FINDS.find((x) => x.key === drop.key)
  act((d) => {
    d.game.drop = null
    if (!f) return
    const r = d.game.finds[f.key]
    d.game.finds[f.key] = { count: (r?.count ?? 0) + 1, first: r?.first ?? now() }
  })
  if (f) emit({ type: 'toast', text: `${f.name}を拾った` })
}

/** 今の時間帯 */
export function timeOfDay(date = new Date()): TimeOfDay {
  const p = daylight(date).phase
  return p === 'dawn' ? 'dawn' : p === 'dusk' ? 'dusk' : p === 'day' ? 'day' : 'night'
}

/** 釣りの結果を決めて記録する。時間・天気・季節で釣れるものが変わる */
export function catchFish(): string {
  const now = new Date()
  const tod = timeOfDay(now)
  const rain = currentWeather(getState(), now).weather === 'rain'
  const season = seasonOf(now)
  const fullMoon = moonIllumination(now) > 0.9
  const ok = FISH.filter(
    (f) =>
      (!f.when || f.when.includes(tod)) &&
      (!f.rain || rain) &&
      (!f.season || f.season.includes(season)) &&
      (f.key !== 'moonfish' || fullMoon),
  )
  // 条件つきの魚は、条件が合っているときに少し釣れやすくする
  const f = pickWeighted(ok, (x) => x.weight * (x.when || x.rain || x.season ? 1.5 : 1))
  // 大きさ：小さめが多く、ときどき大物
  const size = f.max > 0 ? Math.round((f.min + (f.max - f.min) * Math.pow(Math.random(), 1.7)) * 10) / 10 : 0
  let record = false
  act((d) => {
    const r = d.game.fish[f.key]
    record = !!r && size > r.max
    d.game.fish[f.key] = { count: (r?.count ?? 0) + 1, max: Math.max(r?.max ?? 0, size) }
    if (rain) d.game.counters.rainFish = (d.game.counters.rainFish ?? 0) + 1
  })
  const label = f.key === 'nothing' ? f.name : size ? `${f.name} ${size}cm` : f.name
  emit({ type: 'toast', text: f.key === 'nothing' ? f.name : `${label}が釣れた！${record ? '（記録更新）' : ''}` })
  return label
}

// ---------------- 習慣 ----------------
export function addHabit(title: string, weekdays: number[], categoryId: ID | null) {
  act((d) => {
    d.habits.push({ id: newId(), title, weekdays, categoryId, createdAt: now() })
  })
}
export function updateHabit(id: ID, patch: Partial<{ title: string; weekdays: number[]; categoryId: ID | null }>) {
  act((d) => {
    const h = d.habits.find((x) => x.id === id)
    if (h) Object.assign(h, patch)
  })
}
export function deleteHabit(id: ID) {
  act((d) => {
    d.habits = d.habits.filter((h) => h.id !== id)
    delete d.habitLog[id]
  })
}
/** 習慣のチェック。今日の分だけXPが入る */
export function toggleHabit(id: ID, date: DateKey = todayKey()) {
  act((d) => {
    const log = new Set(d.habitLog[id] ?? [])
    const reason = `habit:${id}:${date}`
    if (log.has(date)) {
      log.delete(date)
      removeXp(d, reason)
    } else {
      log.add(date)
      if (date === todayKey()) addXp(d, XP.habit, reason)
    }
    d.habitLog[id] = [...log].sort()
  })
}

export function addWish(text: string) {
  act((d) => {
    d.game.wishes.push({ id: newId(), date: todayKey(), text })
  })
}

/** お願いごとが叶った（もう一度押すと取り消し） */
export function toggleWishDone(id: ID) {
  let done = false
  act((d) => {
    const w = d.game.wishes.find((x) => x.id === id)
    if (!w) return
    w.doneAt = w.doneAt ? undefined : now()
    done = !!w.doneAt
  })
  if (done) emit({ type: 'wish-done' })
}

export function deleteWish(id: ID) {
  act((d) => {
    d.game.wishes = d.game.wishes.filter((w) => w.id !== id)
  })
}

// ---------------- 朝のおみくじ ----------------
/** 今がおみくじを引ける時間か（朝だけ） */
export function isOmikujiTime(date = new Date()) {
  const h = date.getHours()
  return h >= OMIKUJI_HOURS.from && h < OMIKUJI_HOURS.to
}

/** おみくじを引く（朝だけ・1日1回）。引けないときは null */
export function drawOmikuji() {
  const today = todayKey()
  const d0 = getState()
  if (!isOmikujiTime() || d0.game.omikuji[today]) return null
  const rank = pickWeighted(OMIKUJI_RANKS, (r) => r.weight)
  const season = seasonOf(new Date())
  const meals = MEALS.filter((x) => !x.birthdayOnly && (!x.season || x.season === season))
  const result = {
    rank: rank.name,
    message: pick(rank.messages),
    meal: pickWeighted(meals, (x) => RARITY_WEIGHT[x.rarity]).name,
    item: pick(LUCKY_ITEMS),
    advice: pick(LUCKY_ADVICE),
    at: now(),
  }
  act((d) => {
    d.game.omikuji[today] = result
  })
  window.setTimeout(() => emit({ type: 'say', text: omikujiLine(result.rank) }), 600)
  return result
}

// ---------------- 燃やしたいことを燃やす ----------------
/** 燃やした回数だけ数える。書いた内容は受け取らないし、どこにも残さない */
export function countBurn() {
  act((d) => {
    d.game.counters.burns = (d.game.counters.burns ?? 0) + 1
  })
  emit({ type: 'burn' })
}

// ---------------- お客さんのおねがい ----------------
/** お客さんが来たときに、ときどきおねがいを持ってくる（1日1回まで） */
export function maybeOfferRequest(visitorKey: string) {
  const d = getState()
  const today = todayKey()
  if (requestOn(d, today) || Math.random() > REQUEST_CHANCE) return
  const e = d.energy[today]
  const weights = TIER_WEIGHTS[e === 1 ? 'low' : e === 2 ? 'normal' : e === 3 ? 'high' : 'unknown']
  const tier = pickWeighted([1, 2, 3] as const, (t) => weights[t - 1])
  const open = d.tasks.filter((t) => !t.done && t.date <= today)
  const ok = (r: (typeof REQUESTS)[number]) => {
    if (requestProgress(d, { kind: r.kind, date: today }) >= r.target) return false // もうできているものは選ばない
    if (r.kind === 'habit') return habitsDueOn(d, today) >= r.target
    if (r.kind === 'heavy') return open.some((t) => t.weight === 'heavy')
    if (r.kind === 'task') return open.length >= r.target
    return true
  }
  // 選んだ重さに候補がなければ、それより軽いものから選ぶ。どれも今日もうできていたら、おねがいはしない
  let list = REQUESTS.filter((r) => r.tier === tier && ok(r))
  if (!list.length) list = REQUESTS.filter((r) => r.tier < tier && ok(r))
  if (!list.length) return
  const def = pick(list)
  const name = VISITORS.find((v) => v.key === visitorKey)?.name ?? 'お客さん'
  act((x) => {
    x.game.requests.push({ id: newId(), date: today, visitor: visitorKey, kind: def.kind, target: def.target, tier: def.tier, status: 'offered' })
    // 古いおねがいは消す（60件まで）
    if (x.game.requests.length > 60) x.game.requests.splice(0, x.game.requests.length - 60)
  })
  emit({ type: 'toast', text: `${name}がおねがいを持ってきたよ（「今日」の画面）` })
  window.setTimeout(() => emit({ type: 'say', text: requestOfferLine(name) }), 7000)
}

export function answerRequest(id: ID, accept: boolean) {
  act((d) => {
    const r = d.game.requests.find((x) => x.id === id)
    if (r && r.status === 'offered') r.status = accept ? 'accepted' : 'declined'
  })
}

/** 受けたおねがいができたら、ごほうびを渡す（act の中で毎回呼ぶ） */
function checkRequest(d: AppData, after: (() => void)[]) {
  const r: VisitorRequest | undefined = requestOn(d, todayKey())
  if (!r || r.status !== 'accepted' || requestProgress(d, r) < r.target) return
  r.status = 'done'
  r.doneAt = now()
  d.game.counters.requests = (d.game.counters.requests ?? 0) + 1
  addXp(d, REQUEST_XP[r.tier], `request:${r.id}`)
  // おみやげ：ふつう → そのお客さんの落とし物、ちょっとがんばる → 仲良しのおみやげ
  const pool = r.tier === 3 ? FINDS.filter((f) => f.from === r.visitor && f.gift) : r.tier === 2 ? FINDS.filter((f) => f.from === r.visitor && !f.gift) : []
  const f = pool.length ? pickWeighted(pool, (x) => x.weight) : null
  if (f) {
    const rec = d.game.finds[f.key]
    d.game.finds[f.key] = { count: (rec?.count ?? 0) + 1, first: rec?.first ?? now() }
    r.reward = f.key
  }
  const name = VISITORS.find((v) => v.key === r.visitor)?.name ?? 'お客さん'
  after.push(() => {
    emit({ type: 'toast', text: `${name}のおねがいをかなえた！${f ? `おみやげ：${f.name}` : ''}` })
    window.setTimeout(() => emit({ type: 'say', text: requestDoneLine(name) }), 1500)
  })
}

// ---------------- 本物の天気 ----------------
export function setWeatherCache(cache: AppData['ui']['weatherCache']) {
  update((d) => {
    d.ui.weatherCache = cache
  })
}

// ---------------- 1年のまとめ ----------------
export function markYearSummarySeen(year: string) {
  update((d) => {
    d.ui.yearSummarySeen = year
  })
}

// ---------------- 設定・画面 ----------------
export function updateSettings(recipe: (s: Settings) => void) {
  update((d) => recipe(d.settings))
}
export function setMode(mode: ViewMode) {
  update((d) => {
    d.ui.lastMode = mode
  })
}
export function setPanel(panel: PanelId) {
  update((d) => {
    d.ui.lastPanel = panel
  })
}
export function setPlace(place: Place) {
  update((d) => {
    d.ui.place = place
    if (d.places.find((p) => p.id === place)?.outside) d.ui.lastOutside = place
  })
}

// ---------------- 場所の管理 ----------------
export function addPlace(name: string, icon: string, outside: boolean) {
  update((d) => {
    if (d.places.length >= MAX_PLACES) return
    d.places.push({ id: newId(), name, icon, outside })
  })
}
export function updatePlace(id: Place, patch: Partial<Omit<PlaceDef, 'id'>>) {
  update((d) => {
    const p = d.places.find((x) => x.id === id)
    if (p) Object.assign(p, patch)
  })
}
/** 並べかえ（dir = -1 で上へ、1 で下へ） */
export function movePlace(id: Place, dir: -1 | 1) {
  update((d) => {
    const i = d.places.findIndex((x) => x.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= d.places.length) return
    ;[d.places[i], d.places[j]] = [d.places[j], d.places[i]]
  })
}
/** 場所を消す。家と図書館は消せない。その場所のタスクは「どこでも」になる。過去のポモドーロの記録はそのまま */
export function deletePlace(id: Place) {
  if (id === 'home' || id === 'library') return
  update((d) => {
    d.places = d.places.filter((x) => x.id !== id)
    for (const t of d.tasks) if (t.place === id) t.place = ANY_PLACE
    for (const t of d.taskSeries) if (t.place === id) t.place = ANY_PLACE
    if (d.ui.place === id) d.ui.place = 'home'
    if (d.ui.lastOutside === id) d.ui.lastOutside = null
  })
}

// ---------------- 明日の最初の1つ・おはよう ----------------
export function setFirstOne(date: DateKey, taskId: ID | null) {
  update((d) => {
    d.ui.firstOne = taskId ? { date, taskId } : null
  })
}
export function markMorning(date: DateKey) {
  update((d) => {
    d.ui.lastMorningDate = date
  })
}
export function setUi(patch: Partial<AppData['ui']>) {
  update((d) => Object.assign(d.ui, patch))
}

export { progress }
