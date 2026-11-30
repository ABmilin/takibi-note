// 1年のまとめ：その年の記録を数える（タスク名やメモの中身は使わない）
import type { AppData } from '../types'
import { isoToKey } from './date'
import { progress } from './game'
import { isOutside, outsideLabel } from './places'
import { UNLOCKS } from '../config/unlocks'
import { FISH, MEALS, VISITORS, type MealRarity } from '../config/fun'

/** まとめを見られる期間：12月25日〜1月7日。1月に見るときは前の年のまとめ */
export function summaryYear(date = new Date()): string | null {
  const m = date.getMonth() + 1
  const d = date.getDate()
  if (m === 12 && d >= 25) return String(date.getFullYear())
  if (m === 1 && d <= 7) return String(date.getFullYear() - 1)
  return null
}

const RANK: Record<MealRarity, number> = { common: 0, uncommon: 1, rare: 2, legend: 3 }

export interface YearStats {
  year: string
  firstDate: string | null
  activeDays: number
  pomos: number
  minutes: number
  bestMonth: { month: number; minutes: number } | null
  bestDay: { date: string; count: number } | null
  library: number
  /** 「図書館で」（外の場所が図書館だけのとき）または「外の場所で」 */
  libraryLabel: string
  tasksDone: number
  heavyDone: number
  allDoneDays: number
  goals: number
  memos: number
  habitChecks: number
  level: number
  title: string
  unlocked: number
  unlockTotal: number
  topVisitor: { name: string; count: number } | null
  visits: number
  meals: number
  rareMeal: string | null
  bigFish: { name: string; size: number } | null
  wishes: number
  wishesDone: number
  omikuji: number
  topRank: string | null
  requests: number
  burns: number
}

export function yearStats(d: AppData, year: string): YearStats {
  const inY = (k: string | undefined | null) => !!k && k.startsWith(`${year}-`)
  const pomos = d.pomodoros.filter((p) => inY(isoToKey(p.end)))
  const minutes = pomos.reduce((a, p) => a + p.minutes, 0)
  const byMonth: Record<number, number> = {}
  const byDay: Record<string, number> = {}
  for (const p of pomos) {
    const k = isoToKey(p.end)
    const m = Number(k.slice(5, 7))
    byMonth[m] = (byMonth[m] ?? 0) + p.minutes
    byDay[k] = (byDay[k] ?? 0) + 1
  }
  const bm = Object.entries(byMonth).sort((a, b) => b[1] - a[1])[0]
  const bd = Object.entries(byDay).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  const done = d.tasks.filter((t) => t.done && t.doneAt && inY(isoToKey(t.doneAt)))
  const xpDays = new Set(d.xp.filter((e) => inY(e.date)).map((e) => e.date))
  const first = [...xpDays].sort()[0] ?? null
  const visits = d.game.visitLog.filter((v) => inY(v.date))
  const vc: Record<string, number> = {}
  for (const v of visits) vc[v.key] = (vc[v.key] ?? 0) + 1
  const tv = Object.entries(vc).sort((a, b) => b[1] - a[1])[0]
  const mealNames = Object.entries(d.game.mealDates)
    .filter(([k]) => inY(k))
    .map(([, n]) => n)
  const rare = mealNames
    .map((n) => MEALS.find((m) => m.name === n))
    .filter((m): m is NonNullable<typeof m> => !!m)
    .sort((a, b) => RANK[b.rarity] - RANK[a.rarity])[0]
  const fishRec = Object.entries(d.game.fish)
    .filter(([k, r]) => k !== 'nothing' && r.max > 0)
    .sort((a, b) => b[1].max - a[1].max)[0]
  const omi = Object.entries(d.game.omikuji).filter(([k]) => inY(k))
  const rc: Record<string, number> = {}
  for (const [, o] of omi) rc[o.rank] = (rc[o.rank] ?? 0) + 1
  const tr = Object.entries(rc).sort((a, b) => b[1] - a[1])[0]
  const p = progress(d)
  return {
    year,
    firstDate: first,
    activeDays: xpDays.size,
    pomos: pomos.length,
    minutes,
    bestMonth: bm ? { month: Number(bm[0]), minutes: bm[1] } : null,
    bestDay: bd ? { date: bd[0], count: bd[1] } : null,
    library: pomos.filter((x) => isOutside(d, x.place)).length,
    libraryLabel: outsideLabel(d),
    tasksDone: done.length,
    heavyDone: done.filter((t) => t.weight === 'heavy').length,
    allDoneDays: d.game.allDoneDates.filter(inY).length,
    goals: d.goals.filter((g) => g.achievedAt && inY(isoToKey(g.achievedAt))).length,
    memos: d.memos.filter((m) => inY(isoToKey(m.createdAt))).length,
    habitChecks: Object.values(d.habitLog).flat().filter(inY).length,
    level: p.level,
    title: p.title,
    unlocked: p.unlocked.length,
    unlockTotal: UNLOCKS.length,
    topVisitor: tv ? { name: VISITORS.find((v) => v.key === tv[0])?.name ?? tv[0], count: tv[1] } : null,
    visits: visits.length,
    meals: mealNames.length,
    rareMeal: rare?.name ?? null,
    bigFish: fishRec ? { name: FISH.find((f) => f.key === fishRec[0])?.name ?? fishRec[0], size: fishRec[1].max } : null,
    wishes: d.game.wishes.filter((w) => inY(w.date)).length,
    wishesDone: d.game.wishes.filter((w) => inY(w.date) && w.doneAt).length,
    omikuji: omi.length,
    topRank: tr ? tr[0] : null,
    requests: d.game.requests.filter((r) => r.status === 'done' && inY(r.date)).length,
    burns: d.game.counters.burns ?? 0,
  }
}

export function hoursText(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h ? `${h}時間${m ? `${m}分` : ''}` : `${m}分`
}

/** 保存用の画像（1200×675）。タスク名やメモなどの中身は入れない */
export function drawSummaryImage(st: YearStats): HTMLCanvasElement {
  const W = 1200
  const H = 675
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const bg = g.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#070b1c')
  bg.addColorStop(0.6, '#121a33')
  bg.addColorStop(1, '#1d2236')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  // 星
  let seed = Number(st.year) * 7
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(235,240,255,${0.2 + r() * 0.6})`
    g.beginPath()
    g.arc(r() * W, r() * H * 0.7, 0.6 + r() * 1.4, 0, Math.PI * 2)
    g.fill()
  }
  // 焚き火の光
  const fx = 150
  const fy = 560
  const glow = g.createRadialGradient(fx, fy, 0, fx, fy, 260)
  glow.addColorStop(0, 'rgba(255,170,80,0.55)')
  glow.addColorStop(1, 'rgba(255,170,80,0)')
  g.fillStyle = glow
  g.fillRect(0, 300, 500, 375)
  g.fillStyle = '#ffb35a'
  g.beginPath()
  g.moveTo(fx, fy - 90)
  g.quadraticCurveTo(fx + 48, fy - 20, fx + 30, fy + 10)
  g.lineTo(fx - 30, fy + 10)
  g.quadraticCurveTo(fx - 48, fy - 20, fx, fy - 90)
  g.fill()
  g.fillStyle = '#ffe2a8'
  g.beginPath()
  g.moveTo(fx, fy - 45)
  g.quadraticCurveTo(fx + 22, fy - 5, fx + 14, fy + 10)
  g.lineTo(fx - 14, fy + 10)
  g.quadraticCurveTo(fx - 22, fy - 5, fx, fy - 45)
  g.fill()
  g.fillStyle = '#5a3a26'
  g.fillRect(fx - 60, fy + 10, 120, 14)
  // 文字
  const font = (size: number, w = 600) => `${w} ${size}px "Hiragino Sans", "Noto Sans JP", "Noto Sans CJK JP", system-ui, sans-serif`
  g.textBaseline = 'alphabetic'
  g.fillStyle = '#e7c27a'
  g.font = font(30)
  g.fillText('Takibi Note', 70, 90)
  g.fillStyle = '#f2ece0'
  g.font = font(56, 700)
  g.fillText(`${st.year}年のまとめ`, 70, 160)
  const items: [string, string][] = [
    [`${st.pomos}回`, 'ポモドーロ'],
    [hoursText(st.minutes), '集中した時間'],
    [`${st.tasksDone}こ`, '終えたToDo'],
    [`Lv.${st.level}`, st.title],
    [`${st.activeDays}日`, '焚き火に来た日'],
    [st.topVisitor ? st.topVisitor.name : 'まだ', 'よく来たお客さん'],
  ]
  items.forEach(([big, small], i) => {
    const col = i % 3
    const row = Math.floor(i / 3)
    const x = 400 + col * 260
    const y = 280 + row * 170
    g.fillStyle = 'rgba(255,255,255,0.06)'
    g.beginPath()
    g.roundRect(x - 20, y - 70, 236, 130, 18)
    g.fill()
    g.fillStyle = '#f2ece0'
    g.font = font(big.length > 6 ? 34 : 44, 700)
    g.fillText(big, x, y)
    g.fillStyle = '#a9b0c4'
    g.font = font(22, 500)
    g.fillText(small, x, y + 38)
  })
  g.fillStyle = '#7f879c'
  g.font = font(20, 500)
  g.fillText('abmilin.github.io/takibi-note', W - 340, H - 36)
  return c
}
