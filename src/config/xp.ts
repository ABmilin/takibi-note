// ============================================================
// 経験値（XP）の設定
// ここの数字を変えると、XPの入り方や景色が育つペースを調整できる。
// 計算はすべてこのファイルとアプリのコードの中で行う。
// アプリの「キャンプ」→「XPの表」で、計算結果を一覧で確認できる。
// ============================================================

/** 1回ごとに入るXP */
export const XP = {
  /** ポモドーロ1回（作業25分あたり。時間を変えたら比例する） */
  pomodoroPer25min: 10,
  taskLight: 5,
  taskHeavy: 15,
  /** メモ1つ（XPが入るのは1日 memoDailyLimit 個まで） */
  memo: 2,
  memoDailyLimit: 5,
  /** 習慣を1つチェックしたとき */
  habit: 3,
  /** その日のToDoを全部終えたとき */
  allDoneBonus: 10,
  /** 出かけるまでのステップを全部終えたとき（1日1回） */
  outing: 10,
  /** 図書館で作業したときの倍率（ポモドーロとタスク） */
  libraryMultiplier: 1.5,
  /** 元気度が「低い」日のタスクの倍率 */
  tiredMultiplier: 1.5,
} as const

/** 「ふつうの1日」の想定。ここから1日に入るXPの目安を計算する */
export const TYPICAL_DAY = {
  pomodoros: 3,
  lightTasks: 2,
  heavyTasks: 1,
  memos: 1,
} as const

/** 1日に入るXPの目安（TYPICAL_DAY から計算） */
export const XP_PER_DAY_ESTIMATE =
  TYPICAL_DAY.pomodoros * XP.pomodoroPer25min +
  TYPICAL_DAY.lightTasks * XP.taskLight +
  TYPICAL_DAY.heavyTasks * XP.taskHeavy +
  TYPICAL_DAY.memos * XP.memo

/** 景色が増えるペース：最初は2日に1個、最後は3日に1個 */
export const DAYS_PER_UNLOCK_FIRST = 2
export const DAYS_PER_UNLOCK_LAST = 3
/** 全部そろうまでの目標日数（約半年） */
export const TARGET_DAYS = 182

/** 連続記録で使える「おやすみ券」の枚数（1週間あたり） */
export const REST_TICKETS_PER_WEEK = 2
