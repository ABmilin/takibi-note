// 月の満ち欠け・流星群・季節の計算（ネットにはつながず、日付だけで計算する）

/** 月の満ち欠けの周期（朔望月）[日] */
const SYNODIC_MONTH = 29.530588853
/** 基準にする新月の時刻：2000年1月6日 18:14 (UTC) */
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)

/** 月齢（新月からの日数, 0〜29.5） */
export function moonAge(date: Date): number {
  const days = (date.getTime() - KNOWN_NEW_MOON) / 86400000
  const age = days % SYNODIC_MONTH
  return age < 0 ? age + SYNODIC_MONTH : age
}

/** 位相（0=新月, 0.5=満月, 1=次の新月） */
export function moonPhase(date: Date): number {
  return moonAge(date) / SYNODIC_MONTH
}

/** 光って見える割合（0〜1） */
export function moonIllumination(date: Date): number {
  return (1 - Math.cos(2 * Math.PI * moonPhase(date))) / 2
}

export function moonPhaseName(date: Date): string {
  const a = moonAge(date)
  if (a < 1.5 || a > 28) return '新月'
  if (a < 6.5) return '三日月'
  if (a < 8.5) return '上弦の月'
  if (a < 13.5) return '十三夜'
  if (a < 16.5) return '満月'
  if (a < 21.5) return '寝待月'
  if (a < 23.5) return '下弦の月'
  return '有明月'
}

/** 毎年見られる主な流星群（おおよその活動期間と極大日） */
export const METEOR_SHOWERS = [
  { name: 'しぶんぎ座流星群', from: [12, 28], to: [1, 12], peak: [1, 4] },
  { name: 'こと座流星群', from: [4, 14], to: [4, 30], peak: [4, 22] },
  { name: 'みずがめ座η流星群', from: [4, 19], to: [5, 28], peak: [5, 6] },
  { name: 'ペルセウス座流星群', from: [7, 17], to: [8, 24], peak: [8, 13] },
  { name: 'オリオン座流星群', from: [10, 2], to: [11, 7], peak: [10, 21] },
  { name: 'しし座流星群', from: [11, 6], to: [11, 30], peak: [11, 17] },
  { name: 'ふたご座流星群', from: [12, 4], to: [12, 20], peak: [12, 14] },
] as const

const md = (m: number, d: number) => m * 100 + d

function inRange(cur: number, from: number, to: number) {
  return from <= to ? cur >= from && cur <= to : cur >= from || cur <= to
}

/** その日の流星群と、流れ星の増え方（1 = ふだん通り） */
export function meteorShowerToday(date: Date): { name: string; factor: number } | null {
  const cur = md(date.getMonth() + 1, date.getDate())
  for (const s of METEOR_SHOWERS) {
    if (!inRange(cur, md(s.from[0], s.from[1]), md(s.to[0], s.to[1]))) continue
    const peak = new Date(date.getFullYear(), s.peak[0] - 1, s.peak[1])
    const dist = Math.abs((date.getTime() - peak.getTime()) / 86400000)
    const near = Math.min(dist, Math.abs(dist - 365))
    return { name: s.name, factor: near <= 2 ? 3 : 1.6 }
  }
  return null
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

export function seasonOf(date: Date): Season {
  const m = date.getMonth() + 1
  if (m >= 3 && m <= 5) return 'spring'
  if (m >= 6 && m <= 8) return 'summer'
  if (m >= 9 && m <= 11) return 'autumn'
  return 'winter'
}

export const SEASON_LABEL: Record<Season, string> = {
  spring: '春（花びら）',
  summer: '夏（ホタル）',
  autumn: '秋（落ち葉）',
  winter: '冬（雪）',
}

// ---------------- 時間で変わる空 ----------------
/** 明るさ（0 = 夜, 1 = 昼）と、朝焼け・夕焼けの強さ（0〜1） */
export function daylight(date: Date): { light: number; glow: number; phase: 'night' | 'dawn' | 'day' | 'dusk' } {
  const h = date.getHours() + date.getMinutes() / 60
  const ramp = (a: number, b: number) => Math.min(1, Math.max(0, (h - a) / (b - a)))
  if (h >= 4.5 && h < 6.5) {
    const t = ramp(4.5, 6.5)
    return { light: t, glow: Math.sin(Math.PI * t), phase: 'dawn' }
  }
  if (h >= 6.5 && h < 16.5) return { light: 1, glow: 0, phase: 'day' }
  if (h >= 16.5 && h < 19.5) {
    const t = ramp(16.5, 19.5)
    return { light: 1 - t, glow: Math.sin(Math.PI * Math.min(1, t * 1.2)), phase: 'dusk' }
  }
  return { light: 0, glow: 0, phase: 'night' }
}

// ---------------- 天気 ----------------
function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0
  return h
}

/** 自動のとき：日付から決まる「雨の時間帯」。だいたい7日に1日くらい、その日の数時間だけ降る */
export function autoRain(date: Date): boolean {
  const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
  let x = hashStr(key)
  const r = () => {
    x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0
    x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296
  }
  if (r() > 0.15) return false
  const h = date.getHours() + date.getMinutes() / 60
  for (let i = 0; i < 2; i++) {
    const start = r() * 22
    const len = 1 + r() * 3
    if (h >= start && h < start + len) return true
  }
  return false
}

export type Weather = 'clear' | 'rain' | 'snow'

/** 日付から決まる 0〜1 の数（同じ日・同じ名前なら、いつも同じ数になる） */
function dayRandom(date: Date, salt: string): number {
  return hashStr(`${salt}-${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`) / 4294967296
}

/**
 * 今の天気。
 * auto のときは「雨の時間帯」に雨が降る。冬の夜（17時〜翌7時）は、日によって雨の代わりに雪になる。
 */
export function weatherAt(date: Date, mode: 'auto' | 'clear' | 'rain' | 'snow' | 'real'): Weather {
  if (mode === 'snow') return 'snow'
  if (mode === 'rain') return 'rain'
  if (mode === 'clear') return 'clear'
  if (!autoRain(date)) return 'clear'
  const h = date.getHours()
  const winterNight = seasonOf(date) === 'winter' && (h >= 17 || h < 7)
  return winterNight && dayRandom(date, 'snow') < 0.6 ? 'snow' : 'rain'
}

export function isRaining(date: Date, mode: 'auto' | 'clear' | 'rain' | 'snow' | 'real'): boolean {
  return weatherAt(date, mode) === 'rain'
}

/** 朝もや：天気まかせのとき、3日に1日くらい、朝5時〜8時半に出る（雨や雪の日は出ない） */
export function foggy(date: Date, mode: 'auto' | 'clear' | 'rain' | 'snow' | 'real'): boolean {
  if (mode !== 'auto' && mode !== 'real') return false
  const h = date.getHours() + date.getMinutes() / 60
  if (h < 5 || h >= 8.5) return false
  return weatherAt(date, mode) === 'clear' && dayRandom(date, 'fog') < 0.33
}

// ---------------- 季節のイベント ----------------
export type SeasonEvent = 'birthday' | 'christmas' | 'newyear' | 'tanabata' | 'halloween' | 'tsukimi' | null

export const EVENT_LABEL: Record<Exclude<SeasonEvent, null>, string> = {
  birthday: '誕生日',
  christmas: 'クリスマス',
  newyear: 'お正月',
  tanabata: '七夕',
  halloween: 'ハロウィン',
  tsukimi: 'お月見',
}

export function seasonEvent(date: Date, birthday: string | null): SeasonEvent {
  const m = date.getMonth() + 1
  const d = date.getDate()
  const mmdd = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  if (birthday && birthday === mmdd) return 'birthday'
  if (m === 12 && d >= 18 && d <= 25) return 'christmas'
  if ((m === 12 && d === 31) || (m === 1 && d <= 7)) return 'newyear'
  if (m === 7 && d <= 7) return 'tanabata'
  if (m === 10 && d >= 24) return 'halloween'
  if (m === 9 && d >= 10 && d <= 25) return 'tsukimi'
  return null
}
