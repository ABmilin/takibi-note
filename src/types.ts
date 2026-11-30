// アプリ全体で使うデータの型

export type ID = string
/** 'YYYY-MM-DD' 形式の日付（ローカル時刻） */
export type DateKey = string

/** 場所の id。'home'（家）と 'library'（図書館）は最初からある。ほかは自分で追加できる */
export type Place = string
/** タスクの場所：どこの場所でもできるとき */
export const ANY_PLACE = 'any'

export interface PlaceDef {
  id: Place
  name: string
  /** アイコンの名前（components/Icon.tsx） */
  icon: string
  /** 外の場所（ポモドーロとタスクの XP が 1.5倍） */
  outside: boolean
}
export type Weight = 'light' | 'heavy'
/** 1 = 低い, 2 = ふつう, 3 = 高い */
export type EnergyLevel = 1 | 2 | 3

export interface Category {
  id: ID
  name: string
  color: string
}

export type RepeatFreq = 'daily' | 'weekly' | 'monthly'
export interface RepeatRule {
  freq: RepeatFreq
  /** weekly のときの曜日（0=日曜 … 6=土曜） */
  weekdays?: number[]
  /** この日まで繰り返す（なければ無期限） */
  until?: DateKey
}

/** タスクの中の小さな手順（サブタスク） */
export interface TaskStep {
  id: ID
  text: string
  done: boolean
}

export interface Task {
  id: ID
  title: string
  categoryId: ID | null
  place: Place
  weight: Weight
  date: DateKey
  done: boolean
  doneAt?: string
  goalId: ID | null
  note: string
  /** 繰り返しタスクから作られたもの */
  seriesId?: ID
  /** 小さな手順（なくてもいい） */
  steps?: TaskStep[]
  createdAt: string
}

/** 繰り返しタスクのひな形 */
export interface TaskSeries {
  id: ID
  title: string
  categoryId: ID | null
  place: Place
  weight: Weight
  goalId: ID | null
  note: string
  startDate: DateKey
  rule: RepeatRule
  /** 小さな手順のひな形 */
  steps?: TaskStep[]
  /** ここまでの日付は実体のタスクを作成済み */
  generatedUntil: DateKey
}

export interface EventItem {
  id: ID
  title: string
  startDate: DateKey
  endDate: DateKey
  allDay: boolean
  startTime?: string // 'HH:MM'
  endTime?: string
  categoryId: ID | null
  note: string
  repeat?: RepeatRule
  /** 繰り返し予定のうち、表示しない日 */
  excludedDates?: DateKey[]
}

export interface Memo {
  id: ID
  date: DateKey
  text: string
  categoryId: ID | null
  createdAt: string
  updatedAt: string
}

export interface Goal {
  id: ID
  title: string
  deadline: DateKey
  categoryId: ID | null
  note: string
  createdAt: string
  achievedAt?: string
}

export interface PomodoroSession {
  id: ID
  start: string
  end: string
  minutes: number
  categoryId: ID | null
  taskId: ID | null
  place: Place
  interruptions: number
}

export interface XpEntry {
  at: string
  date: DateKey
  amount: number
  reason: string
}

export interface Constellation {
  id: ID
  name: string
  /** 星の番号の組（線でつなぐ2つの星） */
  edges: [number, number][]
  createdAt: string
}

export interface OutingStep {
  id: ID
  text: string
}

export interface ReadingItem {
  id: ID
  title: string
  note: string
  done: boolean
  createdAt: string
}

export interface SoundMix {
  fire: number
  meteor: number
  wind: number
  trees: number
  water: number
  rain: number
}

export interface SoundPreset {
  id: ID
  name: string
  mix: SoundMix
}

/** all = ふつうの表示, scene = 景色だけ */
export type ViewMode = 'all' | 'scene'
export type PanelId =
  | 'today'
  | 'timer'
  | 'todo'
  | 'calendar'
  | 'memo'
  | 'goal'
  | 'camp'
  | 'review'
  | 'settings'

/** real = 本物の天気（Open-Meteo から取る。使う人だけオンにする） */
export type WeatherMode = 'auto' | 'clear' | 'rain' | 'snow' | 'real'

/** 本物の天気：最後に取ってきた結果 */
export interface RealWeatherCache {
  /** 取ってきた時刻（ISO） */
  at: string
  /** どの都道府県の天気か */
  region: string
  /** 今の気温・今日の最高・最低（℃） */
  temp: number
  max: number
  min: number
  /** 天気の番号（WMO の天気コード） */
  code: number
}

/** 朝のおみくじの結果 */
export interface OmikujiResult {
  rank: string
  message: string
  meal: string
  item: string
  advice: string
  at: string
}

/** お客さんのおねがい */
export interface VisitorRequest {
  id: ID
  date: DateKey
  visitor: string
  /** 何をするか（pomo = ポモドーロ, task = タスク, heavy = 重いタスク, memo = メモ, habit = 習慣） */
  kind: 'pomo' | 'task' | 'heavy' | 'memo' | 'habit'
  target: number
  /** 1 = ゆるい, 2 = ふつう, 3 = ちょっとがんばる */
  tier: 1 | 2 | 3
  status: 'offered' | 'accepted' | 'done' | 'declined'
  doneAt?: string
  /** もらったおみやげ（落とし物の key） */
  reward?: string
}

export interface Settings {
  timer: {
    work: number
    shortBreak: number
    longBreak: number
    longEvery: number
  }
  clockStyle: 'digital' | 'analog'
  fontSize: 'small' | 'medium' | 'large'
  sound: {
    enabled: boolean
    master: number
    mix: SoundMix
    endSound: 'bell' | 'chime' | 'wood' | 'glass'
    ignoreSilentSwitch: boolean
    presets: SoundPreset[]
    /** 雨の日の雷の音 */
    thunder: boolean
  }
  motion: 'normal' | 'low'
  keepAwake: boolean
  /** 開いたときの表示 */
  startMode: 'last' | 'today' | 'timer' | 'calendar' | 'todo' | 'scene'
  bedtimeHour: number
  calendarFilters: CalendarFilters
  /** 天気：auto = ときどきランダムに雨（冬の夜は雪のことも）, clear = 晴れ, rain = 雨, snow = 雪 */
  weather: WeatherMode
  /** 本物の天気で使う都道府県（config/prefectures.ts の key） */
  region: string | null
  /** 誕生日（'MM-DD'） */
  birthday: string | null
  /** 焚き火とねこの名前 */
  names: { fire: string; cat: string }
  /** 炎の色 */
  fireColor: string
}

export interface Habit {
  id: ID
  title: string
  categoryId: ID | null
  /** やる曜日（0=日曜 … 6=土曜）。空なら毎日 */
  weekdays: number[]
  createdAt: string
}

export interface CalendarFilters {
  events: boolean
  todoOpen: boolean
  todoDone: boolean
  memos: boolean
  energy: boolean
  pomodoro: boolean
  goals: boolean
  habits: boolean
}

export interface GameState {
  placements: Record<string, { x: number; y: number }>
  constellations: Constellation[]
  badges: Record<string, string>
  /** その日に特別な流れ星をもう流したか */
  allDoneDates: DateKey[]
  outingDates: DateKey[]
  seenRare: Record<string, string>
  /** 遊びに来たお客さん（図鑑） */
  visitors: Record<string, { count: number; first: string; last: string }>
  /** 食べたキャンプ飯（図鑑） */
  meals: Record<string, { count: number; first: string }>
  /** その日のキャンプ飯 */
  mealDates: Record<DateKey, string>
  /** マシュマロの焼け具合の記録 */
  marshmallows: Record<string, number>
  /** 流れ星へのお願いごと */
  wishes: { id: ID; date: DateKey; text: string; doneAt?: string }[]
  /** お客さんの落とし物（図鑑） */
  finds: Record<string, { count: number; first: string }>
  /** まだ拾っていない落とし物 */
  drop: { key: string; x: number; y: number; date: DateKey } | null
  /** 釣った魚（図鑑）：回数と最大サイズ（cm） */
  fish: Record<string, { count: number; max: number }>
  /** お客さんが来た日（焚き火日記で使う） */
  visitLog: { date: DateKey; key: string }[]
  /** 焚き火日記で、もう花火を上げたゴール */
  fireworksShown: ID[]
  /** 朝のおみくじ（日付ごと） */
  omikuji: Record<DateKey, OmikujiResult>
  /** お客さんのおねがい（最近のものだけ残す） */
  requests: VisitorRequest[]
  /** いろいろな回数（burns = 燃やした回数, rainFish = 雨の日に釣った回数, requests = かなえたおねがいの数） */
  counters: Record<string, number>
}

export interface TimerState {
  phase: 'idle' | 'work' | 'short' | 'long'
  /** 終わる時刻（ミリ秒）。一時停止中は null */
  endAt: number | null
  /** 一時停止中の残りミリ秒 */
  pausedRemaining: number | null
  startedAt: number | null
  completedWorkCount: number
  taskId: ID | null
  categoryId: ID | null
  place: Place
  interruptions: number
  /** 休憩中に焼いているマシュマロの結果（休憩の最初に決まる） */
  marshmallow?: string | null
}

export interface AppData {
  version: 1
  categories: Category[]
  tasks: Task[]
  taskSeries: TaskSeries[]
  events: EventItem[]
  memos: Memo[]
  goals: Goal[]
  habits: Habit[]
  /** 習慣ごとの、やった日 */
  habitLog: Record<ID, DateKey[]>
  energy: Record<DateKey, EnergyLevel>
  pomodoros: PomodoroSession[]
  xp: XpEntry[]
  game: GameState
  outingSteps: OutingStep[]
  reading: ReadingItem[]
  /** 場所の一覧（並んでいる順に表示する） */
  places: PlaceDef[]
  settings: Settings
  timer: TimerState
  ui: {
    lastMode: ViewMode
    lastPanel: PanelId
    place: Place
    onboarded: boolean
    lastBackupAt: string | null
    backupReminderDismissedAt: string | null
    lastLookbackDate: DateKey | null
    lastBedtimeDate: DateKey | null
    /** パネルを広げて表示しているか */
    expanded: boolean
    /** もう見た「1年のまとめ」の年 */
    yearSummarySeen: string | null
    /** 本物の天気の、最後に取ってきた結果 */
    weatherCache: RealWeatherCache | null
    /** 寝る前に決めた「明日の最初の1つ」（date の日の朝に出す） */
    firstOne: { date: DateKey; taskId: ID } | null
    /** おはようの演出をした日 */
    lastMorningDate: DateKey | null
    /** 最後にいた「外の場所」（出かける準備のあとにこの場所にする） */
    lastOutside: Place | null
  }
}
