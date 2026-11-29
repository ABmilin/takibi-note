// キャンプ道具の描画
// (x, y) は道具の「地面に接するところ」。s は大きさの基準。t は時間（秒）。
// 色は夜に合わせて暗めにしていて、焚き火の明かりが重なると自然に照らされて見える。
import { fireFlicker } from './fire'

/** level：明るさ（ランタンをタップすると変わる） */
type Draw = (c: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, level?: number) => void

const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  c.fillStyle = fill
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
const line = (c: CanvasRenderingContext2D, pts: number[], color: string, width: number) => {
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  c.stroke()
}
const glow = (c: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) => {
  c.save()
  c.globalCompositeOperation = 'lighter'
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(255,205,130,${a})`)
  g.addColorStop(1, 'rgba(255,180,100,0)')
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
  c.restore()
}
const shadow = (c: CanvasRenderingContext2D, x: number, y: number, w: number) => {
  c.fillStyle = 'rgba(0,0,0,0.28)'
  c.beginPath()
  c.ellipse(x, y, w, w * 0.22, 0, 0, Math.PI * 2)
  c.fill()
}

export const ITEM_DRAW: Record<string, Draw> = {
  woodpile(c, x, y, s) {
    shadow(c, x, y, 26 * s)
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 3 - row; i++) {
        const cx = x + (i - (2 - row) / 2) * 13 * s
        const cy = y - 6 * s - row * 11 * s
        c.fillStyle = '#4b3324'
        c.beginPath()
        c.arc(cx, cy, 6 * s, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = '#7d5a40'
        c.beginPath()
        c.arc(cx, cy, 4 * s, 0, Math.PI * 2)
        c.fill()
      }
    }
  },
  chair(c, x, y, s) {
    shadow(c, x, y, 18 * s)
    line(c, [x - 13 * s, y, x + 10 * s, y - 20 * s], '#3a3f4d', 2 * s)
    line(c, [x + 13 * s, y, x - 10 * s, y - 20 * s], '#3a3f4d', 2 * s)
    rr(c, x - 14 * s, y - 24 * s, 28 * s, 7 * s, 3 * s, '#5b4a6b')
    rr(c, x - 13 * s, y - 44 * s, 26 * s, 21 * s, 3 * s, '#4e4060')
  },
  lantern(c, x, y, s, t, level = 1) {
    const f = (0.85 + 0.15 * Math.sin(t * 1.7) * 0.5) * level
    shadow(c, x, y, 9 * s)
    rr(c, x - 7 * s, y - 6 * s, 14 * s, 6 * s, 2 * s, '#2f3340')
    c.fillStyle = `rgba(255,214,140,${0.85 * f})`
    c.beginPath()
    c.roundRect(x - 5.5 * s, y - 20 * s, 11 * s, 14 * s, 3 * s)
    c.fill()
    rr(c, x - 6.5 * s, y - 24 * s, 13 * s, 4 * s, 2 * s, '#2f3340')
    line(c, [x - 4 * s, y - 24 * s, x, y - 30 * s, x + 4 * s, y - 24 * s], '#2f3340', 1.4 * s)
    glow(c, x, y - 13 * s, 48 * s, 0.32 * f)
  },
  mug(c, x, y, s, t) {
    rr(c, x - 4.5 * s, y - 9 * s, 9 * s, 9 * s, 2 * s, '#6b7a8f')
    c.strokeStyle = '#6b7a8f'
    c.lineWidth = 1.5 * s
    c.beginPath()
    c.arc(x + 5 * s, y - 4.5 * s, 2.8 * s, -Math.PI / 2, Math.PI / 2)
    c.stroke()
    // ゆげ
    c.strokeStyle = 'rgba(220,225,235,0.18)'
    c.lineWidth = 1.2 * s
    for (let i = 0; i < 2; i++) {
      c.beginPath()
      const ph = t * 1.2 + i * 2
      c.moveTo(x - 1.5 * s + i * 3 * s, y - 10 * s)
      c.bezierCurveTo(x - 4 * s + Math.sin(ph) * 2 * s, y - 15 * s, x + 2 * s + Math.cos(ph) * 2 * s, y - 19 * s, x + i * 2 * s, y - 24 * s)
      c.stroke()
    }
  },
  backpack(c, x, y, s) {
    shadow(c, x, y, 15 * s)
    rr(c, x - 12 * s, y - 32 * s, 24 * s, 32 * s, 8 * s, '#3f5a4c')
    rr(c, x - 9 * s, y - 16 * s, 18 * s, 12 * s, 4 * s, '#36503f')
    rr(c, x - 12 * s, y - 32 * s, 24 * s, 9 * s, 6 * s, '#4a6858')
  },
  cooler(c, x, y, s) {
    shadow(c, x, y, 19 * s)
    rr(c, x - 17 * s, y - 20 * s, 34 * s, 20 * s, 3 * s, '#5d7488')
    rr(c, x - 18 * s, y - 24 * s, 36 * s, 6 * s, 2 * s, '#d8dde3')
    rr(c, x - 6 * s, y - 27 * s, 12 * s, 3 * s, 1.5 * s, '#9aa4ae')
  },
  table(c, x, y, s) {
    shadow(c, x, y, 26 * s)
    line(c, [x - 20 * s, y, x - 16 * s, y - 14 * s], '#5a4535', 2.5 * s)
    line(c, [x + 20 * s, y, x + 16 * s, y - 14 * s], '#5a4535', 2.5 * s)
    rr(c, x - 26 * s, y - 18 * s, 52 * s, 5 * s, 2 * s, '#7a5d45')
  },
  books(c, x, y, s) {
    const cols = ['#6b4f5f', '#4f5f6b', '#6b664f', '#5a6b4f']
    for (let i = 0; i < 4; i++) {
      rr(c, x - (12 - (i % 2) * 2) * s, y - 23 * s - i * 4 * s + 18 * s, (24 - (i % 2) * 3) * s, 4 * s, 1 * s, cols[i])
    }
  },
  logbench(c, x, y, s) {
    shadow(c, x, y, 34 * s)
    rr(c, x - 34 * s, y - 13 * s, 68 * s, 12 * s, 6 * s, '#4f3727')
    c.fillStyle = '#82614a'
    c.beginPath()
    c.ellipse(x + 33 * s, y - 7 * s, 4 * s, 6 * s, 0, 0, Math.PI * 2)
    c.fill()
  },
  radio(c, x, y, s, t) {
    rr(c, x - 12 * s, y - 13 * s, 24 * s, 13 * s, 3 * s, '#6e5a48')
    c.fillStyle = '#3c3229'
    c.beginPath()
    c.arc(x - 5 * s, y - 6.5 * s, 4 * s, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = `rgba(255,200,120,${0.6 + 0.2 * Math.sin(t * 2)})`
    c.fillRect(x + 2 * s, y - 10 * s, 7 * s, 3 * s)
    line(c, [x + 8 * s, y - 13 * s, x + 14 * s, y - 26 * s], '#9a9a9a', 1 * s)
  },
  telescope(c, x, y, s) {
    shadow(c, x, y, 14 * s)
    line(c, [x, y - 26 * s, x - 12 * s, y], '#3b3f4a', 1.8 * s)
    line(c, [x, y - 26 * s, x + 12 * s, y], '#3b3f4a', 1.8 * s)
    line(c, [x, y - 26 * s, x, y], '#3b3f4a', 1.8 * s)
    c.save()
    c.translate(x, y - 27 * s)
    c.rotate(-0.55)
    rr(c, -16 * s, -3.5 * s, 34 * s, 7 * s, 3 * s, '#c9ccd4')
    rr(c, 16 * s, -4.5 * s, 5 * s, 9 * s, 1.5 * s, '#8a8f9b')
    c.restore()
  },
  guitar(c, x, y, s) {
    c.save()
    c.translate(x, y)
    c.rotate(-0.35)
    c.fillStyle = '#8a5a35'
    c.beginPath()
    c.ellipse(0, -9 * s, 9 * s, 9 * s, 0, 0, Math.PI * 2)
    c.ellipse(0, -21 * s, 7 * s, 7 * s, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#2b1d14'
    c.beginPath()
    c.arc(0, -14 * s, 2.6 * s, 0, Math.PI * 2)
    c.fill()
    rr(c, -1.6 * s, -46 * s, 3.2 * s, 26 * s, 1 * s, '#4a3424')
    rr(c, -2.6 * s, -50 * s, 5.2 * s, 6 * s, 1.5 * s, '#3a291c')
    c.restore()
  },
  mushrooms(c, x, y, s) {
    const m = (dx: number, h: number, r: number) => {
      rr(c, x + dx - 1.8 * s, y - h, 3.6 * s, h, 1.5 * s, '#d9cfbf')
      c.fillStyle = '#a5503e'
      c.beginPath()
      c.ellipse(x + dx, y - h, r, r * 0.6, 0, Math.PI, 0)
      c.fill()
    }
    m(-5 * s, 9 * s, 6 * s)
    m(4 * s, 6 * s, 4.5 * s)
  },
  signpost(c, x, y, s) {
    rr(c, x - 2 * s, y - 40 * s, 4 * s, 40 * s, 1 * s, '#5a4535')
    c.fillStyle = '#7a5d45'
    c.beginPath()
    c.moveTo(x - 2 * s, y - 38 * s)
    c.lineTo(x + 20 * s, y - 38 * s)
    c.lineTo(x + 25 * s, y - 33 * s)
    c.lineTo(x + 20 * s, y - 28 * s)
    c.lineTo(x - 2 * s, y - 28 * s)
    c.fill()
    c.beginPath()
    c.moveTo(x + 2 * s, y - 25 * s)
    c.lineTo(x - 18 * s, y - 25 * s)
    c.lineTo(x - 23 * s, y - 20 * s)
    c.lineTo(x - 18 * s, y - 15 * s)
    c.lineTo(x + 2 * s, y - 15 * s)
    c.fill()
  },
  polelantern(c, x, y, s, t, level = 1) {
    const f = (0.85 + 0.15 * Math.sin(t * 1.3 + 2)) * level
    line(c, [x, y, x, y - 60 * s, x + 10 * s, y - 60 * s], '#3a3f4d', 2 * s)
    line(c, [x + 10 * s, y - 60 * s, x + 10 * s, y - 55 * s], '#3a3f4d', 1 * s)
    c.fillStyle = `rgba(255,214,140,${0.85 * f})`
    c.beginPath()
    c.roundRect(x + 6 * s, y - 55 * s, 8 * s, 10 * s, 2 * s)
    c.fill()
    glow(c, x + 10 * s, y - 50 * s, 40 * s, 0.28 * f)
  },
  fishingrod(c, x, y, s, t) {
    // 置いてあるだけのときも、竿受けに立てかけて糸を地面にたらしておく
    drawRod(c, x, y, x + 42 * s, y - 40 * s, x + 50 * s, y - 2 * s, s, t, 0, false)
  },
  flowers(c, x, y, s, t) {
    const cols = ['#c98aa0', '#e0d39a', '#a7a0d8']
    for (let i = 0; i < 5; i++) {
      const dx = (i - 2) * 5 * s
      const h = (8 + ((i * 7) % 5)) * s
      const sw = Math.sin(t * 0.8 + i) * 1.2 * s
      line(c, [x + dx, y, x + dx + sw, y - h], '#4b6b45', 1 * s)
      c.fillStyle = cols[i % 3]
      c.beginPath()
      c.arc(x + dx + sw, y - h, 2.2 * s, 0, Math.PI * 2)
      c.fill()
    }
  },
  rug(c, x, y, s) {
    c.save()
    c.translate(x, y)
    c.scale(1, 0.32)
    rr(c, -34 * s, -20 * s, 68 * s, 40 * s, 6 * s, '#6a3f3f')
    c.strokeStyle = '#a77b52'
    c.lineWidth = 3 * s
    c.strokeRect(-28 * s, -14 * s, 56 * s, 28 * s)
    c.restore()
  },
  bicycle(c, x, y, s) {
    c.strokeStyle = '#4a5463'
    c.lineWidth = 2 * s
    c.beginPath()
    c.arc(x - 14 * s, y - 10 * s, 10 * s, 0, Math.PI * 2)
    c.moveTo(x + 36 * s, y - 10 * s)
    c.arc(x + 26 * s, y - 10 * s, 10 * s, 0, Math.PI * 2)
    c.stroke()
    line(c, [x - 14 * s, y - 10 * s, x - 2 * s, y - 28 * s, x + 16 * s, y - 28 * s, x + 26 * s, y - 10 * s], '#6a5a7a', 2 * s)
    line(c, [x - 14 * s, y - 10 * s, x + 4 * s, y - 10 * s, x + 16 * s, y - 28 * s], '#6a5a7a', 2 * s)
    line(c, [x - 4 * s, y - 32 * s, x + 2 * s, y - 32 * s], '#2f3340', 2.5 * s)
    line(c, [x + 16 * s, y - 28 * s, x + 18 * s, y - 34 * s, x + 23 * s, y - 34 * s], '#4a5463', 1.6 * s)
  },

}

/** 道具のだいたいの大きさ（ドラッグで動かすときの当たり判定） */
export const ITEM_HIT = { w: 34, h: 40 }

/** テント（本体）。中の灯りは炎と少しずらしてゆっくり揺らす */
export function drawTent(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, s: number, t: number, level = 1) {
  const f = (0.88 + 0.12 * (fireFlicker(t * 0.35 + 5) - 0.82) / 0.18) * level
  // 地面の影
  c.fillStyle = 'rgba(0,0,0,0.32)'
  c.beginPath()
  c.ellipse(x, y + 2 * s, w * 0.62, 9 * s, 0, 0, Math.PI * 2)
  c.fill()
  // 奥の面
  c.fillStyle = '#232a3d'
  c.beginPath()
  c.moveTo(x - w / 2, y)
  c.lineTo(x, y - h)
  c.lineTo(x + w / 2 + 26 * s, y - 6 * s)
  c.lineTo(x + w / 2, y)
  c.closePath()
  c.fill()
  // 手前の面（中の灯りで少し透けて明るい）
  const g = c.createLinearGradient(x, y - h, x, y)
  g.addColorStop(0, '#3a3a4e')
  g.addColorStop(1, `rgba(${92 + 36 * f},${68 + 22 * f},${62},1)`)
  c.fillStyle = g
  c.beginPath()
  c.moveTo(x - w / 2, y)
  c.lineTo(x, y - h)
  c.lineTo(x + w / 2, y)
  c.closePath()
  c.fill()
  // 入り口（灯りが一番見えるところ）
  const dg = c.createRadialGradient(x, y - h * 0.2, 0, x, y - h * 0.25, h * 0.7)
  dg.addColorStop(0, `rgba(255,214,150,${0.88 * f})`)
  dg.addColorStop(0.6, `rgba(250,165,95,${0.68 * f})`)
  dg.addColorStop(1, `rgba(180,100,60,${0.6 * f})`)
  c.fillStyle = dg
  c.beginPath()
  c.moveTo(x - w * 0.2, y)
  c.lineTo(x, y - h * 0.62)
  c.lineTo(x + w * 0.2, y)
  c.closePath()
  c.fill()
  // めくれた入り口の布
  c.fillStyle = '#4a3f4c'
  c.beginPath()
  c.moveTo(x, y - h * 0.62)
  c.lineTo(x - w * 0.2, y)
  c.lineTo(x - w * 0.29, y)
  c.closePath()
  c.fill()
  // 骨組みの線
  c.strokeStyle = 'rgba(20,22,30,0.9)'
  c.lineWidth = 1.5 * s
  c.beginPath()
  c.moveTo(x - w / 2 - 4 * s, y + 1 * s)
  c.lineTo(x, y - h - 3 * s)
  c.lineTo(x + w / 2 + 4 * s, y + 1 * s)
  c.stroke()
  // 入り口の前の地面に落ちる光
  c.save()
  c.globalCompositeOperation = 'lighter'
  const lg = c.createRadialGradient(x, y + 4 * s, 0, x, y + 4 * s, w * 0.7)
  lg.addColorStop(0, `rgba(255,190,120,${0.22 * f})`)
  lg.addColorStop(1, 'rgba(255,170,100,0)')
  c.fillStyle = lg
  c.beginPath()
  c.ellipse(x, y + 6 * s, w * 0.7, 22 * s, 0, 0, Math.PI * 2)
  c.fill()
  c.restore()
}

/** 休憩中：焚き火の上にやかんをかけて、湯気を出す */
export function drawKettle(c: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, steam: number) {
  line(c, [x - 26 * s, y + 4 * s, x, y - 62 * s, x + 26 * s, y + 4 * s], '#2d2f36', 2 * s)
  line(c, [x, y - 62 * s, x, y - 46 * s], '#555', 1 * s)
  c.fillStyle = '#3d4450'
  c.beginPath()
  c.ellipse(x, y - 38 * s, 10 * s, 8 * s, 0, 0, Math.PI * 2)
  c.fill()
  rr(c, x - 4 * s, y - 48 * s, 8 * s, 3 * s, 1 * s, '#3d4450')
  line(c, [x + 8 * s, y - 40 * s, x + 16 * s, y - 46 * s], '#3d4450', 2.5 * s)
  if (steam <= 0) return
  c.strokeStyle = `rgba(225,230,240,${0.16 * steam})`
  c.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const ph = (t * 0.45 + i / 4) % 1
    const yy = y - 46 * s - ph * 40 * s
    c.lineWidth = (2.5 + ph * 4) * s
    c.globalAlpha = 1 - ph
    c.beginPath()
    c.moveTo(x + 16 * s + Math.sin(t + i) * 3 * s, yy)
    c.quadraticCurveTo(x + 20 * s + Math.sin(t * 1.3 + i) * 6 * s, yy - 8 * s, x + 18 * s + Math.cos(t + i) * 6 * s, yy - 14 * s)
    c.stroke()
  }
  c.globalAlpha = 1
}

/**
 * 竹の釣りざお。二股の枝の竿受けに立てかけて、糸の先に浮きをつける。
 * (bx, by) = 竿の根元、(tx, ty) = 竿先、(fx, fy) = 浮きの位置、bend = 魚がかかったときのしなり（0〜1）
 */
export function drawRod(c: CanvasRenderingContext2D, bx: number, by: number, tx: number, ty: number, fx: number, fy: number, s: number, t: number, bend: number, onWater: boolean) {
  // 竿受け（二股の枝）
  const hx = bx + (tx - bx) * 0.28
  const hy = by + 2 * s
  c.strokeStyle = '#4a3526'
  c.lineCap = 'round'
  c.lineWidth = 2.2 * s
  c.beginPath()
  c.moveTo(hx, hy)
  c.lineTo(hx, hy - 14 * s)
  c.moveTo(hx, hy - 10 * s)
  c.lineTo(hx - 4 * s, hy - 17 * s)
  c.moveTo(hx, hy - 10 * s)
  c.lineTo(hx + 4 * s, hy - 17 * s)
  c.stroke()
  // 竿：根元は太く、先にいくほど細い竹。魚がかかると先がしなる
  const ctrlX = bx + (tx - bx) * 0.6
  const ctrlY = by + (ty - by) * 0.6 + bend * 14 * s
  const tipX = tx + bend * 6 * s
  const tipY = ty + bend * 18 * s
  const segs = 14
  let px = bx
  let py = by
  for (let i = 1; i <= segs; i++) {
    const u = i / segs
    const v = 1 - u
    const x = v * v * bx + 2 * v * u * ctrlX + u * u * tipX
    const y = v * v * by + 2 * v * u * ctrlY + u * u * tipY
    c.strokeStyle = i <= 3 ? '#5a3f2a' : '#a8875a'
    c.lineWidth = (3 - 2.3 * u) * s
    c.beginPath()
    c.moveTo(px, py)
    c.lineTo(x, y)
    c.stroke()
    // 竹の節
    if (i > 3 && i % 3 === 0) {
      c.strokeStyle = '#6e5435'
      c.lineWidth = (3.6 - 2.6 * u) * s
      c.beginPath()
      c.moveTo(x - 0.4 * s, y - 0.4 * s)
      c.lineTo(x + 0.4 * s, y + 0.4 * s)
      c.stroke()
    }
    px = x
    py = y
  }
  // 焚き火側からの、あたたかい照り返し
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.strokeStyle = 'rgba(255,170,90,0.12)'
  c.lineWidth = 1 * s
  c.beginPath()
  c.moveTo(bx, by - 1 * s)
  c.quadraticCurveTo(ctrlX, ctrlY - 1 * s, tipX, tipY - 1 * s)
  c.stroke()
  c.restore()
  // 糸：竿先から浮きまで、少したるませる。ゆっくり揺れる
  const sway = Math.sin(t * 0.9) * 2 * s
  c.strokeStyle = 'rgba(225,228,236,0.38)'
  c.lineWidth = 0.6 * s
  c.beginPath()
  c.moveTo(tipX, tipY)
  c.quadraticCurveTo((tipX + fx) / 2 + sway, Math.max(tipY, fy) + 8 * s * (1 - bend), fx, fy - 3 * s)
  c.stroke()
  if (!onWater) return
  // 浮き（上が赤、下が白）と水面の映り込み
  c.fillStyle = '#d8573e'
  c.beginPath()
  c.ellipse(fx, fy - 3.2 * s, 2.2 * s, 3 * s, 0, Math.PI, 0)
  c.fill()
  c.fillStyle = '#efe9dc'
  c.beginPath()
  c.ellipse(fx, fy - 3.2 * s, 2.2 * s, 2 * s, 0, 0, Math.PI)
  c.fill()
  c.strokeStyle = 'rgba(30,25,20,0.8)'
  c.lineWidth = 0.6 * s
  c.beginPath()
  c.moveTo(fx, fy - 6.2 * s)
  c.lineTo(fx, fy - 8.5 * s)
  c.stroke()
  c.fillStyle = 'rgba(216,87,62,0.18)'
  c.beginPath()
  c.ellipse(fx, fy + 2 * s, 2.4 * s, 1.2 * s, 0, 0, Math.PI * 2)
  c.fill()
  // 浮きのまわりの小さな波紋
  const k = (t * 0.6) % 1
  c.strokeStyle = `rgba(200,212,235,${0.25 * (1 - k)})`
  c.lineWidth = 0.7 * s
  c.beginPath()
  c.ellipse(fx, fy, (3 + k * 9) * s, (1 + k * 3) * s, 0, 0, Math.PI * 2)
  c.stroke()
}
