// 背景の描画で使う小さな道具関数

/** 毎回同じ並びになる乱数（星の位置を固定するため） */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const PERM: number[] = (() => {
  const r = seeded(7)
  return Array.from({ length: 512 }, () => r())
})()

/** なめらかに変化するゆらぎ（1次元のバリューノイズ, 0〜1） */
export function noise(x: number): number {
  const i = Math.floor(x)
  const f = x - i
  const a = PERM[i & 511]
  const b = PERM[(i + 1) & 511]
  const u = f * f * (3 - 2 * f)
  return a + (b - a) * u
}

/** 複数の周波数を重ねたゆらぎ（炎や灯りのちらつき用） */
export function fbm(x: number): number {
  return noise(x) * 0.55 + noise(x * 2.3 + 11) * 0.3 + noise(x * 5.1 + 37) * 0.15
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** 色を混ぜる（'#rrggbb' どうし、t=0 で a, t=1 で b） */
export function mixColor(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
