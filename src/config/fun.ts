// ============================================================
// 遊びの中身：焚き火のひとこと・お客さん・キャンプ飯・マシュマロ
// ここを書きかえると、セリフや料理を増やしたり変えたりできる。
// ============================================================
import type { Season } from '../lib/sky'

// 焚き火のセリフは fireTalk.ts にまとめています

// ---------------- お客さん ----------------
export interface VisitorDef {
  key: string
  name: string
  /** 図鑑の説明 */
  desc: string
  /** 来やすさ（大きいほどよく来る） */
  weight: number
  /** タップしたときのひとこと */
  says: string[]
}

export const VISITORS: VisitorDef[] = [
  { key: 'tanuki', name: 'たぬき', desc: '焚き火のにおいにつられて来る常連さん', weight: 30, says: ['ぽん', '……（じっと火を見ている）', 'いいにおいがしたので'] },
  { key: 'rabbit', name: 'うさぎ', desc: '耳をぴんと立てて、すぐどこかへ行く', weight: 25, says: ['（もぐもぐ）', 'ぴょん', '……'] },
  { key: 'hedgehog', name: 'はりねずみ', desc: '丸くなって暖をとるのが好き', weight: 18, says: ['（まるまった）', 'あったか〜い', 'ちくちくしてごめん'] },
  { key: 'fox', name: 'きつね', desc: '少し離れたところから様子を見ている', weight: 15, says: ['こーん', '……（しっぽをふった）', '何してるの？'] },
  { key: 'owl', name: 'ふくろう', desc: '木の上から、夜通し見守っている', weight: 15, says: ['ほう', 'ほーう、ほう', '夜はこれからだよ'] },
  { key: 'deer', name: 'しか', desc: '川べりにときどき現れる。めったに会えない', weight: 5, says: ['（ゆっくりこちらを見た）', '……', '（川の水を飲んでいる）'] },
]

// ---------------- マシュマロ ----------------
export const MARSHMALLOWS = [
  { key: 'perfect', name: 'ちょうどいい焼き加減', weight: 45, color: '#e8b170' },
  { key: 'golden', name: 'こんがりきつね色', weight: 22, color: '#d08a45' },
  { key: 'raw', name: 'まだ生焼け', weight: 12, color: '#f2ead8' },
  { key: 'burnt', name: '黒こげ', weight: 12, color: '#3a2a22' },
  { key: 'dropped', name: '火の中に落とした', weight: 6, color: '#6b4a35' },
  { key: 'legend', name: '伝説の黄金マシュマロ', weight: 3, color: '#f5cf6a' },
] as const

// ---------------- キャンプ飯 ----------------
export type MealRarity = 'common' | 'uncommon' | 'rare' | 'legend'
export interface Meal {
  name: string
  group: string
  rarity: MealRarity
  /** この季節だけ出る（なければ一年中） */
  season?: Season
  /** 誕生日だけに出る */
  birthdayOnly?: boolean
}

export const RARITY_WEIGHT: Record<MealRarity, number> = { common: 10, uncommon: 5, rare: 2, legend: 0.4 }
export const RARITY_LABEL: Record<MealRarity, string> = { common: '', uncommon: '★', rare: '★★', legend: '★★★' }

const m = (group: string, rarity: MealRarity, names: string[], season?: Season): Meal[] => names.map((name) => ({ name, group, rarity, season }))

export const MEALS: Meal[] = [
  // ごはんもの
  ...m('ごはん', 'common', ['カレーライス', '焼きおにぎり', 'おにぎり（梅）', 'おにぎり（鮭）', '飯ごう炊きの白ごはん', '卵かけごはん', 'ふりかけごはん']),
  ...m('ごはん', 'uncommon', ['キーマカレー', 'ガパオライス', 'チャーハン', 'ビビンバ', '親子丼', '牛丼', 'オムライス', 'ハヤシライス', 'ロコモコ', '中華丼']),
  ...m('ごはん', 'rare', ['パエリア', 'スキレットで炊いたビリヤニ', 'ダッチオーブンの炊き込みごはん', 'うな丼']),
  // 麺
  ...m('麺', 'common', ['カップラーメン', '焼きそば', 'インスタントのうどん', 'ナポリタン']),
  ...m('麺', 'uncommon', ['塩ラーメン', '味噌ラーメン', 'ペペロンチーノ', 'カルボナーラ', '焼きうどん', '冷やし中華', 'フォー', 'ちゃんぽん']),
  ...m('麺', 'rare', ['ボロネーゼ（煮込み3時間）', '手打ちそば']),
  // 肉
  ...m('肉', 'common', ['ウインナーの串焼き', '焼き鳥', 'ベーコンエッグ', 'ハンバーグ']),
  ...m('肉', 'uncommon', ['スペアリブ', 'ジンギスカン', 'ローストチキン', 'チキンステーキ', '豚の生姜焼き', '唐揚げ', 'つくね', 'タンドリーチキン', 'ケバブ']),
  ...m('肉', 'rare', ['厚切りステーキ', 'ダッチオーブンのローストビーフ', 'スモークベーコン（自家製）', '丸ごとチキンの丸焼き']),
  ...m('肉', 'legend', ['焚き火で8時間焼いたスペアリブ']),
  // 魚介
  ...m('魚介', 'common', ['鮭のホイル焼き', 'さんまの塩焼き', 'ツナ缶']),
  ...m('魚介', 'uncommon', ['アヒージョ', '鯛のアクアパッツァ', 'えびの串焼き', 'ほたてのバター醤油', 'あさりの酒蒸し', 'いかの丸焼き']),
  ...m('魚介', 'rare', ['釣りたての川魚の塩焼き', 'ブイヤベース']),
  // スープ・鍋
  ...m('スープ・鍋', 'common', ['インスタントのみそ汁', 'コーンスープ', '豚汁', 'ミネストローネ']),
  ...m('スープ・鍋', 'uncommon', ['おでん', 'キムチ鍋', 'ポトフ', 'クラムチャウダー', 'すき焼き', '水炊き', 'トマト鍋', 'もつ鍋', 'ボルシチ']),
  ...m('スープ・鍋', 'rare', ['ちゃんこ鍋', 'ほうとう', 'ダッチオーブンのビーフシチュー']),
  // パン
  ...m('パン', 'common', ['ホットサンド（ハムチーズ）', 'トースト', 'ホットドッグ']),
  ...m('パン', 'uncommon', ['フレンチトースト', 'ピザトースト', 'チーズフォンデュ', 'ハンバーガー', 'ホットサンド（あんバター）', 'ガーリックトースト']),
  ...m('パン', 'rare', ['焚き火で焼いたピザ', 'スキレットで焼いたパン']),
  // おやつ
  ...m('おやつ', 'common', ['焼きマシュマロ', 'ポップコーン', 'バナナのホイル焼き', 'せんべい']),
  ...m('おやつ', 'uncommon', ['スモア', '焼きりんご', 'ホットケーキ', 'ベビーカステラ', '焼きプリン', 'チョコフォンデュ', 'みたらし団子']),
  ...m('おやつ', 'rare', ['ダッチオーブンのチーズケーキ', 'バウムクーヘン（手巻き）']),
  // 飲み物
  ...m('飲み物', 'common', ['インスタントコーヒー', 'ホットココア', 'ほうじ茶', '白湯']),
  ...m('飲み物', 'uncommon', ['ドリップコーヒー', 'チャイ', 'ホットミルク', 'ゆず茶', 'ホットレモン', 'ジンジャーティー']),
  ...m('飲み物', 'rare', ['豆から挽いたコーヒー']),
  // 季節のもの
  ...m('春', 'uncommon', ['たけのこごはん', '菜の花のおひたし', '桜もち', 'ふきのとうの天ぷら'], 'spring'),
  ...m('夏', 'uncommon', ['焼きとうもろこし', 'すいか', 'そうめん', 'かき氷', '冷やしトマト', 'ゴーヤチャンプルー'], 'summer'),
  ...m('秋', 'uncommon', ['焼きいも', 'きのこのホイル焼き', '栗ごはん', 'さつまいもの豚汁', '焼き栗'], 'autumn'),
  ...m('冬', 'uncommon', ['あったか甘酒', 'お雑煮', '焼きもち', 'かぼちゃのほうとう', 'ぜんざい'], 'winter'),
  // とくべつ
  ...m('とくべつ', 'legend', ['星空のフルコース', '伝説の焚き火カレー', 'たぬきが持ってきた山の幸', '流れ星の味がするゼリー']),
  { name: 'バースデーケーキ', group: 'とくべつ', rarity: 'legend', birthdayOnly: true },
  // 朝ごはん
  ...m('朝ごはん', 'common', ['目玉焼きトースト', 'ハムエッグ', 'おにぎりとみそ汁', 'ヨーグルトとはちみつ', 'グラノーラ', '焼き鮭定食']),
  ...m('朝ごはん', 'uncommon', ['エッグベネディクト', 'パンケーキの山', 'ホットサンド（ツナ）', '和朝食セット', 'フルーツサンド', 'シャクシュカ']),
  ...m('朝ごはん', 'rare', ['焚き火で焼いたクロワッサン']),
  // 和食
  ...m('和食', 'common', ['肉じゃが', 'きんぴらごぼう', '冷ややっこ', 'だし巻き卵', '筑前煮']),
  ...m('和食', 'uncommon', ['天ぷら盛り合わせ', '茶碗蒸し', 'さばのみそ煮', 'ぶり大根', '炊き込みごはんのおにぎり', 'お好み焼き', 'たこ焼き']),
  ...m('和食', 'rare', ['土鍋で炊いた鯛めし', '炭火の焼き魚定食']),
  // 世界のごはん
  ...m('世界のごはん', 'uncommon', ['タコス', 'ナシゴレン', 'トムヤムクン', 'グリーンカレー', 'ジャンバラヤ', 'チリコンカン', 'ラタトゥイユ', 'ガレット', 'ケサディーヤ', 'ルーローハン', 'バインミー', 'カオマンガイ', 'ファラフェル', 'シュクメルリ']),
  ...m('世界のごはん', 'rare', ['フィッシュアンドチップス', 'グーラッシュ', 'ムサカ', 'カスレ']),
  // 屋台
  ...m('屋台', 'common', ['フランクフルト', 'じゃがバター', 'たこせん', '焼きとうきび']),
  ...m('屋台', 'uncommon', ['りんごあめ', 'わたあめ', 'チョコバナナ', 'いか焼き', 'イカ焼きそば', 'からあげ串', 'ベビーカステラ（袋いっぱい）']),
  // ご当地
  ...m('ご当地', 'uncommon', ['へぎそば', 'タレカツ丼', 'イタリアン（焼きそば）', 'のっぺ汁', '牛たん定食', 'ずんだもち', 'ひつまぶし', '味噌カツ', 'ちゃんちゃん焼き', '石狩鍋', 'きりたんぽ鍋', '芋煮', 'ほたての浜焼き', '博多ラーメン', 'ゴーヤーチャンプルーと島豆腐']),
  ...m('ご当地', 'rare', ['のどぐろの塩焼き', 'ジンギスカン（本場仕込み）', '本場の讃岐うどん']),
  // おやつ（追加）
  ...m('おやつ', 'common', ['ホットビスケット', '干しいも', 'ラムネ', 'クッキー']),
  ...m('おやつ', 'uncommon', ['フルーツポンチ', '焼きドーナツ', 'くず餅', 'カヌレ', '揚げパン', 'あんみつ']),
  ...m('おやつ', 'rare', ['焚き火で焼いたクレープ', 'ダッチオーブンのアップルパイ']),
  // 飲み物（追加）
  ...m('飲み物', 'common', ['麦茶', 'ミルクティー', 'カフェオレ']),
  ...m('飲み物', 'uncommon', ['抹茶ラテ', 'はちみつレモン', 'ホットワイン風ぶどうジュース', 'ほうじ茶ラテ', 'コーン茶']),
  ...m('飲み物', 'rare', ['パーコレーターのコーヒー', '湧き水で淹れた緑茶']),
  // 季節（追加）
  ...m('春', 'uncommon', ['いちご大福', 'ホタルイカのしょうゆ漬け', '春キャベツのホイル焼き'], 'spring'),
  ...m('夏', 'uncommon', ['冷やしうどん', '枝豆', '夏野菜カレー', 'ラムネとアイス'], 'summer'),
  ...m('秋', 'uncommon', ['さんまの炊き込みごはん', 'かぼちゃのスープ', 'ぶどう', 'きのこ汁'], 'autumn'),
  ...m('冬', 'uncommon', ['寄せ鍋', 'たらこスパ', 'ホットチョコレート', 'みかん'], 'winter'),
  ...m('冬', 'rare', ['カニ鍋'], 'winter'),
  // とくべつ（追加）
  ...m('とくべつ', 'legend', ['お客さんみんなで囲む鍋', 'ねこが選んだ焼き魚', '焚き火の精のスープ']),
]

// ---------------- お客さんの落とし物 ----------------
export interface FindDef {
  key: string
  name: string
  from: string
  color: string
  weight: number
  /** 仲良しのお客さんだけが持ってくる */
  gift?: boolean
}

export const FINDS: FindDef[] = [
  { key: 'leaf', name: '大きな葉っぱ', from: 'tanuki', color: '#7a9a55', weight: 10 },
  { key: 'pinecone', name: 'まつぼっくり', from: 'tanuki', color: '#8a6a45', weight: 8 },
  { key: 'clover', name: 'クローバー', from: 'rabbit', color: '#6fae5a', weight: 10 },
  { key: 'clover4', name: '四つ葉のクローバー', from: 'rabbit', color: '#8fd06a', weight: 2 },
  { key: 'acorn', name: 'どんぐり', from: 'hedgehog', color: '#9a6a3a', weight: 10 },
  { key: 'mushroom', name: '小さなきのこ', from: 'hedgehog', color: '#c06a50', weight: 5 },
  { key: 'berry', name: '赤い木の実', from: 'fox', color: '#c04a4a', weight: 8 },
  { key: 'stone', name: 'すべすべの石', from: 'fox', color: '#9aa0aa', weight: 6 },
  { key: 'feather', name: 'ふくろうの羽根', from: 'owl', color: '#c8b8a0', weight: 10 },
  { key: 'antler', name: '鹿の角のかけら', from: 'deer', color: '#e0d0b0', weight: 10 },
  // 仲良しになったお客さんからのおみやげ（仲良し度3以上）
  { key: 'g_tanuki', name: '葉っぱのお守り', from: 'tanuki', color: '#a8c070', weight: 6, gift: true },
  { key: 'g_rabbit', name: 'ちいさなにんじん', from: 'rabbit', color: '#e0904a', weight: 6, gift: true },
  { key: 'g_hedgehog', name: 'つやつやの栗', from: 'hedgehog', color: '#8a5030', weight: 6, gift: true },
  { key: 'g_fox', name: '夕焼け色の石', from: 'fox', color: '#e08060', weight: 6, gift: true },
  { key: 'g_owl', name: '金色の羽根', from: 'owl', color: '#e8c86a', weight: 6, gift: true },
  { key: 'g_deer', name: '真っ赤なもみじ', from: 'deer', color: '#d04a3a', weight: 6, gift: true },
]

/** お客さんとの仲良し度（来た回数で決まる） */
export const FRIENDSHIP = [
  { level: 1, visits: 1, name: '知り合い' },
  { level: 2, visits: 3, name: '顔なじみ' },
  { level: 3, visits: 7, name: '仲良し' },
  { level: 4, visits: 15, name: '親友' },
]
export function friendshipOf(visits: number) {
  return [...FRIENDSHIP].reverse().find((f) => visits >= f.visits) ?? null
}

// ---------------- 釣り ----------------
export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night'
export interface FishDef {
  key: string
  name: string
  /** 釣れやすさ（大きいほどよく釣れる） */
  weight: number
  /** 大きさの範囲（cm）。0 なら大きさなし */
  min: number
  max: number
  /** この時間帯だけ釣れる（なければいつでも） */
  when?: TimeOfDay[]
  /** 雨の日だけ釣れる */
  rain?: boolean
  /** この季節だけ釣れる */
  season?: Season[]
  /** 図鑑に出すヒント */
  hint: string
  rarity: MealRarity
}

export const FISH: FishDef[] = [
  // いつでも
  { key: 'medaka', name: 'メダカ', weight: 16, min: 2, max: 4, hint: 'いつでも', rarity: 'common' },
  { key: 'funa', name: 'フナ', weight: 14, min: 10, max: 30, hint: 'いつでも', rarity: 'common' },
  { key: 'oikawa', name: 'オイカワ', weight: 12, min: 8, max: 15, hint: 'いつでも', rarity: 'common' },
  { key: 'ugui', name: 'ウグイ', weight: 12, min: 10, max: 30, hint: 'いつでも', rarity: 'common' },
  { key: 'dojo', name: 'ドジョウ', weight: 9, min: 8, max: 15, hint: 'いつでも', rarity: 'common' },
  { key: 'zarigani', name: 'ザリガニ', weight: 9, min: 6, max: 14, hint: 'いつでも', rarity: 'common' },
  { key: 'koi', name: 'コイ', weight: 7, min: 30, max: 80, hint: 'いつでも', rarity: 'uncommon' },
  { key: 'nijimasu', name: 'ニジマス', weight: 7, min: 20, max: 50, hint: 'いつでも', rarity: 'uncommon' },
  { key: 'yamame', name: 'ヤマメ', weight: 6, min: 15, max: 30, hint: '朝か夕方が多い', when: ['dawn', 'dusk', 'day'], rarity: 'uncommon' },
  { key: 'iwana', name: 'イワナ', weight: 5, min: 20, max: 45, hint: '朝か夕方', when: ['dawn', 'dusk'], rarity: 'uncommon' },
  { key: 'kawamutsu', name: 'カワムツ', weight: 8, min: 8, max: 16, hint: '昼', when: ['day'], rarity: 'common' },
  { key: 'kajika', name: 'カジカ', weight: 5, min: 8, max: 15, hint: '夜', when: ['night'], rarity: 'uncommon' },
  { key: 'tenagaebi', name: 'テナガエビ', weight: 7, min: 6, max: 12, hint: '夜', when: ['night'], rarity: 'common' },
  { key: 'unagi', name: 'ウナギ', weight: 4, min: 40, max: 90, hint: '夜', when: ['night'], rarity: 'rare' },
  { key: 'namazu', name: 'ナマズ', weight: 6, min: 30, max: 70, hint: '雨の日', rain: true, rarity: 'uncommon' },
  { key: 'raigyo', name: 'ライギョ', weight: 2, min: 50, max: 90, hint: '雨の夜', rain: true, when: ['night'], rarity: 'rare' },
  // 季節
  { key: 'wakasagi', name: 'ワカサギ', weight: 10, min: 7, max: 12, hint: '冬', season: ['winter'], rarity: 'common' },
  { key: 'amago', name: 'アマゴ', weight: 6, min: 15, max: 30, hint: '春', season: ['spring'], rarity: 'uncommon' },
  { key: 'sakuramasu', name: 'サクラマス', weight: 2, min: 40, max: 65, hint: '春', season: ['spring'], rarity: 'rare' },
  { key: 'ayu', name: 'アユ', weight: 8, min: 15, max: 28, hint: '夏', season: ['summer'], rarity: 'uncommon' },
  { key: 'kawaebi', name: 'ヌマエビ', weight: 8, min: 2, max: 4, hint: '夏', season: ['summer'], rarity: 'common' },
  { key: 'sake', name: 'サケ', weight: 3, min: 60, max: 90, hint: '秋', season: ['autumn'], rarity: 'rare' },
  { key: 'mokuzugani', name: 'モクズガニ', weight: 5, min: 6, max: 10, hint: '秋の夜', season: ['autumn'], when: ['night'], rarity: 'uncommon' },
  { key: 'hotaru', name: 'ホタルの光を映した小石', weight: 2, min: 0, max: 0, hint: '夏の夜', season: ['summer'], when: ['night'], rarity: 'rare' },
  // とてもめずらしい
  { key: 'itou', name: 'イトウ', weight: 0.8, min: 70, max: 130, hint: '冬の夜明け', season: ['winter'], when: ['dawn'], rarity: 'legend' },
  { key: 'golden', name: '金色の魚', weight: 0.6, min: 20, max: 40, hint: 'いつか', rarity: 'legend' },
  { key: 'moonfish', name: '月の光をまとった魚', weight: 0.6, min: 25, max: 50, hint: '満月の夜？', when: ['night'], rarity: 'legend' },
  // 魚じゃないもの
  { key: 'boot', name: '長ぐつ（片方だけ）', weight: 5, min: 0, max: 0, hint: 'いつでも', rarity: 'common' },
  { key: 'can', name: 'さびた空き缶', weight: 4, min: 0, max: 0, hint: 'いつでも（川をきれいにしよう）', rarity: 'common' },
  { key: 'branch', name: '流れてきた枝', weight: 5, min: 0, max: 0, hint: 'いつでも（薪になる）', rarity: 'common' },
  { key: 'letter', name: 'びんに入った手紙', weight: 1.5, min: 0, max: 0, hint: 'いつでも', rarity: 'rare' },
  { key: 'umbrella', name: '小さな傘', weight: 2, min: 0, max: 0, hint: '雨の日', rain: true, rarity: 'uncommon' },
  { key: 'nothing', name: '…何も釣れなかった', weight: 10, min: 0, max: 0, hint: '', rarity: 'common' },
]
