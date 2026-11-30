// 本物の天気（Open-Meteo）
// ・使う人が設定でオンにしたときだけ動く
// ・送るのは「選んだ都道府県の位置（だいたい）」だけ。ToDo やメモなどは一切送らない
// ・APIキーは使わない（Open-Meteo は、お金を取らない使い方ならキーなしで使える）
// ・取ってきた結果はこの端末にだけ保存する。3時間より古くなったら使わない
// 天気データ：Open-Meteo.com（CC BY 4.0）
import type { AppData, RealWeatherCache } from '../types'
import { prefectureOf } from '../config/prefectures'
import { foggy, weatherAt, type Weather } from './sky'

const API = 'https://api.open-meteo.com/v1/forecast'
/** 取りに行く間隔：1時間に1回 */
export const FETCH_EVERY_MS = 60 * 60 * 1000
/** これより古い結果は使わない（電波がないときなど） */
export const STALE_MS = 3 * 60 * 60 * 1000

/** 天気の番号（WMO の天気コード）を、景色の天気に直す */
export function fromCode(code: number): { weather: Weather | 'cloudy'; fog: boolean; storm: boolean } {
  if (code === 45 || code === 48) return { weather: 'cloudy', fog: true, storm: false }
  if (code >= 95) return { weather: 'rain', fog: false, storm: true }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { weather: 'snow', fog: false, storm: false }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { weather: 'rain', fog: false, storm: false }
  if (code === 3) return { weather: 'cloudy', fog: false, storm: false }
  return { weather: 'clear', fog: false, storm: false }
}

/** 天気の番号の、日本語の名前 */
export function codeLabel(code: number): string {
  if (code === 0) return '快晴'
  if (code === 1 || code === 2) return '晴れ'
  if (code === 3) return 'くもり'
  if (code === 45 || code === 48) return '霧'
  if (code >= 51 && code <= 57) return '霧雨'
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return '雨'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '雪'
  if (code >= 95) return '雷雨'
  return ''
}

/** 使える（新しい）本物の天気。オフのとき・古いとき・場所が変わったときは null */
export function freshReal(d: AppData, now = Date.now()): RealWeatherCache | null {
  const c = d.ui.weatherCache
  if (d.settings.weather !== 'real' || !c || c.region !== d.settings.region) return null
  return now - Date.parse(c.at) < STALE_MS ? c : null
}

/** 今の景色の天気（本物の天気がオンで、新しい結果があればそれを使う。なければ天気まかせ） */
export function currentWeather(d: AppData, date = new Date()): { weather: Weather | 'cloudy'; fog: boolean; storm: boolean; real: RealWeatherCache | null } {
  const real = freshReal(d, date.getTime())
  if (real) return { ...fromCode(real.code), real }
  return { weather: weatherAt(date, d.settings.weather), fog: foggy(date, d.settings.weather), storm: false, real: null }
}

/** 数字かどうかを確かめる（変なデータが来ても壊れないように） */
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** Open-Meteo から天気を取ってくる。失敗したら null */
export async function fetchRealWeather(region: string): Promise<RealWeatherCache | null> {
  const pref = prefectureOf(region)
  if (!pref) return null
  const q = new URLSearchParams({
    latitude: pref.lat.toFixed(2),
    longitude: pref.lon.toFixed(2),
    current: 'temperature_2m,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min',
    timezone: 'Asia/Tokyo',
    forecast_days: '1',
  })
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), 10000)
  try {
    const res = await fetch(`${API}?${q}`, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
    if (!res.ok) return null
    const j = (await res.json()) as { current?: Record<string, unknown>; daily?: Record<string, unknown[]> }
    const temp = num(j.current?.temperature_2m)
    const code = num(j.current?.weather_code)
    const max = num(j.daily?.temperature_2m_max?.[0])
    const min = num(j.daily?.temperature_2m_min?.[0])
    if (temp === null || code === null || max === null || min === null) return null
    return { at: new Date().toISOString(), region, temp, max, min, code: Math.round(code) }
  } catch {
    return null
  } finally {
    window.clearTimeout(timer)
  }
}
