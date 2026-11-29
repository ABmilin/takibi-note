// イルミネーション（電球の並び）の位置と描画
import type { Layout } from './layout'

type Pt = { x: number; y: number }

function catenary(a: Pt, b: Pt, sag: number, n: number): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u + Math.sin(Math.PI * u) * sag }
  })
}

/** 木に巻きつける電球（u0〜u1 は木の高さに対する範囲） */
function treeWrap(tree: { x: number; y: number; h: number }, u0: number, u1: number, n: number): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1)
    const u = u0 + (u1 - u0) * v
    const halfW = tree.h * 0.24 * (1 - u) + 2
    const side = Math.sin(v * Math.PI * 5)
    out.push({ x: tree.x + side * halfW * 0.85, y: tree.y - tree.h * u })
  }
  return out
}

export function lightPoints(key: string, L: Layout): Pt[] {
  const { tent, treeL, treeR, s, fire, stream } = L
  const apex = { x: tent.x, y: tent.y - tent.h }
  switch (key) {
    case 'tentFront': {
      const left = catenary({ x: tent.x - tent.w / 2, y: tent.y - 2 * s }, apex, -6 * s, 6)
      const right = catenary(apex, { x: tent.x + tent.w / 2, y: tent.y - 2 * s }, -6 * s, 6)
      return [...left, ...right]
    }
    case 'jars':
      return [
        { x: fire.x - 56 * s, y: fire.y + 4 * s },
        { x: fire.x + 60 * s, y: fire.y - 2 * s },
        { x: fire.x + 48 * s, y: fire.y + 14 * s },
      ]
    case 'treeLeft':
      return treeWrap(treeL, 0.12, 0.45, 9)
    case 'treeRight':
      return treeWrap(treeR, 0.12, 0.45, 8)
    case 'treeLeft2':
      return treeWrap(treeL, 0.48, 0.82, 7)
    case 'treeRight2':
      return treeWrap(treeR, 0.48, 0.82, 6)
    case 'path':
      return Array.from({ length: 6 }, (_, i) => ({ x: tent.x + 6 * s + i * 7 * s, y: L.H - 4 * s - i * ((L.H - tent.y - 12 * s) / 6) }))
    case 'tentRidge':
      return catenary(apex, { x: treeL.x, y: treeL.y - treeL.h * 0.55 }, 18 * s, 8)
    case 'garland':
      return catenary({ x: treeL.x, y: treeL.y - treeL.h * 0.7 }, { x: treeR.x, y: treeR.y - treeR.h * 0.6 }, 36 * s, 16)
    case 'stream':
      return Array.from({ length: 8 }, (_, i) => {
        const u = (i + 0.5) / 8
        return {
          x: stream.x0 + (stream.x1 - stream.x0) * u - stream.w * 0.75,
          y: stream.y0 + (stream.y1 - stream.y0) * u,
        }
      })
  }
  return []
}

const COLORS = ['255,214,150', '255,190,120', '255,230,190']

export function drawLights(ctx: CanvasRenderingContext2D, keys: string[], L: Layout, t: number, low: boolean) {
  const s = L.s
  ctx.save()
  for (const key of keys) {
    const pts = lightPoints(key, L)
    // 電線
    if (pts.length > 2 && key !== 'jars' && key !== 'path' && key !== 'stream') {
      ctx.strokeStyle = 'rgba(15,15,20,0.6)'
      ctx.lineWidth = 0.8 * s
      ctx.beginPath()
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ctx.stroke()
    }
    ctx.globalCompositeOperation = 'lighter'
    pts.forEach((p, i) => {
      const seed = key.length * 13 + i * 2.7
      const tw = low ? 0.9 : 0.75 + 0.25 * Math.sin(t * 0.9 + seed)
      const col = COLORS[i % COLORS.length]
      const big = key === 'jars' ? 2.2 : 1
      const r = 9 * s * big
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
      g.addColorStop(0, `rgba(${col},${0.5 * tw})`)
      g.addColorStop(1, `rgba(${col},0)`)
      ctx.fillStyle = g
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2)
      ctx.fillStyle = `rgba(${col},${0.95 * tw})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, 1.5 * s * big, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.restore()
}
