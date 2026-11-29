// 季節のイベントの飾り（クリスマス・お正月・七夕・ハロウィン・お月見・誕生日）
import type { SeasonEvent } from '../lib/sky'
import type { Layout } from './layout'

type C = CanvasRenderingContext2D

function glowDot(c: C, x: number, y: number, r: number, col: string, a: number) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  const g = c.createRadialGradient(x, y, 0, x, y, r * 4)
  g.addColorStop(0, `rgba(${col},${a * 0.5})`)
  g.addColorStop(1, `rgba(${col},0)`)
  c.fillStyle = g
  c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8)
  c.restore()
  c.fillStyle = `rgba(${col},${a})`
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

/** 木やテントに付ける飾り（道具より奥に描く） */
export function drawEventBack(c: C, ev: SeasonEvent, L: Layout, t: number) {
  if (!ev) return
  const { s, treeL, tent } = L
  if (ev === 'christmas') {
    // 左の木にオーナメントと、てっぺんに星
    const cols = ['220,90,80', '230,190,90', '120,170,220', '200,120,190']
    for (let i = 0; i < 14; i++) {
      const u = 0.15 + (i / 14) * 0.65
      const half = treeL.h * 0.24 * (1 - u) * 0.8
      const x = treeL.x + Math.sin(i * 2.4) * half
      const y = treeL.y - treeL.h * u
      glowDot(c, x, y, 2.4 * s, cols[i % cols.length], 0.75 + 0.25 * Math.sin(t * 1.5 + i))
    }
    const sx = treeL.x
    const sy = treeL.y - treeL.h - 4 * s
    c.fillStyle = '#f3d27a'
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const r = (i % 2 ? 3.5 : 8) * s
      c.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r)
    }
    c.closePath()
    c.fill()
    glowDot(c, sx, sy, 2 * s, '255,220,140', 0.6)
  }
  if (ev === 'birthday') {
    // テントの上から木へ、色とりどりの旗
    const ax = tent.x
    const ay = tent.y - tent.h
    const bx = treeL.x + 8 * s
    const by = treeL.y - treeL.h * 0.5
    const cols = ['#e07a5f', '#f2cc8f', '#81b29a', '#7aa5d8', '#c98bb9']
    c.strokeStyle = 'rgba(30,30,40,0.8)'
    c.lineWidth = 0.8 * s
    c.beginPath()
    for (let i = 0; i <= 20; i++) {
      const u = i / 20
      const x = ax + (bx - ax) * u
      const y = ay + (by - ay) * u + Math.sin(Math.PI * u) * 22 * s
      if (i) c.lineTo(x, y)
      else c.moveTo(x, y)
    }
    c.stroke()
    for (let i = 1; i < 10; i++) {
      const u = i / 10
      const x = ax + (bx - ax) * u
      const y = ay + (by - ay) * u + Math.sin(Math.PI * u) * 22 * s
      const sway = Math.sin(t * 2 + i) * 1.5 * s
      c.fillStyle = cols[i % cols.length]
      c.beginPath()
      c.moveTo(x - 4 * s, y)
      c.lineTo(x + 4 * s, y)
      c.lineTo(x + sway, y + 9 * s)
      c.closePath()
      c.fill()
    }
  }
}

/** 地面に置く飾り（道具と一緒に描く）。y は地面の位置 */
export function eventGroundItems(ev: SeasonEvent, L: Layout): { x: number; y: number; draw: (c: C, t: number) => void }[] {
  if (!ev) return []
  const { s, tent, fire, W, H } = L
  if (ev === 'newyear') {
    // 門松（テントの左）
    const x = tent.x - tent.w * 0.62
    const y = tent.y + 6 * s
    return [
      {
        x,
        y,
        draw: (c) => {
          c.fillStyle = '#6b5a3a'
          c.fillRect(x - 10 * s, y - 14 * s, 20 * s, 14 * s)
          c.fillStyle = '#4f8a52'
          for (const [dx, h] of [[-4, 40], [0, 50], [4, 34]]) {
            c.beginPath()
            c.moveTo(x + (dx - 2.5) * s, y - 14 * s)
            c.lineTo(x + (dx - 2.5) * s, y - h * s)
            c.lineTo(x + (dx + 2.5) * s, y - (h + 5) * s)
            c.lineTo(x + (dx + 2.5) * s, y - 14 * s)
            c.fill()
          }
          c.fillStyle = '#3e6e45'
          c.beginPath()
          c.ellipse(x, y - 15 * s, 13 * s, 5 * s, 0, 0, Math.PI * 2)
          c.fill()
        },
      },
    ]
  }
  if (ev === 'tanabata') {
    // 笹と短冊（左の木の近く）
    const x = W * 0.1
    const y = H * 0.9
    return [
      {
        x,
        y,
        draw: (c, t) => {
          c.strokeStyle = '#5f8a4a'
          c.lineWidth = 2 * s
          c.beginPath()
          c.moveTo(x, y)
          c.quadraticCurveTo(x + 6 * s, y - 40 * s, x - 2 * s, y - 80 * s)
          c.stroke()
          const cols = ['#e07a7a', '#f2d27a', '#7ab0e0', '#9ad07a', '#c99ad8']
          for (let i = 0; i < 9; i++) {
            const yy = y - 20 * s - i * 7 * s
            const xx = x + (i % 2 ? 9 : -9) * s + Math.sin(t * 1.4 + i) * 1.5 * s
            c.fillStyle = '#4f7a3e'
            c.beginPath()
            c.ellipse(xx, yy, 7 * s, 2 * s, i % 2 ? 0.4 : -0.4, 0, Math.PI * 2)
            c.fill()
            if (i % 2 === 0) {
              c.fillStyle = cols[i % cols.length]
              c.fillRect(xx - 1.5 * s, yy + 2 * s, 3 * s, 8 * s)
            }
          }
        },
      },
    ]
  }
  if (ev === 'halloween') {
    // かぼちゃのランタン（焚き火の左）
    const x = fire.x - 62 * s
    const y = fire.y + 2 * s
    return [
      {
        x,
        y,
        draw: (c, t) => {
          c.fillStyle = '#d0782f'
          c.beginPath()
          c.ellipse(x, y - 8 * s, 11 * s, 8.5 * s, 0, 0, Math.PI * 2)
          c.fill()
          c.fillStyle = '#4f6a2f'
          c.fillRect(x - 1.5 * s, y - 19 * s, 3 * s, 4 * s)
          const f = 0.75 + 0.25 * Math.sin(t * 6)
          c.fillStyle = `rgba(255,210,110,${f})`
          c.beginPath()
          c.moveTo(x - 6 * s, y - 11 * s)
          c.lineTo(x - 3 * s, y - 13 * s)
          c.lineTo(x - 2 * s, y - 9 * s)
          c.moveTo(x + 6 * s, y - 11 * s)
          c.lineTo(x + 3 * s, y - 13 * s)
          c.lineTo(x + 2 * s, y - 9 * s)
          c.fill()
          c.fillRect(x - 5 * s, y - 6 * s, 10 * s, 2 * s)
          glowDot(c, x, y - 8 * s, 1, '255,180,90', 0.2)
        },
      },
    ]
  }
  if (ev === 'tsukimi') {
    // お月見だんごとすすき
    const x = W * 0.43
    const y = H * 0.95
    return [
      {
        x,
        y,
        draw: (c, t) => {
          c.fillStyle = '#8a6a48'
          c.fillRect(x - 10 * s, y - 6 * s, 20 * s, 6 * s)
          c.fillStyle = '#efe8d8'
          const balls = [[-6, 9], [0, 9], [6, 9], [-3, 15], [3, 15], [0, 21]]
          for (const [dx, dy] of balls) {
            c.beginPath()
            c.arc(x + dx * s, y - dy * s, 3.2 * s, 0, Math.PI * 2)
            c.fill()
          }
          c.strokeStyle = '#b8a878'
          c.lineWidth = 1 * s
          for (let i = 0; i < 4; i++) {
            const bx = x + 18 * s + i * 3 * s
            const sw = Math.sin(t * 0.9 + i) * 3 * s
            c.beginPath()
            c.moveTo(bx, y)
            c.quadraticCurveTo(bx + 2 * s, y - 20 * s, bx + 6 * s + sw, y - 36 * s)
            c.stroke()
          }
        },
      },
    ]
  }
  return []
}
