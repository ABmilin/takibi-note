// ============================================================
// XPがたまると増えていくもの（キャンプ道具・イルミネーション・星・流れ星・星座）
// 必要なXPは xp.ts の設定から自動で計算する。
// ============================================================
import {
  DAYS_PER_UNLOCK_FIRST,
  DAYS_PER_UNLOCK_LAST,
  TARGET_DAYS,
  XP_PER_DAY_ESTIMATE,
} from './xp'

export type UnlockKind = 'item' | 'light' | 'stars' | 'meteor' | 'constellation'

export interface Unlock {
  index: number
  kind: UnlockKind
  /** item / light のときの識別子 */
  key?: string
  name: string
  /** この段階に必要な累計XP */
  xp: number
  /** 前の段階からの差 */
  step: number
}

/** キャンプ道具（描き方は scene/items.ts） */
export const ITEMS: { key: string; name: string }[] = [
  { key: 'woodpile', name: '薪の山' },
  { key: 'chair', name: 'キャンプチェア' },
  { key: 'lantern', name: 'ランタン' },
  { key: 'mug', name: 'マグカップ' },
  { key: 'backpack', name: 'リュック' },
  { key: 'cooler', name: 'クーラーボックス' },
  { key: 'table', name: 'ローテーブル' },
  { key: 'books', name: '本の山' },
  { key: 'logbench', name: '丸太のベンチ' },
  { key: 'radio', name: 'ラジオ' },
  { key: 'telescope', name: '望遠鏡' },
  { key: 'guitar', name: 'ギター' },
  { key: 'mushrooms', name: 'きのこ' },
  { key: 'signpost', name: '道しるべ' },
  { key: 'polelantern', name: 'ポールランタン' },
  { key: 'fishingrod', name: '釣りざお' },
  { key: 'flowers', name: '野の花' },
  { key: 'rug', name: 'ラグ' },
  { key: 'bicycle', name: '自転車' },
]

/** ねこは最初のご褒美として、早め（2つ目＝Lv3）に来る */
export const CAT = { key: 'cat', name: 'ねこがやってきた' }

/** イルミネーション（描き方は scene/lights.ts） */
export const LIGHTS: { key: string; name: string }[] = [
  { key: 'tentFront', name: 'テントの電球（前）' },
  { key: 'jars', name: 'びんのライト' },
  { key: 'treeLeft', name: '左の木のライト' },
  { key: 'path', name: '足もとのライト' },
  { key: 'treeRight', name: '右の木のライト' },
  { key: 'tentRidge', name: 'テントの電球（上）' },
  { key: 'garland', name: '木と木のあいだのライト' },
  { key: 'treeLeft2', name: '左の木のライト（上）' },
  { key: 'treeRight2', name: '右の木のライト（上）' },
  { key: 'stream', name: '川べりのライト' },
]

export const STAR_STEPS = 24
export const STARS_PER_STEP = 20
export const BASE_STARS = 200
export const METEOR_STEPS = 10
export const CONSTELLATION_SLOTS = 8

/** 種類ごとのリストを、全体に均等にちらばるように並べる */
function interleave(): Omit<Unlock, 'index' | 'xp' | 'step'>[] {
  const groups: Omit<Unlock, 'index' | 'xp' | 'step'>[][] = [
    ITEMS.map((i) => ({ kind: 'item' as const, key: i.key, name: i.name })),
    LIGHTS.map((l) => ({ kind: 'light' as const, key: l.key, name: l.name })),
    Array.from({ length: STAR_STEPS }, () => ({ kind: 'stars' as const, name: `星が${STARS_PER_STEP}個ふえる` })),
    Array.from({ length: METEOR_STEPS }, () => ({ kind: 'meteor' as const, name: '流れ星が少しふえる' })),
    Array.from({ length: CONSTELLATION_SLOTS }, () => ({ kind: 'constellation' as const, name: '星座をひとつ作れる' })),
  ]
  const total = groups.reduce((s, g) => s + g.length, 0)
  const out: Omit<Unlock, 'index' | 'xp' | 'step'>[] = []
  const used = groups.map(() => 0)
  for (let n = 0; n < total; n++) {
    // 「本来この位置までに出ているべき割合」から一番遅れているグループを選ぶ
    let best = -1
    let bestLag = -Infinity
    groups.forEach((g, gi) => {
      if (used[gi] >= g.length) return
      const lag = ((n + 1) * g.length) / total - used[gi]
      if (lag > bestLag) {
        bestLag = lag
        best = gi
      }
    })
    out.push(groups[best][used[best]])
    used[best]++
  }
  out.splice(1, 0, { kind: 'item', key: CAT.key, name: CAT.name })
  return out
}

/** 各段階に必要なXPを計算する */
function buildUnlocks(): Unlock[] {
  const list = interleave()
  const n = list.length
  // 「最初は2日に1個 → 最後は3日に1個」を直線的に変化させ、
  // 合計日数が TARGET_DAYS になるように全体を少し伸び縮みさせる
  const rawDays = list.map((_, i) =>
    n === 1 ? DAYS_PER_UNLOCK_FIRST : DAYS_PER_UNLOCK_FIRST + ((DAYS_PER_UNLOCK_LAST - DAYS_PER_UNLOCK_FIRST) * i) / (n - 1),
  )
  const sumDays = rawDays.reduce((a, b) => a + b, 0)
  const scale = TARGET_DAYS / sumDays
  let acc = 0
  return list.map((u, i) => {
    const step = Math.max(10, Math.round(rawDays[i] * scale * XP_PER_DAY_ESTIMATE))
    acc += step
    return { ...u, index: i, xp: acc, step }
  })
}

export const UNLOCKS: Unlock[] = buildUnlocks()
export const TOTAL_XP_FOR_ALL = UNLOCKS[UNLOCKS.length - 1].xp

/** レベルの称号（このレベル以上でつく） */
export const TITLES: { level: number; name: string }[] = [
  { level: 1, name: 'はじめてのキャンプ' },
  { level: 5, name: '薪ひろい' },
  { level: 10, name: '焚き火番' },
  { level: 20, name: '星を数える人' },
  { level: 30, name: '夜空の観測者' },
  { level: 40, name: '森のキャンパー' },
  { level: 50, name: '星空の案内人' },
  { level: 60, name: 'キャンプのあるじ' },
  { level: 70, name: 'ともしびの守り手' },
]
