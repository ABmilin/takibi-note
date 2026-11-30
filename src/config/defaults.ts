import type { AppData, PlaceDef, Settings } from '../types'
import { newId } from '../lib/date'

/** 種類の色の候補（落ち着いた色だけにしている） */
export const PALETTE = [
  '#e08a4f', // 焚き火のオレンジ
  '#d26a5c', // 熾火の赤
  '#d9b45a', // ランタンの黄
  '#c9c27a', // 枯れ草
  '#8fb573', // 森の緑
  '#5f9b6e', // 深い森
  '#5fa8a0', // 川の青緑
  '#6fb0cf', // 朝の空
  '#6f93cf', // 夜空の青
  '#8a8fd6', // 星の青紫
  '#9c86c9', // 夕暮れの紫
  '#c97a8f', // 野の花
  '#d99ab8', // 桜
  '#a3927c', // 土・木
  '#8b8a99', // 石
]

/** 最初からある場所（id は変えない。今までの記録がこの id を使っているため） */
export const DEFAULT_PLACES: PlaceDef[] = [
  { id: 'home', name: '家', icon: 'home', outside: false },
  { id: 'library', name: '図書館', icon: 'library', outside: true },
]

export const DEFAULT_SETTINGS: Settings = {
  timer: { work: 25, shortBreak: 5, longBreak: 15, longEvery: 4 },
  clockStyle: 'digital',
  fontSize: 'medium',
  sound: {
    enabled: false,
    master: 60,
    mix: { fire: 80, meteor: 50, wind: 30, trees: 35, water: 35, rain: 60 },
    endSound: 'bell',
    ignoreSilentSwitch: false,
    presets: [],
    thunder: true,
  },
  motion: 'normal',
  keepAwake: true,
  startMode: 'last',
  bedtimeHour: 22,
  calendarFilters: {
    events: true,
    todoOpen: true,
    todoDone: true,
    memos: true,
    energy: true,
    pomodoro: true,
    goals: true,
    habits: true,
  },
  weather: 'auto',
  region: null,
  birthday: null,
  names: { fire: '', cat: '' },
  fireColor: 'normal',
}

export function createInitialData(): AppData {
  return {
    version: 1,
    categories: [
      { id: newId(), name: '卒論', color: PALETTE[0] },
      { id: newId(), name: 'ゼミ', color: PALETTE[4] },
      { id: newId(), name: 'バイト', color: PALETTE[2] },
      { id: newId(), name: '生活', color: PALETTE[6] },
    ],
    tasks: [],
    taskSeries: [],
    events: [],
    memos: [],
    goals: [],
    habits: [],
    habitLog: {},
    energy: {},
    pomodoros: [],
    xp: [],
    game: {
      placements: {},
      constellations: [],
      badges: {},
      allDoneDates: [],
      outingDates: [],
      seenRare: {},
      visitors: {},
      meals: {},
      mealDates: {},
      marshmallows: {},
      wishes: [],
      finds: {},
      drop: null,
      fish: {},
      visitLog: [],
      fireworksShown: [],
      omikuji: {},
      requests: [],
      counters: {},
    },
    outingSteps: [
      { id: newId(), text: '顔を洗う' },
      { id: newId(), text: '着替える' },
      { id: newId(), text: 'PCと充電器をバッグに入れる' },
      { id: newId(), text: '玄関を出る' },
    ],
    reading: [],
    places: structuredClone(DEFAULT_PLACES),
    settings: structuredClone(DEFAULT_SETTINGS),
    timer: {
      phase: 'idle',
      endAt: null,
      pausedRemaining: null,
      startedAt: null,
      completedWorkCount: 0,
      taskId: null,
      categoryId: null,
      place: 'home',
      interruptions: 0,
    },
    ui: {
      lastMode: 'all',
      lastPanel: 'today',
      place: 'home',
      onboarded: false,
      lastBackupAt: null,
      backupReminderDismissedAt: null,
      lastLookbackDate: null,
      lastBedtimeDate: null,
      expanded: false,
      yearSummarySeen: null,
      weatherCache: null,
      firstOne: null,
      lastMorningDate: null,
      lastOutside: null,
    },
  }
}
