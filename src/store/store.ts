// データの保存と読み込み
// データはこの端末のブラウザの中（localStorage）にだけ保存する。外部には送らない。
import { useSyncExternalStore } from 'react'
import type { AppData } from '../types'
import { createInitialData } from '../config/defaults'

const KEY = 'takibi-note:v1'

/** 足りない項目を初期値で補う（アプリを更新して項目が増えたとき用） */
function mergeDefaults<T>(base: T, saved: unknown): T {
  if (saved === undefined) return base
  // 初期値が null の項目（最後のバックアップ時刻・タイマーの終了時刻など）は保存された値を使う
  if (base === null) return saved as T
  if (saved === null) return base
  if (Array.isArray(base)) return (Array.isArray(saved) ? saved : base) as T
  if (typeof base === 'object' && base !== null) {
    if (typeof saved !== 'object' || Array.isArray(saved)) return base
    const out: Record<string, unknown> = { ...(saved as Record<string, unknown>) }
    for (const [k, v] of Object.entries(base as Record<string, unknown>)) {
      out[k] = mergeDefaults(v, (saved as Record<string, unknown>)[k])
    }
    return out as T
  }
  return (typeof saved === typeof base ? saved : base) as T
}

export function normalize(raw: unknown): AppData {
  const init = createInitialData()
  const merged = mergeDefaults(init, raw)
  // 保存データがあるときは、初期データの種類や手順で上書きしない
  if (raw && typeof raw === 'object') {
    const r = raw as Partial<AppData>
    if (Array.isArray(r.categories)) merged.categories = r.categories
    if (Array.isArray(r.outingSteps)) merged.outingSteps = r.outingSteps
  }
  // 場所：家と図書館は必ずあるようにする（前のバージョンのデータには places がない）
  const places = (Array.isArray(merged.places) ? merged.places : []).filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
  for (const def of createInitialData().places) if (!places.some((p) => p.id === def.id)) places.splice(def.id === 'home' ? 0 : 1, 0, def)
  merged.places = places
  const ids = new Set(places.map((p) => p.id))
  // 消えた場所を指しているものは直す（タスク → どこでも、今いる場所 → 家）
  for (const t of merged.tasks) if (t.place !== 'any' && !ids.has(t.place)) t.place = 'any'
  for (const t of merged.taskSeries) if (t.place !== 'any' && !ids.has(t.place)) t.place = 'any'
  if (!ids.has(merged.ui.place)) merged.ui.place = 'home'
  // 前のバージョンの釣りの記録（回数だけ）を、今の形（回数と最大サイズ）に直す
  for (const [k, v] of Object.entries(merged.game.fish as Record<string, unknown>)) {
    if (typeof v === 'number') merged.game.fish[k] = { count: v, max: 0 }
  }
  // 前のバージョンの表示モードを、今の形に直す
  if (merged.ui.lastMode !== 'all' && merged.ui.lastMode !== 'scene') merged.ui.lastMode = 'all'
  if (!['auto', 'clear', 'rain', 'snow', 'real'].includes(merged.settings.weather)) merged.settings.weather = 'auto'
  // 都道府県が選ばれていないのに「本物の天気」になっていたら、天気まかせに戻す
  if (merged.settings.weather === 'real' && !merged.settings.region) merged.settings.weather = 'auto'
  const okStart = ['last', 'today', 'timer', 'calendar', 'todo', 'scene']
  if (!okStart.includes(merged.settings.startMode)) merged.settings.startMode = 'last'
  return merged
}

function load(): AppData {
  try {
    const text = localStorage.getItem(KEY)
    if (!text) return createInitialData()
    return normalize(JSON.parse(text))
  } catch {
    return createInitialData()
  }
}

let state: AppData = load()
const listeners = new Set<() => void>()
let saveTimer: number | undefined

function persist() {
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch (e) {
      console.warn('保存に失敗しました', e)
    }
  }, 200)
}

// アプリを閉じる直前にも保存する
window.addEventListener('pagehide', () => {
  window.clearTimeout(saveTimer)
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* 何もしない */
  }
})

export function getState(): AppData {
  return state
}

/** 状態を変更する。recipe はコピーを書き換えて返す */
export function update(recipe: (draft: AppData) => void) {
  const next = structuredClone(state)
  recipe(next)
  state = next
  persist()
  listeners.forEach((l) => l())
}

export function replaceAll(data: AppData) {
  state = data
  persist()
  listeners.forEach((l) => l())
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore<T>(selector: (s: AppData) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state))
}

/** ブラウザに「このデータは消さないで」とお願いする（対応している場合） */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist()
  } catch {
    /* 何もしない */
  }
}
