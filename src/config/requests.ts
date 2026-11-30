// ============================================================
// お客さんのおねがい（1日でできる、ゆるい目標）
// ・受けるかどうかは自分で選べる。できなくても何も減らない
// ・期限はその日のうち
// ・元気が低い日は「ゆるい」おねがいしか来ない
// ここを書きかえると、おねがいの中身やごほうびを変えられる。
// ============================================================
import type { VisitorRequest } from '../types'

type Kind = VisitorRequest['kind']

export interface RequestDef {
  kind: Kind
  target: number
  tier: 1 | 2 | 3
}

/** おねがいの候補（tier：1 = ゆるい, 2 = ふつう, 3 = ちょっとがんばる） */
export const REQUESTS: RequestDef[] = [
  { kind: 'pomo', target: 1, tier: 1 },
  { kind: 'task', target: 1, tier: 1 },
  { kind: 'memo', target: 1, tier: 1 },
  { kind: 'habit', target: 1, tier: 1 },
  { kind: 'pomo', target: 2, tier: 2 },
  { kind: 'task', target: 2, tier: 2 },
  { kind: 'habit', target: 2, tier: 2 },
  { kind: 'pomo', target: 4, tier: 3 },
  { kind: 'task', target: 3, tier: 3 },
  { kind: 'heavy', target: 1, tier: 3 },
]

export const TIER_LABEL: Record<1 | 2 | 3, string> = { 1: 'ゆるい', 2: 'ふつう', 3: 'ちょっとがんばる' }

/** ごほうび：XP（少しだけ）と、おみやげ（2 = そのお客さんの落とし物, 3 = 仲良しのおみやげ） */
export const REQUEST_XP: Record<1 | 2 | 3, number> = { 1: 3, 2: 6, 3: 10 }

/** 元気度ごとの、おねがいの重さの出やすさ（元気が低い日は「ゆるい」だけ） */
export const TIER_WEIGHTS: Record<'low' | 'normal' | 'high' | 'unknown', [number, number, number]> = {
  low: [1, 0, 0],
  normal: [5, 4, 0],
  high: [3, 4, 3],
  unknown: [5, 4, 0],
}

/** お客さんが来たとき、おねがいを持ってくる確率（1日1回まで） */
export const REQUEST_CHANCE = 0.5

/** おねがいの文（{n} は回数） */
export const REQUEST_TEXT: Record<Kind, string> = {
  pomo: 'ポモドーロを{n}回やるところ、見ててもいい？',
  task: 'ToDoを{n}つ終わらせたら、いいもの持ってくるね',
  heavy: '重いタスクを1つ、やっつけてほしいな',
  memo: '今日のことを1行だけ、メモに書いてみて',
  habit: '習慣を{n}つチェックしてみて',
}

/** 進み具合の表示につける単位 */
export const REQUEST_UNIT: Record<Kind, string> = {
  pomo: '回',
  task: 'つ',
  heavy: 'つ',
  memo: 'つ',
  habit: 'つ',
}

export function requestText(kind: Kind, target: number) {
  return REQUEST_TEXT[kind].replace('{n}', String(target))
}
