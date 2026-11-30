// 焚き火日記：1週間の記録から、焚き火が手紙を書く
import { isOutside, outsideLabel } from './places'
import type { AppData, DateKey } from '../types'
import { addDays, formatMD, fromKey, isoToKey, rangeKeys, todayKey, WEEKDAYS } from './date'
import { VISITORS } from '../config/fun'
import { pick } from './random'
import { seeded } from '../scene/util'

export function fireDiary(d: AppData, weekStart: DateKey): { title: string; body: string[] } {
  const weekEnd = addDays(weekStart, 6)
  const today = todayKey()
  const ongoing = today <= weekEnd
  const days = rangeKeys(weekStart, ongoing ? today : weekEnd)
  const inWeek = (k: string) => k >= weekStart && k <= weekEnd
  // 同じ週なら毎回同じ文章になるように、週の日付から乱数を作る
  let h = 0
  for (const ch of weekStart) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const r = seeded(h)
  const p = <T,>(a: T[]) => pick(a, r)

  const pomos = d.pomodoros.filter((x) => inWeek(isoToKey(x.end)))
  const minutes = pomos.reduce((s, x) => s + x.minutes, 0)
  const byDay = new Map<string, number>()
  pomos.forEach((x) => byDay.set(isoToKey(x.end), (byDay.get(isoToKey(x.end)) ?? 0) + 1))
  const best = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0]
  const doneTasks = d.tasks.filter((t) => t.done && t.doneAt && inWeek(isoToKey(t.doneAt))).length
  const meals = Object.entries(d.game.mealDates).filter(([k]) => inWeek(k)).map(([, v]) => v)
  const visits = d.game.visitLog.filter((v) => inWeek(v.date))
  const visitorNames = [...new Set(visits.map((v) => VISITORS.find((x) => x.key === v.key)?.name).filter(Boolean))] as string[]
  const tired = days.filter((k) => d.energy[k] === 1).length
  const library = pomos.filter((x) => isOutside(d, x.place)).length
  const memos = d.memos.filter((m) => inWeek(m.date)).length
  const habitChecks = Object.values(d.habitLog).flat().filter((k) => inWeek(k)).length
  const quietDays = days.filter((k) => !d.xp.some((e) => e.date === k)).length

  const body: string[] = []
  body.push(p(['やあ、ぼくだよ。', 'こんばんは。焚き火です。', '今週もおつかれさま。']))
  if (pomos.length === 0 && doneTasks === 0) {
    body.push(p(['今週は、静かな1週間だったね。', '今週は、ゆっくり休む週だったみたいだね。']))
    body.push(p(['そういう週も大事だよ。ぼくはここで待ってるから、来たくなったらおいで。', '休むのも、ちゃんとした予定のひとつ。また薪をくべに来てね。']))
  } else {
    body.push(`${ongoing ? '今週はここまでで' : '今週は'}、薪を${pomos.length}本（${minutes}分）くべてくれたね。` + (doneTasks ? `ToDoも${doneTasks}個終わらせた。` : ''))
    if (best && best[1] >= 2) {
      const wd = WEEKDAYS[fromKey(best[0]).getDay()]
      body.push(p([`いちばんがんばったのは${wd}曜日（${best[1]}本）。あの日のぼく、すごく大きかったでしょ。`, `${wd}曜日は${best[1]}本も。ぼく、ぽかぽかだったよ。`]))
    }
    if (library) body.push(`${outsideLabel(d).replace(/で$/, '')}でも${library}回がんばってた。外に出るのって、えらいよ。`)
    if (tired) body.push(p([`元気が出ない日も${tired}日あったけど、それでも来てくれてうれしかった。`, `しんどい日が${tired}日あったね。無理しないでね。`]))
  }
  if (habitChecks) body.push(`習慣のチェックは${habitChecks}回。ちょっとずつが、いちばん強い。`)
  if (memos) body.push(`メモを${memos}つ書いてたね。あとで読み返すと、きっと楽しいよ。`)
  if (meals.length) body.push(`キャンプ飯は${meals.slice(0, 3).join('、')}${meals.length > 3 ? 'など' : ''}。${p(['おいしかったね。', 'いいにおいだった。', 'ぼくの火加減、どうだった？'])}`)
  if (visitorNames.length) body.push(`${visitorNames.join('と')}が遊びに来てたよ。${p(['にぎやかだったね。', 'みんな、ここが好きみたい。'])}`)
  if (quietDays >= 3 && pomos.length > 0) body.push(p(['来ない日もあったけど、ちゃんと待ってたよ。', 'おやすみの日もあったね。それでいいんだよ。']))
  body.push(p(['来週も、のんびりいこう。', 'また夜に会おうね。', '来週もここで燃えてるよ。', 'じゃあ、またね。']))
  const name = d.settings.names.fire.trim()
  body.push(`― 焚き火${name ? `（${name}）` : ''}より`)
  return { title: ongoing ? `焚き火からの手紙（${formatMD(weekStart)}〜 今週のここまで）` : `焚き火からの手紙（${formatMD(weekStart)}〜）`, body }
}
