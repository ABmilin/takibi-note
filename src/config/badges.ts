// 実績バッジの一覧と、もらえる条件
import type { AppData } from '../types'
import { streak } from '../lib/game'
import { isoToKey, todayKey } from '../lib/date'

export interface BadgeDef {
  id: string
  name: string
  desc: string
  check: (d: AppData) => boolean
}

const pomosOn = (d: AppData, date: string) => d.pomodoros.filter((p) => isoToKey(p.start) === date)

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
]
