// お客さん（動物）とねこの描画。どれもオリジナルのシンプルな形。
// (x, y) は足もと（地面に接するところ）。facing = 1 なら右向き、-1 なら左向き。

type C = CanvasRenderingContext2D

function eye(c: C, x: number, y: number, r: number, glow = false) {
  if (glow) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.fillStyle = 'rgba(255,220,150,0.25)'
    c.beginPath()
    c.arc(x, y, r * 2.4, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }
  c.fillStyle = glow ? '#f3d58a' : '#15110e'
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

function shadow(c: C, x: number, y: number, w: number) {
  c.fillStyle = 'rgba(0,0,0,0.28)'
  c.beginPath()
  c.ellipse(x, y, w, w * 0.22, 0, 0, Math.PI * 2)
  c.fill()
}

/** 歩いているときは walk に時間を入れると、体が少し上下する */
export function drawVisitor(c: C, key: string, x: number, y: number, s: number, t: number, facing: number, walking: boolean) {
  const bob = walking ? Math.abs(Math.sin(t * 9)) * 1.6 * s : Math.sin(t * 1.4) * 0.4 * s
  c.save()
  c.translate(x, y)
  c.scale(facing, 1)
  switch (key) {
    case 'tanuki': {
      shadow(c, 0, 0, 16 * s)
      c.translate(0, -bob)
      // しっぽ（しま模様）
      c.fillStyle = '#5b4a3c'
      c.beginPath()
      c.ellipse(-15 * s, -9 * s, 8 * s, 4.5 * s, -0.5, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#2d241d'
      c.fillRect(-19 * s, -12 * s, 2.2 * s, 6 * s)
      // 体
      c.fillStyle = '#6e5b4a'
      c.beginPath()
      c.ellipse(0, -10 * s, 13 * s, 9 * s, 0, 0, Math.PI * 2)
      c.fill()
      // 頭
      c.beginPath()
      c.arc(11 * s, -17 * s, 7.5 * s, 0, Math.PI * 2)
      c.fill()
      c.beginPath()
      c.arc(7 * s, -24 * s, 2.6 * s, 0, Math.PI * 2)
      c.arc(14 * s, -24 * s, 2.6 * s, 0, Math.PI * 2)
      c.fill()
      // 目のまわりの黒いもよう
      c.fillStyle = '#2d241d'
      c.beginPath()
      c.ellipse(13 * s, -17 * s, 5 * s, 2.6 * s, 0, 0, Math.PI * 2)
      c.fill()
      eye(c, 14.5 * s, -17.5 * s, 1 * s, true)
      c.fillStyle = '#d8c8b0'
      c.beginPath()
      c.ellipse(16 * s, -13.5 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2)
      c.fill()
      // 足
      c.fillStyle = '#2d241d'
      for (const fx of [-7, 6]) c.fillRect(fx * s, -3 * s, 3 * s, 3 * s + (walking ? Math.sin(t * 9 + fx) * 0.8 * s : 0))
      break
    }
    case 'rabbit': {
      shadow(c, 0, 0, 11 * s)
      c.translate(0, -bob * 2)
      c.fillStyle = '#b9b3aa'
      c.beginPath()
      c.ellipse(-2 * s, -7 * s, 9 * s, 7 * s, 0, 0, Math.PI * 2)
      c.fill()
      c.beginPath()
      c.arc(6 * s, -13 * s, 5 * s, 0, Math.PI * 2)
      c.fill()
      // 耳
      c.beginPath()
      c.ellipse(4 * s, -23 * s, 1.8 * s, 6.5 * s, -0.25, 0, Math.PI * 2)
      c.ellipse(8 * s, -22 * s, 1.8 * s, 6 * s, 0.15 + Math.sin(t * 2) * 0.08, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#e9e4dc'
      c.beginPath()
      c.arc(-10 * s, -7 * s, 2.6 * s, 0, Math.PI * 2)
      c.fill()
      eye(c, 8 * s, -14 * s, 1 * s)
      break
    }
    case 'hedgehog': {
      shadow(c, 0, 0, 11 * s)
      c.translate(0, -bob)
      c.fillStyle = '#4e3f33'
      c.beginPath()
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI
        const r = (i % 2 ? 9 : 12) * s
        c.lineTo(Math.cos(a) * r - 1 * s, Math.sin(a) * r * 0.8 - 3 * s)
      }
      c.closePath()
      c.fill()
      c.fillStyle = '#a58b70'
      c.beginPath()
      c.ellipse(8 * s, -4 * s, 5 * s, 3.6 * s, 0, 0, Math.PI * 2)
      c.fill()
      eye(c, 9.5 * s, -5 * s, 0.9 * s)
      c.fillStyle = '#2a1e18'
      c.beginPath()
      c.arc(13 * s, -3.6 * s, 1.1 * s, 0, Math.PI * 2)
      c.fill()
      break
    }
    case 'fox': {
      shadow(c, 0, 0, 16 * s)
      c.translate(0, -bob)
      // しっぽ
      c.fillStyle = '#b5652f'
      c.beginPath()
      c.ellipse(-17 * s, -11 * s, 10 * s, 4.5 * s, -0.4 + Math.sin(t * 1.6) * 0.15, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#e8ddd0'
      c.beginPath()
      c.arc(-25 * s, -15 * s, 3 * s, 0, Math.PI * 2)
      c.fill()
      // 体と足
      c.fillStyle = '#b5652f'
      c.beginPath()
      c.ellipse(0, -13 * s, 12 * s, 6.5 * s, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#3a2418'
      for (const fx of [-8, -4, 5, 9]) c.fillRect(fx * s, -8 * s, 2 * s, 8 * s + (walking ? Math.sin(t * 9 + fx) * 1 * s : 0))
      // 頭
      c.fillStyle = '#b5652f'
      c.beginPath()
      c.moveTo(9 * s, -16 * s)
      c.lineTo(21 * s, -20 * s)
      c.lineTo(10 * s, -26 * s)
      c.closePath()
      c.fill()
      c.beginPath()
      c.moveTo(10 * s, -24 * s)
      c.lineTo(11 * s, -32 * s)
      c.lineTo(15 * s, -24 * s)
      c.fill()
      eye(c, 14 * s, -22 * s, 0.9 * s, true)
      break
    }
    case 'owl': {
      // 木の枝にとまる
      c.strokeStyle = '#1a140f'
      c.lineWidth = 3 * s
      c.beginPath()
      c.moveTo(-14 * s, 0)
      c.lineTo(16 * s, 2 * s)
      c.stroke()
      c.fillStyle = '#6a5848'
      c.beginPath()
      c.ellipse(0, -11 * s, 8 * s, 11 * s, 0, 0, Math.PI * 2)
      c.fill()
      c.beginPath()
      c.moveTo(-6 * s, -18 * s)
      c.lineTo(-5 * s, -24 * s)
      c.lineTo(-2 * s, -19 * s)
      c.moveTo(6 * s, -18 * s)
      c.lineTo(5 * s, -24 * s)
      c.lineTo(2 * s, -19 * s)
      c.fill()
      c.fillStyle = '#9c8670'
      c.beginPath()
      c.ellipse(0, -7 * s, 5 * s, 6 * s, 0, 0, Math.PI * 2)
      c.fill()
      const blink = Math.sin(t * 0.7) > 0.97
      if (blink) {
        c.strokeStyle = '#1a140f'
        c.lineWidth = 1 * s
        c.beginPath()
        c.moveTo(-5 * s, -15 * s)
        c.lineTo(-1.5 * s, -15 * s)
        c.moveTo(1.5 * s, -15 * s)
        c.lineTo(5 * s, -15 * s)
        c.stroke()
      } else {
        eye(c, -3.2 * s, -15 * s, 2 * s, true)
        eye(c, 3.2 * s, -15 * s, 2 * s, true)
      }
      break
    }
    case 'deer': {
      shadow(c, 0, 0, 20 * s)
      c.translate(0, -bob)
      c.fillStyle = '#7a5a40'
      c.beginPath()
      c.ellipse(0, -26 * s, 16 * s, 8 * s, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#5a412e'
      for (const fx of [-11, -7, 8, 12]) c.fillRect(fx * s, -22 * s, 2 * s, 22 * s)
      c.fillStyle = '#7a5a40'
      c.beginPath()
      c.moveTo(11 * s, -30 * s)
      c.lineTo(18 * s, -46 * s)
      c.lineTo(23 * s, -44 * s)
      c.lineTo(17 * s, -28 * s)
      c.fill()
      c.beginPath()
      c.ellipse(23 * s, -46 * s, 6 * s, 3.4 * s, 0.4, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#c9b49a'
      c.lineWidth = 1.2 * s
      c.beginPath()
      c.moveTo(20 * s, -49 * s)
      c.lineTo(17 * s, -58 * s)
      c.lineTo(13 * s, -61 * s)
      c.moveTo(17 * s, -58 * s)
      c.lineTo(20 * s, -63 * s)
      c.stroke()
      c.fillStyle = '#e8dccb'
      for (let i = 0; i < 5; i++) {
        c.beginPath()
        c.arc((-8 + i * 4) * s, (-28 + (i % 2) * 2) * s, 0.9 * s, 0, Math.PI * 2)
        c.fill()
      }
      eye(c, 24 * s, -47 * s, 0.9 * s)
      break
    }
  }
  c.restore()
}

export type CatPose = 'sleep' | 'sit' | 'loaf'

/** ねこ。react は「さわられてからの秒数」（しっぽを振る） */
export function drawCat(c: C, x: number, y: number, s: number, t: number, pose: CatPose, react: number) {
  const col = '#3d3a3a'
  const wag = react < 2.5 ? Math.sin(react * 10) * 0.5 : Math.sin(t * 0.8) * 0.12
  c.save()
  c.translate(x, y)
  c.fillStyle = 'rgba(0,0,0,0.28)'
  c.beginPath()
  c.ellipse(0, 0, 14 * s, 3 * s, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = col
  c.strokeStyle = col
  c.lineCap = 'round'
  const ears = (hx: number, hy: number) => {
    c.beginPath()
    c.moveTo(hx - 4 * s, hy - 3 * s)
    c.lineTo(hx - 2.5 * s, hy - 8.5 * s)
    c.lineTo(hx - 0.2 * s, hy - 4 * s)
    c.moveTo(hx + 0.5 * s, hy - 4 * s)
    c.lineTo(hx + 3 * s, hy - 8 * s)
    c.lineTo(hx + 4.2 * s, hy - 2.5 * s)
    c.fill()
  }
  if (pose === 'sleep') {
    const b = 1 + Math.sin(t * 1.1) * 0.03
    c.beginPath()
    c.ellipse(0, -6 * s * b, 13 * s, 6.5 * s * b, 0, 0, Math.PI * 2)
    c.fill()
    c.beginPath()
    c.arc(10 * s, -8 * s, 5 * s, 0, Math.PI * 2)
    c.fill()
    ears(10.5 * s, -9 * s)
    c.lineWidth = 3 * s
    c.beginPath()
    c.moveTo(-12 * s, -4 * s)
    c.quadraticCurveTo(-18 * s, -1 * s + wag * 4 * s, -10 * s, -0.5 * s)
    c.stroke()
    if (react < 2.5) {
      eye(c, 9 * s, -9 * s, 0.8 * s, true)
      eye(c, 12.5 * s, -9 * s, 0.8 * s, true)
    }
  } else {
    // すわる・香箱座り
    const sit = pose === 'sit'
    c.beginPath()
    c.ellipse(0, sit ? -10 * s : -6 * s, sit ? 7.5 * s : 10 * s, sit ? 10 * s : 6.5 * s, 0, 0, Math.PI * 2)
    c.fill()
    const hx = sit ? 1 * s : 7 * s
    const hy = sit ? -22 * s : -12 * s
    c.beginPath()
    c.arc(hx, hy, 5.2 * s, 0, Math.PI * 2)
    c.fill()
    ears(hx, hy)
    const blink = Math.sin(t * 0.5) > 0.96
    if (!blink) {
      eye(c, hx - 2 * s, hy - 0.5 * s, 0.9 * s, true)
      eye(c, hx + 2 * s, hy - 0.5 * s, 0.9 * s, true)
    }
    c.lineWidth = 2.6 * s
    c.beginPath()
    c.moveTo(-6 * s, -2 * s)
    c.quadraticCurveTo(-16 * s, -2 * s + wag * 6 * s, -14 * s - wag * 4 * s, -12 * s)
    c.stroke()
  }
  c.restore()
}

/** 休憩中のマシュマロ（串にさして焚き火の上へ） */
export function drawMarshmallow(c: C, fx: number, fy: number, s: number, t: number, color: string, progress: number) {
  const ex = fx + 14 * s + Math.sin(t * 0.9) * 2 * s
  const ey = fy - 44 * s + Math.cos(t * 1.1) * 1.5 * s
  c.strokeStyle = '#6b5440'
  c.lineWidth = 1.4 * s
  c.beginPath()
  c.moveTo(fx + 66 * s, fy + 4 * s)
  c.lineTo(ex, ey)
  c.stroke()
  // 白 → 結果の色へ、休憩が進むにつれて少しずつ変わる
  const w = [242, 234, 216]
  const r = parseInt(color.slice(1, 3), 16)
  const g = parseInt(color.slice(3, 5), 16)
  const b = parseInt(color.slice(5, 7), 16)
  const k = Math.min(1, progress * 1.3)
  c.fillStyle = `rgb(${w[0] + (r - w[0]) * k},${w[1] + (g - w[1]) * k},${w[2] + (b - w[2]) * k})`
  c.beginPath()
  c.roundRect(ex - 5 * s, ey - 4 * s, 9 * s, 8 * s, 3 * s)
  c.fill()
}
