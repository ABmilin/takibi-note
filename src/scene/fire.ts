// 焚き火の描画（炎・薪・火の粉・まわりの明かり）
import { clamp, fbm, noise } from './util'

export interface Ember {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  seed: number
}

/** 炎の明るさのゆらぎ（テントの灯りや地面の明かりも、これに合わせて揺らす） */
export function fireFlicker(t: number): number {
  return 0.82 + 0.18 * fbm(t * 2.2)
}

/** 下に組んだ薪 */
export function drawLogs(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, extra: number) {
  ctx.save()
  ctx.translate(x, y)
  const log = (angle: number, len: number, dy: number, color: string) => {
    ctx.save()
    ctx.translate(0, dy)
    ctx.rotate(angle)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(-len / 2, -4.5 * s, len, 9 * s, 4.5 * s)
    ctx.fill()
    // 切り口
    ctx.fillStyle = '#8a6448'
    ctx.beginPath()
    ctx.ellipse(len / 2 - 1 * s, 0, 3 * s, 4.2 * s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  log(-0.32, 62 * s, 0, '#4a3022')
  log(0.32, 62 * s, 0, '#55372a')
  // くべた薪（その日のポモドーロの数ぶん、少しずつ積まれる。最大6本）
  const n = Math.min(extra, 6)
  for (let i = 0; i < n; i++) {
    const a = (i % 2 === 0 ? -1 : 1) * (0.15 + 0.12 * ((i * 37) % 5) / 5)
    log(a, (44 - i * 2) * s, -5 * s - i * 2.2 * s, i % 2 ? '#4f3326' : '#5a3b2b')
  }
  // 燃えている芯のあたり
  const g = ctx.createRadialGradient(0, -6 * s, 0, 0, -6 * s, 26 * s)
  g.addColorStop(0, 'rgba(255,170,70,0.9)')
  g.addColorStop(1, 'rgba(255,90,30,0)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(0, -5 * s, 26 * s, 9 * s, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/**
 * 炎：何本かの「舌」を重ねて描く。
 * それぞれの舌の高さ・先端の揺れを別々のゆらぎで動かすと、自然な揺れになる。
 */
/** 炎の色（r,g,b の文字列） */
export interface FlameColors {
  outer: string
  mid: string
  core: string
  glow: string
  ember: string
}
export const DEFAULT_FLAME: FlameColors = { outer: '230,70,25', mid: '255,140,45', core: '255,225,150', glow: '255,150,70', ember: '255,170,70' }

export function drawFlames(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, power: number, col: FlameColors = DEFAULT_FLAME) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const layers = [
    { n: 7, h: 64, w: 15, spread: 34, c0: `rgba(${col.outer},0.55)`, c1: `rgba(${col.mid},0.3)`, speed: 1.3 },
    { n: 6, h: 50, w: 11, spread: 24, c0: `rgba(${col.mid},0.6)`, c1: `rgba(${col.core},0.25)`, speed: 1.7 },
    { n: 4, h: 30, w: 8, spread: 13, c0: `rgba(${col.core},0.75)`, c1: 'rgba(255,250,235,0.25)', speed: 2.2 },
  ]
  layers.forEach((L, li) => {
    for (let i = 0; i < L.n; i++) {
      const u = L.n === 1 ? 0 : i / (L.n - 1) - 0.5
      const seed = li * 31 + i * 7.3
      const bell = 1 - Math.abs(u) * 1.3
      const h = L.h * s * power * (0.55 + 0.45 * bell) * (0.72 + 0.5 * fbm(t * L.speed + seed))
      const w = L.w * s * (0.8 + 0.3 * noise(t * 0.7 + seed)) * Math.sqrt(power)
      const bx = x + u * L.spread * s * 2
      const sway = (fbm(t * 1.1 + seed * 1.7) - 0.5) * 22 * s + (noise(t * 0.25) - 0.5) * 8 * s
      const tipX = bx + sway
      const tipY = y - h
      const g = ctx.createLinearGradient(0, y, 0, tipY)
      g.addColorStop(0, L.c0)
      g.addColorStop(0.55, L.c1)
      g.addColorStop(1, `rgba(${col.core},0)`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(bx - w, y)
      ctx.bezierCurveTo(bx - w * 1.1, y - h * 0.35, tipX - w * 0.5 + sway * 0.2, y - h * 0.7, tipX, tipY)
      ctx.bezierCurveTo(tipX + w * 0.5 + sway * 0.2, y - h * 0.7, bx + w * 1.1, y - h * 0.35, bx + w, y)
      ctx.closePath()
      ctx.fill()
    }
  })
  ctx.restore()
}

/** 焚き火まわりの地面と景色を照らす明かり */
export function drawFireGlow(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, flicker: number, power: number, glow = DEFAULT_FLAME.glow) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const r = 230 * s * (0.9 + 0.15 * power)
  const g = ctx.createRadialGradient(x, y - 18 * s, 0, x, y - 18 * s, r)
  const a = 0.2 * flicker * clamp(power, 0.8, 1.6)
  g.addColorStop(0, `rgba(${glow},${a})`)
  g.addColorStop(0.35, `rgba(${glow},${a * 0.4})`)
  g.addColorStop(1, `rgba(${glow},0)`)
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - 18 * s - r, r * 2, r * 2)
  ctx.restore()
}

export function spawnEmber(x: number, y: number, s: number, burst = false): Ember {
  const max = 1.4 + Math.random() * (burst ? 2.2 : 1.8)
  return {
    x: x + (Math.random() - 0.5) * 26 * s,
    y: y - 20 * s,
    vx: (Math.random() - 0.5) * (burst ? 50 : 14) * s,
    vy: -(28 + Math.random() * (burst ? 70 : 38)) * s,
    life: 0,
    max,
    size: (0.7 + Math.random() * 1.1) * s,
    seed: Math.random() * 100,
  }
}

export function updateDrawEmbers(ctx: CanvasRenderingContext2D, embers: Ember[], dt: number, t: number, s: number, ember = DEFAULT_FLAME.ember) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = embers.length - 1; i >= 0; i--) {
    const e = embers[i]
    e.life += dt
    if (e.life > e.max) {
      embers.splice(i, 1)
      continue
    }
    e.vx += (noise(t * 1.5 + e.seed) - 0.5) * 40 * s * dt
    e.vy *= 1 - 0.25 * dt
    e.x += e.vx * dt
    e.y += e.vy * dt
    const k = 1 - e.life / e.max
    const a = k * (0.6 + 0.4 * noise(t * 8 + e.seed))
    ctx.fillStyle = `rgba(${ember},${a * (0.5 + 0.5 * k)})`
    ctx.beginPath()
    ctx.arc(e.x, e.y, e.size * (0.6 + 0.4 * k), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
