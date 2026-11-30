// 本物の天気で使う、都道府県の位置（県庁所在地のあたり。小数第2位まで＝だいたい1km単位）
// GPS は使わない。ここで選んだ「だいたいの場所」だけを天気のAPIに送る。
export interface Prefecture {
  key: string
  name: string
  /** 気温の横に出す短い名前 */
  short: string
  lat: number
  lon: number
}

export const PREFECTURES: Prefecture[] = [
  { key: 'hokkaido', name: '北海道（札幌）', short: '札幌', lat: 43.06, lon: 141.35 },
  { key: 'aomori', name: '青森県', short: '青森', lat: 40.82, lon: 140.74 },
  { key: 'iwate', name: '岩手県（盛岡）', short: '盛岡', lat: 39.7, lon: 141.15 },
  { key: 'miyagi', name: '宮城県（仙台）', short: '仙台', lat: 38.27, lon: 140.87 },
  { key: 'akita', name: '秋田県', short: '秋田', lat: 39.72, lon: 140.1 },
  { key: 'yamagata', name: '山形県', short: '山形', lat: 38.24, lon: 140.36 },
  { key: 'fukushima', name: '福島県', short: '福島', lat: 37.75, lon: 140.47 },
  { key: 'ibaraki', name: '茨城県（水戸）', short: '水戸', lat: 36.34, lon: 140.45 },
  { key: 'tochigi', name: '栃木県（宇都宮）', short: '宇都宮', lat: 36.57, lon: 139.88 },
  { key: 'gunma', name: '群馬県（前橋）', short: '前橋', lat: 36.39, lon: 139.06 },
  { key: 'saitama', name: '埼玉県（さいたま）', short: 'さいたま', lat: 35.86, lon: 139.65 },
  { key: 'chiba', name: '千葉県', short: '千葉', lat: 35.61, lon: 140.12 },
  { key: 'tokyo', name: '東京都', short: '東京', lat: 35.69, lon: 139.69 },
  { key: 'kanagawa', name: '神奈川県（横浜）', short: '横浜', lat: 35.45, lon: 139.64 },
  { key: 'niigata', name: '新潟県', short: '新潟', lat: 37.9, lon: 139.02 },
  { key: 'toyama', name: '富山県', short: '富山', lat: 36.7, lon: 137.21 },
  { key: 'ishikawa', name: '石川県（金沢）', short: '金沢', lat: 36.59, lon: 136.63 },
  { key: 'fukui', name: '福井県', short: '福井', lat: 36.07, lon: 136.22 },
  { key: 'yamanashi', name: '山梨県（甲府）', short: '甲府', lat: 35.66, lon: 138.57 },
  { key: 'nagano', name: '長野県', short: '長野', lat: 36.65, lon: 138.18 },
  { key: 'gifu', name: '岐阜県', short: '岐阜', lat: 35.39, lon: 136.72 },
  { key: 'shizuoka', name: '静岡県', short: '静岡', lat: 34.98, lon: 138.38 },
  { key: 'aichi', name: '愛知県（名古屋）', short: '名古屋', lat: 35.18, lon: 136.91 },
  { key: 'mie', name: '三重県（津）', short: '津', lat: 34.73, lon: 136.51 },
  { key: 'shiga', name: '滋賀県（大津）', short: '大津', lat: 35.0, lon: 135.87 },
  { key: 'kyoto', name: '京都府', short: '京都', lat: 35.02, lon: 135.76 },
  { key: 'osaka', name: '大阪府', short: '大阪', lat: 34.69, lon: 135.52 },
  { key: 'hyogo', name: '兵庫県（神戸）', short: '神戸', lat: 34.69, lon: 135.18 },
  { key: 'nara', name: '奈良県', short: '奈良', lat: 34.69, lon: 135.83 },
  { key: 'wakayama', name: '和歌山県', short: '和歌山', lat: 34.23, lon: 135.17 },
  { key: 'tottori', name: '鳥取県', short: '鳥取', lat: 35.5, lon: 134.24 },
  { key: 'shimane', name: '島根県（松江）', short: '松江', lat: 35.47, lon: 133.05 },
  { key: 'okayama', name: '岡山県', short: '岡山', lat: 34.66, lon: 133.93 },
  { key: 'hiroshima', name: '広島県', short: '広島', lat: 34.4, lon: 132.46 },
  { key: 'yamaguchi', name: '山口県', short: '山口', lat: 34.19, lon: 131.47 },
  { key: 'tokushima', name: '徳島県', short: '徳島', lat: 34.07, lon: 134.56 },
  { key: 'kagawa', name: '香川県（高松）', short: '高松', lat: 34.34, lon: 134.04 },
  { key: 'ehime', name: '愛媛県（松山）', short: '松山', lat: 33.84, lon: 132.77 },
  { key: 'kochi', name: '高知県', short: '高知', lat: 33.56, lon: 133.53 },
  { key: 'fukuoka', name: '福岡県', short: '福岡', lat: 33.61, lon: 130.42 },
  { key: 'saga', name: '佐賀県', short: '佐賀', lat: 33.25, lon: 130.3 },
  { key: 'nagasaki', name: '長崎県', short: '長崎', lat: 32.74, lon: 129.87 },
  { key: 'kumamoto', name: '熊本県', short: '熊本', lat: 32.79, lon: 130.74 },
  { key: 'oita', name: '大分県', short: '大分', lat: 33.24, lon: 131.61 },
  { key: 'miyazaki', name: '宮崎県', short: '宮崎', lat: 31.91, lon: 131.42 },
  { key: 'kagoshima', name: '鹿児島県', short: '鹿児島', lat: 31.56, lon: 130.56 },
  { key: 'okinawa', name: '沖縄県（那覇）', short: '那覇', lat: 26.21, lon: 127.68 },
]

export const prefectureOf = (key: string | null) => PREFECTURES.find((p) => p.key === key) ?? null
