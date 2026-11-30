// 実績バッジの一覧と、もらえる条件
import type { AppData } from '../types'
import { streak } from '../lib/game'
import { addDays, isoToKey, todayKey } from '../lib/date'

export interface BadgeDef {
  id: string
  name: string
  desc: string
  check: (d: AppData) => boolean
  /** ひみつのバッジ：取るまで名前も条件も「？？？」 */
  secret?: boolean
}

const pomosOn = (d: AppData, date: string) => d.pomodoros.filter((p) => isoToKey(p.start) === date)
const counter = (d: AppData, k: string) => d.game.counters[k] ?? 0
const omikujiRanks = (d: AppData) => Object.values(d.game.omikuji).map((o) => o.rank)

/** 同じお客さんが3日続けて来たか */
function regular3(d: AppData): boolean {
  const days: Record<string, Set<string>> = {}
  for (const v of d.game.visitLog) (days[v.key] ??= new Set()).add(v.date)
  for (const set of Object.values(days)) {
    for (const date of set) {
      if (set.has(addDays(date, 1)) && set.has(addDays(date, 2))) return true
    }
  }
  return false
}

export const BADGES: BadgeDef[] = [
  { id: 'first_pomo', name: 'はじめのひと区切り', desc: 'ポモドーロを1回終える', check: (d) => d.pomodoros.length >= 1 },
  { id: 'pomo_day4', name: 'じっくりの日', desc: '1日にポモドーロを4回終える', check: (d) => pomosOn(d, todayKey()).length >= 4 },
  { id: 'pomo_50', name: '50の区切り', desc: 'ポモドーロを合計50回', check: (d) => d.pomodoros.length >= 50 },
  { id: 'pomo_100', name: '100の区切り', desc: 'ポモドーロを合計100回', check: (d) => d.pomodoros.length >= 100 },
  { id: 'focus4', name: 'しずかな集中', desc: '中断なしのポモドーロを1日に4回', check: (d) => pomosOn(d, todayKey()).filter((p) => p.interruptions === 0).length >= 4 },
  { id: 'library', name: '図書館の机', desc: '図書館でポモドーロを1回終える', check: (d) => d.pomodoros.some((p) => p.place === 'library') },
  { id: 'morning', name: '朝の一歩', desc: '朝5時〜9時にポモドーロを終える', check: (d) => d.pomodoros.some((p) => { const h = new Date(p.end).getHours(); return h >= 5 && h < 9 }) },
  { id: 'all_done', name: 'ぜんぶ終わった日', desc: 'その日のToDoを全部終える', check: (d) => d.game.allDoneDates.length >= 1 },
  { id: 'tired_step', name: 'しんどい日の一歩', desc: '元気が低い日にタスクを終える', check: (d) => d.tasks.some((t) => t.done && d.energy[t.date] === 1) },
  { id: 'streak7', name: '7日つづいた', desc: '連続記録7日', check: (d) => streak(d).days >= 7 },
  { id: 'streak30', name: '30日つづいた', desc: '連続記録30日', check: (d) => streak(d).days >= 30 },
  { id: 'goal', name: 'ゴールにたどりつく', desc: 'ゴールを1つ達成する', check: (d) => d.goals.some((g) => g.achievedAt) },
  { id: 'memo30', name: '書きためる', desc: 'メモを30個書く', check: (d) => d.memos.length >= 30 },
  { id: 'outing', name: '外の空気', desc: '出かけるまでのステップを全部終える', check: (d) => d.game.outingDates.length >= 1 },
  { id: 'reading', name: '寝る前の一冊', desc: '寝る前に読むリストを1つ読み終える', check: (d) => d.reading.some((r) => r.done) },
  { id: 'constellation', name: '星をむすぶ', desc: '星座を1つ作る', check: (d) => d.game.constellations.length >= 1 },
  { id: 'aurora', name: '夜空のカーテン', desc: 'オーロラを見る', check: (d) => !!d.game.seenRare.aurora },
  { id: 'visitor', name: 'はじめてのお客さん', desc: 'キャンプにお客さんが来る', check: (d) => Object.keys(d.game.visitors).length >= 1 },
  { id: 'visitor_all', name: 'みんな友だち', desc: 'すべてのお客さんに会う', check: (d) => Object.keys(d.game.visitors).length >= 6 },
  { id: 'meal10', name: 'キャンプ飯ずき', desc: 'キャンプ飯を10種類食べる', check: (d) => Object.keys(d.game.meals).length >= 10 },
  { id: 'meal50', name: 'キャンプ飯の達人', desc: 'キャンプ飯を50種類食べる', check: (d) => Object.keys(d.game.meals).length >= 50 },
  { id: 'golden', name: '黄金の一本', desc: '伝説の黄金マシュマロを焼く', check: (d) => (d.game.marshmallows.legend ?? 0) >= 1 },
  { id: 'wish', name: '星にねがいを', desc: '流れ星にお願いごとをする', check: (d) => d.game.wishes.length >= 1 },
  { id: 'fish10', name: '川の名人', desc: '10種類の魚（など）を釣る', check: (d) => Object.keys(d.game.fish).filter((k) => k !== 'nothing').length >= 10 },
  { id: 'wish_done', name: '願いが叶った', desc: 'お願いごとに「叶った」をつける', check: (d) => d.game.wishes.some((w) => w.doneAt) },
  { id: 'best_friend', name: '親友', desc: 'お客さんと「親友」になる', check: (d) => Object.values(d.game.visitors).some((v) => v.count >= 15) },
  { id: 'habit7', name: '習慣の芽', desc: '習慣を合計7回チェックする', check: (d) => Object.values(d.habitLog).flat().length >= 7 },
  { id: 'shower', name: '流星群の夜', desc: '流星群の日にポモドーロを終える', check: (d) => !!d.game.seenRare.shower },
  { id: 'omikuji', name: '早起きのごほうび', desc: '朝のおみくじを引く', check: (d) => Object.keys(d.game.omikuji).length >= 1 },
  { id: 'omikuji10', name: '朝型の人', desc: '朝のおみくじを10回引く', check: (d) => Object.keys(d.game.omikuji).length >= 10 },
  { id: 'request1', name: 'たのまれごと', desc: 'お客さんのおねがいを1つかなえる', check: (d) => counter(d, 'requests') >= 1 },
  { id: 'request10', name: 'たよれるキャンパー', desc: 'お客さんのおねがいを10回かなえる', check: (d) => counter(d, 'requests') >= 10 },
  { id: 'burn1', name: 'すっきり', desc: '燃やしたいことを燃やす', check: (d) => counter(d, 'burns') >= 1 },
  // ---- ひみつのバッジ（取るまで名前も条件も見えない） ----
  { id: 's_burnt5', name: '黒こげ職人', desc: 'マシュマロを5回黒こげにする', secret: true, check: (d) => (d.game.marshmallows.burnt ?? 0) >= 5 },
  { id: 's_dropped', name: 'あっ', desc: 'マシュマロを火の中に落とす', secret: true, check: (d) => (d.game.marshmallows.dropped ?? 0) >= 1 },
  { id: 's_latenight', name: '夜ふかしの番人', desc: '夜中の2時〜4時にポモドーロを終える（でも寝てね）', secret: true, check: (d) => d.pomodoros.some((p) => { const h = new Date(p.end).getHours(); return h >= 2 && h < 4 }) },
  { id: 's_burn10', name: '燃やし名人', desc: '燃やしたいことを10回燃やす', secret: true, check: (d) => counter(d, 'burns') >= 10 },
  { id: 's_rainfish', name: '雨の日の釣り人', desc: '雨の日に5回釣りをする', secret: true, check: (d) => counter(d, 'rainFish') >= 5 },
  { id: 's_nothing3', name: 'ぼうず', desc: '3回なにも釣れない', secret: true, check: (d) => (d.game.fish.nothing?.count ?? 0) >= 3 },
  { id: 's_regular', name: '三日連続の常連', desc: '同じお客さんが3日続けて来る', secret: true, check: regular3 },
  { id: 's_kyo', name: '凶でもめげない', desc: '朝のおみくじで凶を引く', secret: true, check: (d) => omikujiRanks(d).includes('凶') },
  { id: 's_daikichi', name: '朝から大吉', desc: '朝のおみくじで大吉を引く', secret: true, check: (d) => omikujiRanks(d).includes('大吉') },
  { id: 's_rainbow', name: '雨上がり', desc: '虹を見る', secret: true, check: (d) => !!d.game.seenRare.rainbow },
  { id: 's_snow', name: '雪の夜', desc: '雪の降る夜にポモドーロを終える', secret: true, check: (d) => !!d.game.seenRare.snowPomo },
]
