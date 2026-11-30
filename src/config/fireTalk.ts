// ============================================================
// 焚き火のセリフ
// レベル（仲の良さ）で話し方が変わる。状況や記録の数字に合わせたひとことも言う。
// ここに行を足せば、セリフを増やせる。
// ============================================================
import { pick } from '../lib/random'

export interface TalkContext {
  level: number
  hour: number
  rain: boolean
  /** 雪が降っているか */
  snow: boolean
  /** 本物の天気の、今の気温（オフのときは null） */
  temp: number | null
  day: boolean
  event: string | null
  energy: 1 | 2 | 3 | undefined
  library: boolean
  /** 図書館以外の外の場所にいる */
  outside: boolean
  onBreak: boolean
  /** 今日くべた薪（ポモドーロ）の数 */
  logsToday: number
  /** 今週のポモドーロの数 */
  pomosWeek: number
  /** 連続記録の日数 */
  streak: number
  /** 今日のキャンプ飯 */
  meal: string | null
  /** 今いるお客さん */
  visitor: string | null
  /** ねこの名前（なければ「ねこ」） */
  cat: string
  /** 今日まだ終わっていないToDoの数 */
  openTasks: number
}

/** レベルごとの「ふだんのひとこと」 */
const TIER: Record<1 | 2 | 3 | 4, string[]> = {
  // Lv1〜10：出会ったばかり。少し遠慮がち
  1: [
    'えっと…はじめまして、かな',
    'ぼく、焚き火です。よろしく',
    '薪、ありがとう…ございます',
    'まだ小さいけど、がんばって燃えるね',
    'ここ、いい場所だね',
    'そっちは寒くない？',
    'ぼくのこと、ときどき見てくれたらうれしい',
    'ぱちっ。…あ、今のはくしゃみじゃないよ',
    '夜って、ちょっと緊張するね',
    'なにか手伝えることある？燃えることしかできないけど',
    'きみの名前、聞いてもいい？…いや、やっぱりいいや',
    '星、たくさん出てきたね',
  ],
  // Lv11〜30：なじんできた。ふつうの会話
  2: [
    'いい夜だね',
    '薪、もう1本いる？',
    'ちょっとあったまっていきなよ',
    '火の番はまかせて',
    'ゆっくりでいいよ',
    'けむりがそっちに行ったらごめん',
    'のんびりいこう',
    'ふー、いい燃え具合',
    'さっきの流れ星、見た？',
    '今日はどんな日だった？',
    '湿った薪だけは勘弁してね',
    '火の粉、きれいでしょ',
    'ぼくは燃えてるだけだけど、楽しいよ',
    'マシュマロの焼き加減なら、ちょっと自信ある',
    '作業、ちょっとずつ進んでるね',
    'ぼくの得意なこと？あったかいこと',
    '星座、増えてきたね',
    '今夜はよく燃える気がする',
  ],
  // Lv31〜50：仲良し。冗談が増える
  3: [
    'ねえ、ぼくって何度くらいあると思う？…秘密',
    '薪の味？うーん、カシの木がいちばんかな',
    'たまには、ぼくもマシュマロ食べてみたい',
    'ぼくがいるから、虫よけはばっちり',
    '消えないでって思ってくれてる？ありがと',
    '火事にはならないよ。ぼく、プロだから',
    'きみの集中してる顔、けっこう好き',
    '今日のぼく、いつもより赤くない？',
    'ぼく、焚き火界ではちょっと有名なんだ。うそだけど',
    'あくびした？ぼくもつられそう',
    'がんばりすぎてない？ほどほどがいちばん',
    'このキャンプ、だいぶにぎやかになったね',
    'ここで一緒に過ごす夜、けっこう好きだよ',
    'ぼくのパチパチ、BGMにしていいよ',
  ],
  // Lv51〜：古い友だち。思い出話
  4: [
    '最初のころ、薪1本でも大喜びしてたよね、ぼく',
    'このテントも、ずいぶん見慣れたね',
    'いろんな夜があったね',
    'はじめて流れ星を見た日、覚えてる？',
    'きみがいない日は、ちょっとだけ小さくなってたんだ',
    '最初は道具なんて何もなかったのにね',
    'ぼくたち、けっこう長いつきあいだね',
    'これからも、ここで待ってるよ',
    'きみの「ひと区切り」の顔、もうすっかりわかる',
    'ねこもすっかりここの住人だね',
    '雨の日も晴れの日も、いっしょだったね',
    'ありがとね。いつも来てくれて',
  ],
}

const SITUATION = {
  late: ['夜ふかしさんだね', 'そろそろ寝てもいいんだよ', 'ふくろうも起きてる時間だ', '明日の自分にもやさしくね', '夜は長いけど、睡眠も大事だよ'],
  morning: ['おはよう。朝の火もいいでしょ', '朝のうちに1つできたら、えらすぎる', 'まだ眠い？ぼくも', '朝ごはん食べた？'],
  day: ['昼の焚き火も悪くないでしょ', 'お日さまにはかなわないなあ', 'いい天気だね', '昼間のぼく、ちょっと地味でしょ'],
  dusk: ['夕焼け、きれいだね', 'そろそろぼくの出番かな'],
  rain: ['雨だね。ぼく、ちょっとがんばる', '雨の音、落ち着くよね', 'テントがあってよかった', 'しめっぽいのは苦手だけど、平気', '雨の日は、ゆっくりやろう'],
  tired: ['今日は1つできたら十分だよ', '無理しないでね', 'ぼくもたまに小さくなる日がある', '休むのも立派な予定だよ'],
  energetic: ['今日は元気そうだね', 'その調子、その調子'],
  library: ['図書館、えらいね', '外の空気、どうだった？', '図書館の机、集中できるよね'],
  onBreak: ['マシュマロ、焦がさないようにね', 'お湯がわいたよ', '休むのも作業のうち', '肩、まわしておこう', '川で釣りでもする？', '水、飲んでおこう'],
  birthday: ['誕生日おめでとう！', '今日は主役だね', 'ろうそくの代わりに、ぼくが燃えるよ'],
  christmas: ['メリークリスマス', 'サンタ、ここにも来るかな', '木の飾り、似合ってるね'],
  newyear: ['あけましておめでとう', '今年もよろしくね', 'ことしもいっぱい薪をくべてね'],
  tanabata: ['今日は星に願う日だよ', '天の川、見えるかな', '短冊、書いた？'],
  halloween: ['かぼちゃのランタン、似合ってる？', 'お菓子、持ってない？', 'ぼくもおばけっぽく揺れてみる'],
  tsukimi: ['お月見だんご、おいしそう', '月がきれいだね', 'うさぎ、月にいるかな'],
}

const AFTER_WORK = [
  '薪ありがとう、あったかい',
  'ひと区切り、おつかれさま',
  'いい集中だったね',
  'ちょっと休もう',
  'ぼく、ひとまわり大きくなったよ',
  'おいしい薪だった',
  'その調子',
]

const TAPPED = ['わっ', 'くすぐったい', 'つつかないで〜', 'ぱちぱち', 'はいはい、燃えてるよ', '火の粉サービス', 'あちち、気をつけてね', 'なになに？', 'ふふ', 'いまの、ちょっとびっくりした']

const VISITOR_LINE: Record<string, string[]> = {
  tanuki: ['たぬき、また来てる', 'たぬき、あったまりに来たんだね', 'たぬきって、意外と静かだよね'],
  rabbit: ['うさぎだ。驚かさないようにね', 'うさぎ、すぐ行っちゃうかな'],
  hedgehog: ['はりねずみ、ぼくの近くは熱いよ', 'まるまってる。かわいい'],
  fox: ['きつねが見てる', 'きつね、こっち来ないかな'],
  owl: ['ふくろうが見てるね', 'ほーう、だって'],
  deer: ['しかだ…！めずらしい', 'しか、静かに見てよう'],
}

/** 数字を使ったひとこと（条件に合うものだけ） */
function statLines(c: TalkContext): string[] {
  const out: string[] = []
  if (c.logsToday >= 1) out.push(`今日はもう${c.logsToday}本くべてくれたね`)
  if (c.logsToday >= 4) out.push(`今日${c.logsToday}本目。ぼく、ぽかぽか`)
  if (c.pomosWeek >= 5) out.push(`今週は${c.pomosWeek}回。すごいじゃん`)
  if (c.streak >= 3) out.push(`${c.streak}日つづいてるね`)
  if (c.streak >= 7) out.push(`${c.streak}日連続だって。ぼくも燃え続けるよ`)
  if (c.meal) out.push(`今日の${c.meal}、おいしかった？`)
  if (c.openTasks === 1) out.push('あと1つだね')
  if (c.openTasks === 0 && c.logsToday > 0) out.push('今日のToDo、ぜんぶ終わったんだね')
  return out
}

function tierOf(level: number): 1 | 2 | 3 | 4 {
  return level <= 10 ? 1 : level <= 30 ? 2 : level <= 50 ? 3 : 4
}

/** 図書館以外の、外の場所にいるとき */
const OUTSIDE_LINE = ['外の空気、どうだった？', 'いつもと違う場所、新鮮だね', 'おでかけ先でもがんばってて、えらい', '外でも、ぼくはここで燃えてるよ']

/** 本物の天気（気温）や雪に合わせたひとこと */
const WEATHER_LINE = {
  cold: ['今日は冷えるね。もっと火に近づいて', '手、かじかんでない？', 'あったかい飲み物でもどう？', '外は寒いけど、ここはあったかいよ', '寒い日は、薪がよく燃える気がする'],
  freezing: ['氷点下だって。薪、多めにくべるね', '息が白いね。今日は無理しないで', 'こんな日は、火のそばがいちばん'],
  hot: ['暑い日は、ぼくも少し控えめに燃えるね', '水分、ちゃんととってね', '夜になったら、少し涼しくなるかな', '暑いから、休憩は長めでもいいよ'],
  snow: ['雪、静かだね', 'しんしん降ってる。音が吸いこまれていくみたい', '雪の日の焚き火は、いつもよりあったかく見える'],
}

/** ふだんのひとこと：レベルのセリフ ＋ 状況 ＋ 数字 から選ぶ */
export function idleLine(c: TalkContext): string {
  const pool: string[] = []
  const tier = tierOf(c.level)
  pool.push(...TIER[tier], ...TIER[tier])
  if (tier > 1) pool.push(...TIER[(tier - 1) as 1 | 2 | 3])
  if (c.hour < 5) pool.push(...SITUATION.late, ...SITUATION.late)
  if (c.hour >= 5 && c.hour < 10) pool.push(...SITUATION.morning)
  if (c.day) pool.push(...SITUATION.day)
  if (c.hour >= 16 && c.hour < 19) pool.push(...SITUATION.dusk)
  if (c.rain) pool.push(...SITUATION.rain, ...SITUATION.rain)
  if (c.snow) pool.push(...WEATHER_LINE.snow, ...WEATHER_LINE.snow)
  if (c.temp !== null && c.temp <= 0) pool.push(...WEATHER_LINE.freezing, ...WEATHER_LINE.freezing)
  if (c.temp !== null && c.temp <= 7) pool.push(...WEATHER_LINE.cold, ...WEATHER_LINE.cold)
  if (c.temp !== null && c.temp >= 28) pool.push(...WEATHER_LINE.hot, ...WEATHER_LINE.hot)
  if (c.energy === 1) pool.push(...SITUATION.tired, ...SITUATION.tired)
  if (c.energy === 3) pool.push(...SITUATION.energetic)
  if (c.library) pool.push(...SITUATION.library)
  if (c.outside) pool.push(...OUTSIDE_LINE)
  if (c.onBreak) pool.push(...SITUATION.onBreak, ...SITUATION.onBreak)
  if (c.event && c.event in SITUATION) for (let i = 0; i < 3; i++) pool.push(...SITUATION[c.event as keyof typeof SITUATION])
  if (c.visitor && VISITOR_LINE[c.visitor]) pool.push(...VISITOR_LINE[c.visitor])
  const st = statLines(c)
  pool.push(...st, ...st)
  return pick(pool)
}

export const afterWorkLine = () => pick(AFTER_WORK)
export const tappedLine = () => pick(TAPPED)
export const fishLaterLine = () => pick(['釣りは休憩のときにね', '今は作業の時間だよ。釣りは休憩で'])
export const birthdayLine = () => pick(SITUATION.birthday)
export const visitorArriveLine = (key: string) => pick(VISITOR_LINE[key] ?? ['お客さんだ'])

/** 景色が増えたとき */
export function unlockLine(name: string): string {
  if (name.includes('ねこ')) return pick(['ねこが来たよ！', 'あ、ねこ。ここが気に入ったみたい'])
  if (name.includes('星座')) return '星座が作れるようになったよ'
  if (name.includes('星が')) return pick(['星が増えたね', '空がにぎやかになってきた'])
  if (name.includes('流れ星')) return '流れ星、増えた気がする'
  return pick([`${name}、いいね`, `${name}が来た！`, `${name}、似合ってる`])
}

export const levelUpLine = (level: number) => pick([`Lv.${level}だって。ぼくもうれしい`, `Lv.${level}、おめでとう`, `またひとつ、仲良くなれたね（Lv.${level}）`])
export const goalLine = (title: string) => pick([`「${title}」達成！花火あげるね`, `「${title}」やったね！`])
export const wishLine = () => pick(['お願い、叶ったんだね！', 'やっぱり流れ星はすごい'])

// ---------------- 燃やしたいことを燃やす ----------------
/** 燃やしたあとのひとこと（書いた内容は見ないし、どこにも残さない） */
export const burnLine = () =>
  pick([
    'よし、燃えた',
    'ぱちぱち。ちゃんと燃えたよ',
    '煙になって、空にのぼっていったね',
    '少し軽くなった？',
    'それ、もうここにはないよ',
    'あったかくなった。ありがとう',
    'ちょっと辛口だったね（パチッ）',
    '読んでないよ。燃やしただけ',
    'また燃やしたくなったら、いつでもどうぞ',
    'よく燃える紙だった',
  ])

// ---------------- 朝のおみくじ ----------------
export function omikujiLine(rank: string): string {
  if (rank === '大吉') return pick(['大吉！今日はぼくも絶好調', '大吉だって。すごい朝だ'])
  if (rank === '凶') return pick(['凶かぁ。でも早起きした時点で勝ちだよ', '凶でも大丈夫。ぼくがついてる'])
  return pick(['早起きのごほうびだね', 'いい朝。今日もよろしく', 'おみくじ、どうだった？'])
}

// ---------------- お客さんのおねがい ----------------
export const requestOfferLine = (name: string) => pick([`${name}、何かお願いがあるみたい`, `${name}がもじもじしてる。お願いかな？`])
export const requestDoneLine = (name: string) => pick([`${name}、すごくうれしそう`, `${name}のお願い、かなえたね`, `${name}がおみやげを置いていったよ`])

// ---------------- 天気 ----------------
export const rainbowLine = () => pick(['虹だ！', '雨上がりの虹、いいね'])
export const snowLine = () => pick(['雪だ。火のそばにおいで', 'しんしん降ってるね'])

// ---------------- おはよう ----------------
export function morningLine(first: string | null): string {
  if (first) return pick([`おはよう。今日の最初の1つは「${first}」だよ`, `おはよう！昨日のきみが「${first}」からって言ってたよ`, `朝だ。まずは「${first}」から、だったね`])
  return pick(['おはよう。今日もよろしくね', 'おはよう！火、つけといたよ', '朝だね。ゆっくりでいいよ'])
}

// ---------------- 1年のまとめ ----------------
export const yearLine = () => pick(['今年もいっぱい薪をくべてくれたね', 'また来年も、ここで待ってるよ', '1年、おつかれさま'])
