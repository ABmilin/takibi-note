// 場所まわりの小さな関数
import { ANY_PLACE, type AppData, type PlaceDef } from '../types'

/** 場所は8つまで */
export const MAX_PLACES = 8

/** 場所のアイコンの候補 */
export const PLACE_ICONS = ['home', 'library', 'cafe', 'lab', 'school', 'park', 'train', 'pin'] as const

export function placeOf(d: AppData, id: string): PlaceDef | undefined {
  return d.places.find((p) => p.id === id)
}

/** 表示用の名前（どこでも・消した場所にも対応） */
export function placeName(d: AppData, id: string): string {
  if (id === ANY_PLACE) return 'どこでも'
  return placeOf(d, id)?.name ?? '（消した場所）'
}

export function placeIcon(d: AppData, id: string): string {
  if (id === ANY_PLACE) return 'pin'
  return placeOf(d, id)?.icon ?? 'pin'
}

/** 外の場所か（XP 1.5倍）。消した場所は、図書館だけ前と同じように外として扱う */
export function isOutside(d: AppData, id: string): boolean {
  const p = placeOf(d, id)
  return p ? p.outside : id === 'library'
}

/** 「外の場所で○回」の見出し。外の場所が図書館だけなら、今までどおり「図書館で」 */
export function outsideLabel(d: AppData): string {
  const outs = d.places.filter((p) => p.outside)
  return outs.length === 1 ? `${outs[0].name}で` : '外の場所で'
}
