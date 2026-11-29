// 炎の色：条件を満たすと使えるようになる。設定で選べる
import type { AppData } from '../types'
import type { GameProgress } from '../lib/game'
import { BADGES } from './badges'
import { VISITORS } from './fun'

export interface FirePalette {
  key: string
  name: string
  /** 使えるようになる条件の説明 */
  how: string
  unlocked: (d: AppData, p: GameProgress) => boolean
  /** 外側・中・芯・まわりの明かり・火の粉（r,g,b） */
  outer: string
  mid: string
  core: string
  glow: string
  ember: string
}

export const FIRE_COLORS: FirePalette[] = [
  { key: 'normal', name: 'いつもの炎', how: 'はじめから', unlocked: () => true, outer: '230,70,25', mid: '255,140,45', core: '255,225,150', glow: '255,150,70', ember: '255,170,70' },
  { key: 'gold', name: '金色の炎', how: 'Lv.10になる', unlocked: (_d, p) => p.level >= 10, outer: '220,140,30', mid: '255,200,70', core: '255,245,190', glow: '255,200,90', ember: '255,215,110' },
  { key: 'blue', name: '青い炎', how: 'バッジを10個あつめる', unlocked: (d) => Object.keys(d.game.badges).length >= 10, outer: '40,90,220', mid: '80,150,255', core: '200,230,255', glow: '90,150,255', ember: '140,190,255' },
  { key: 'green', name: '森の炎', how: 'Lv.30になる', unlocked: (_d, p) => p.level >= 30, outer: '40,150,70', mid: '110,210,110', core: '210,255,200', glow: '110,220,130', ember: '160,240,150' },
  { key: 'sakura', name: '桜色の炎', how: 'すべてのお客さんに会う', unlocked: (d) => VISITORS.every((v) => d.game.visitors[v.key]), outer: '210,90,140', mid: '250,150,190', core: '255,225,235', glow: '250,160,200', ember: '255,190,215' },
  { key: 'purple', name: '夜明け前の炎', how: 'Lv.50になる', unlocked: (_d, p) => p.level >= 50, outer: '120,60,200', mid: '170,120,255', core: '235,215,255', glow: '170,130,255', ember: '200,170,255' },
  { key: 'silver', name: '白銀の炎', how: 'キャンプ飯を50種類食べる', unlocked: (d) => Object.keys(d.game.meals).length >= 50, outer: '150,170,200', mid: '210,225,245', core: '255,255,255', glow: '200,215,240', ember: '230,240,255' },
  { key: 'rainbow', name: '虹色の炎', how: 'バッジをすべてあつめる', unlocked: (d) => BADGES.every((b) => d.game.badges[b.id]), outer: '230,80,120', mid: '120,200,255', core: '255,250,200', glow: '200,160,255', ember: '255,220,120' },
]
