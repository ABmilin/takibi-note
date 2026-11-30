// 背景のアニメーション全体を動かすクラス
// 夜空・星・月・流れ星・オーロラ → 山と木 → テント・イルミネーション → 道具と焚き火 → 季節の粒
import type { Constellation } from '../types'
import type { Season, SeasonEvent } from '../lib/sky'
import { drawEventBack, eventGroundItems } from './events'
import { BASE_STARS, METEOR_STEPS, STAR_STEPS, STARS_PER_STEP } from '../config/unlocks'
import { computeLayout, DEFAULT_SLOTS, type Layout } from './layout'
import { clamp, fbm, mixColor, noise, seeded } from './util'
import { DEFAULT_FLAME, drawFireGlow, drawFlames, drawLogs, fireFlicker, spawnEmber, updateDrawEmbers, type Ember, type FlameColors } from './fire'
import { drawKettle, drawRod, drawTent, ITEM_DRAW, ITEM_HIT } from './items'
import { drawLights } from './lights'
import { drawCat, drawMarshmallow, drawVisitor, type CatPose } from './creatures'
import { VISITORS } from '../config/fun'
import { pickWeighted } from '../lib/random'

export interface SceneInput {
  items: string[]
  lights: string[]
  starCount: number
  meteorSteps: number
  placements: Record<string, { x: number; y: number }>
  constellations: Constellation[]
  logsToday: number
  breakTime: boolean
  motion: 'normal' | 'low'
  moonPhase: number
  showerFactor: number
  season: Season
  /** ねこ（解放されていて、今日いるとき）。位置は画面に対する割合 */
  cat: { x: number; y: number; pose: CatPose } | null
  /** 休憩中に焼いているマシュマロ */
  marshmallow: { color: string; progress: number } | null
  /** 月をタップしたときに出す文字 */
  moonLabel: string
  /** 明るさ（0 = 夜, 1 = 昼）と朝焼け・夕焼けの強さ */
  light: number
  glow: number
  rain: boolean
  /** 雪（雨の代わりに降る） */
  snow: boolean
  /** 朝もや */
  fog: boolean
  /** くもり（本物の天気のとき） */
  cloudy: boolean
  /** 雷雨（本物の天気のとき。雷が多め） */
  storm: boolean
  event: SeasonEvent
  /** まだ拾っていない落とし物 */
  drop: { x: number; y: number; color: string } | null
  /** 焚き火・ねこの名前（空なら名前なし） */
  names: { fire: string; cat: string }
  /** 休憩中か（釣りができる） */
  canFish: boolean
  /** 炎の色 */
  flame: FlameColors
}

interface Star {
  x: number
  y: number
  r: number
  b: number
  tw: number
  ph: number
  tint: string
}

interface Meteor {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  len: number
  big: boolean
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  ph: number
  r: number
}

export type TapKind = 'wish' | 'visitor' | 'cat' | 'fire' | 'lantern' | 'tent' | 'moon' | 'water' | 'sky' | 'drop' | 'fish' | 'none'

export interface SceneCallbacks {
  onMeteor?: (big: boolean) => void
  onRare?: (key: string) => void
  /** お客さんが来たとき */
  onVisitor?: (key: string) => void
  /** 焚き火のひとことを選ぶ（idle = ときどき, tap = タップされたとき） */
  pickLine?: (kind: 'idle' | 'tap' | 'fishLater') => string
  /** お客さんが帰るときの落とし物（位置は画面に対する割合） */
  onDrop?: (visitorKey: string, x: number, y: number) => void
  /** 落とし物を拾った */
  onPick?: () => void
  /** 魚がかかった。結果の名前を返す */
  onFish?: () => string
  /** 景色が見えている横の範囲（左のメニューと右のパネルにかくれていないところ）。px */
  visibleArea?: () => { left: number; right: number }
  /** 雷が光った。delay 秒あとに音を鳴らす */
  onThunder?: (delay: number) => void
  /** 燃やす紙が焚き火に入った */
  onBurned?: () => void
}

interface Bubble {
  text: string
  x: number
  y: number
  start: number
  dur: number
  /** 焚き火のセリフは焚き火の上に出す */
  fire?: boolean
}

interface Visitor {
  key: string
  x: number
  y: number
  tx: number
  facing: number
  phase: 'in' | 'stay' | 'out'
  until: number
  alpha: number
}

const MAX_STARS = BASE_STARS + STAR_STEPS * STARS_PER_STEP

function makeStars(): Star[] {
  const r = seeded(20261130)
  const tints = ['235,240,255', '255,245,230', '220,230,255', '255,235,215']
  return Array.from({ length: MAX_STARS }, () => {
    const b = Math.pow(r(), 2.6)
    return {
      x: r(),
      y: Math.pow(r(), 1.15) * 0.6,
      r: 0.4 + b * 1.05,
      b: 0.22 + b * 0.78,
      tw: 0.4 + r() * 1.4,
      ph: r() * 10,
      tint: tints[Math.floor(r() * tints.length)],
    }
  })
}

export class Scene {
  private ctx: CanvasRenderingContext2D
  private L!: Layout
  private dpr = 1
  private sky?: HTMLCanvasElement
  private land?: HTMLCanvasElement
  private stars = makeStars()
  private meteors: Meteor[] = []
  private embers: Ember[] = []
  private particles: Particle[] = []
  private particleSeason: Season | null = null
  private input: SceneInput
  private raf = 0
  private lastFrame = 0
  private t = 0
  private nextMeteor = 8
  private flare = 0
  private logDrop: number | null = null
  private specialQueued = false
  private aurora: { start: number; dur: number } | null = null
  private nextAuroraCheck = 30
  private steam = 0
  private running = false
  private tentLevel = 1
  private lanternLevel: Record<string, number> = {}
  private bubbles: Bubble[] = []
  private ripples: { x: number; y: number; start: number }[] = []
  private sparkles: { x: number; y: number; start: number }[] = []
  private visitor: Visitor | null = null
  private nextVisitorCheck = 90
  private nextTalk = 45
  private catReactAt = -100
  private skyMeteors = { day: '', count: 0 }
  private skyKey = ''
  private rainDrops: { x: number; y: number; v: number; l: number }[] = []
  private fw: { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string; rocket: boolean; ty?: number }[] = []
  private fwQueue: number[] = []
  /** 花火が開いたとき（音を鳴らす） */
  onBurst?: () => void
  private fishing: { x: number; y: number; start: number; biteAt: number; done: boolean } | null = null
  private snowFlakes: { x: number; y: number; r: number; v: number; ph: number }[] = []
  private fogAmt = 0
  private rainbow: { start: number; dur: number } | null = null
  private wasRaining = false
  private nextThunder = 40
  private flash: { start: number } | null = null
  private papers: { start: number; x0: number; y0: number; rot: number; landed: boolean }[] = []
  editMode: 'none' | 'items' | 'constellation' = 'none'
  draftEdges: [number, number][] = []
  draftSelected: number | null = null
  dragOverride: { key: string; x: number; y: number } | null = null

  constructor(
    private canvas: HTMLCanvasElement,
    input: SceneInput,
    private cb: SceneCallbacks = {},
  ) {
    this.ctx = canvas.getContext('2d')!
    this.input = input
    this.resize()
  }

  setInput(input: SceneInput) {
    const motionChanged = input.motion !== this.input.motion
    // 雨が上がったとき、明るい時間なら虹が出る
    if (this.wasRaining && !input.rain && !input.snow && input.light > 0.35 && !this.rainbow) {
      this.rainbow = { start: this.t, dur: 100 }
      this.cb.onRare?.('rainbow')
    }
    this.wasRaining = input.rain
    this.input = input
    if (motionChanged) this.resize()
    // 空の明るさや天気が変わったら、空と地面を描き直す
    const key = this.lookKey()
    if (key !== this.skyKey) {
      this.sky = this.renderSky()
      this.land = this.renderLand()
    }
  }

  private lookKey() {
    const i = this.input
    return `${Math.round(i.light * 20)}-${Math.round(i.glow * 10)}-${i.rain}-${i.snow}-${i.cloudy}`
  }

  /** 雨か雪で、空が曇っているか */
  private get overcast() {
    return this.input.rain || this.input.snow || this.input.cloudy
  }

  resize() {
    // iPhone は開いた直後や向きを変えた直後に、高さを小さく教えてくることがある。
    // 大きいほうに合わせて、景色が画面の一番下まで届くようにする
    const W = Math.max(window.innerWidth, document.documentElement.clientWidth)
    const H = Math.max(window.innerHeight, document.documentElement.clientHeight)
    this.dpr = Math.min(window.devicePixelRatio || 1, this.input.motion === 'low' ? 1.5 : 2)
    this.canvas.width = Math.round(W * this.dpr)
    this.canvas.height = Math.round(H * this.dpr)
    this.canvas.style.width = W + 'px'
    this.canvas.style.height = H + 'px'
    this.L = computeLayout(W, H)
    this.sky = this.renderSky()
    this.land = this.renderLand()
    this.particleSeason = null
  }

  start() {
    if (this.running) return
    this.running = true
    this.lastFrame = performance.now()
    const loop = (now: number) => {
      if (!this.running) return
      this.raf = requestAnimationFrame(loop)
      const fps = this.input.motion === 'low' ? 20 : 30
      if (now - this.lastFrame < 1000 / fps - 2) return
      const dt = Math.min(0.1, (now - this.lastFrame) / 1000)
      this.lastFrame = now
      this.t += dt
      this.frame(dt)
    }
    this.raf = requestAnimationFrame(loop)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  /** ポモドーロが終わったとき：薪を1本くべる */
  addLog() {
    this.logDrop = this.t
  }

  /** その日のToDoを全部終えたとき：特別な流れ星 */
  specialMeteor() {
    this.specialQueued = true
  }

  // ---------- 編集（道具の配置・星座づくり） ----------
  itemPos(key: string) {
    if (this.dragOverride?.key === key) return { x: this.dragOverride.x, y: this.dragOverride.y }
    return this.input.placements[key] ?? DEFAULT_SLOTS[key] ?? { x: 0.3, y: 0.9 }
  }

  hitItem(px: number, py: number): string | null {
    const { W, H, s } = this.L
    // 手前にあるものから順に調べる
    const keys = this.input.items.filter((k) => ITEM_DRAW[k]).sort((a, b) => this.itemPos(b).y - this.itemPos(a).y)
    for (const k of keys) {
      const p = this.itemPos(k)
      const x = p.x * W
      const y = p.y * H
      if (Math.abs(px - x) < ITEM_HIT.w * s && py < y + 8 * s && py > y - ITEM_HIT.h * s * 1.4) return k
    }
    return null
  }

  /** 画面の座標 → 道具を置ける位置（割合）。地面の範囲に収める */
  toGround(px: number, py: number) {
    const { W, H, horizon } = this.L
    return { x: clamp(px / W, 0.01, 0.99), y: clamp(py / H, (horizon + 40 * this.L.s) / H, 0.995) }
  }

  pickStar(px: number, py: number): number | null {
    const { W, H } = this.L
    let best: number | null = null
    let bestD = (22 * this.L.s) ** 2
    const n = Math.min(this.input.starCount, this.stars.length)
    for (let i = 0; i < n; i++) {
      const st = this.stars[i]
      if (st.b < 0.45) continue // 暗すぎる星は選べない
      const dx = st.x * W - px
      const dy = st.y * H - py
      const d = dx * dx + dy * dy
      if (d < bestD) {
        bestD = d
        best = i
      }
    }
    return best
  }

  // ---------- 描画 ----------
  private renderSky(): HTMLCanvasElement {
    const { W, H } = this.L
    this.skyKey = this.lookKey()
    const c = document.createElement('canvas')
    c.width = this.canvas.width
    c.height = this.canvas.height
    const g = c.getContext('2d')!
    g.scale(this.dpr, this.dpr)
    // 夜・昼・朝焼け（夕焼け）の色を、明るさに合わせて混ぜる
    const NIGHT = ['#050816', '#0b1328', '#17223d', '#1a2238']
    const DAY = ['#2d5d96', '#4f86c0', '#8fb9dd', '#bcd6e8']
    const GLOW = ['#2a2b5a', '#5d4b80', '#c9786c', '#efa56f']
    const RAIN = ['#1c2028', '#2a2f3a', '#3a404c', '#454b57']
    const { light, glow } = this.input
    const rain = this.overcast
    const stops = NIGHT.map((n, i) => {
      let col = mixColor(n, DAY[i], light)
      if (glow > 0) col = mixColor(col, GLOW[i], glow * 0.75)
      if (rain) col = mixColor(col, mixColor(RAIN[i], '#7d8794', light), this.input.cloudy ? 0.45 : 0.65)
      return col
    })
    const grad = g.createLinearGradient(0, 0, 0, H)
    grad.addColorStop(0, stops[0])
    grad.addColorStop(0.45, stops[1])
    grad.addColorStop(0.7, stops[2])
    grad.addColorStop(1, stops[3])
    g.fillStyle = grad
    g.fillRect(0, 0, W, H)
    if (light > 0.6 || rain) return c
    // うっすらとした天の川
    const r = seeded(99)
    g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 70; i++) {
      const u = r()
      const x = W * (0.15 + u * 0.95)
      const y = H * (0.62 - u * 0.62) + (r() - 0.5) * H * 0.12
      const rad = (40 + r() * 90) * this.L.s
      const rg = g.createRadialGradient(x, y, 0, x, y, rad)
      rg.addColorStop(0, `rgba(150,160,210,${0.018 + r() * 0.02})`)
      rg.addColorStop(1, 'rgba(150,160,210,0)')
      g.fillStyle = rg
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    return c
  }

  private renderLand(): HTMLCanvasElement {
    const { W, H, s, horizon, treeL, treeR, stream } = this.L
    // 昼は少し明るく、雨のときは少し暗く
    const lt = this.input.light * (this.overcast ? 0.55 : 0.85)
    const col = (night: string, day: string) => mixColor(night, day, lt)
    const c = document.createElement('canvas')
    c.width = this.canvas.width
    c.height = this.canvas.height
    const g = c.getContext('2d')!
    g.scale(this.dpr, this.dpr)
    // 遠くの山
    const ridge = (base: number, amp: number, freq: number, seed: number, color: string) => {
      g.fillStyle = color
      g.beginPath()
      g.moveTo(0, H)
      for (let x = 0; x <= W; x += 6) {
        const y = base - amp * (0.6 * fbm(x * freq + seed) + 0.4 * noise(x * freq * 3 + seed))
        g.lineTo(x, y)
      }
      g.lineTo(W, H)
      g.closePath()
      g.fill()
    }
    ridge(horizon - 4 * s, 90 * s, 0.004 / s, 3, col('#121a2e', '#4d6380'))
    ridge(horizon + 6 * s, 55 * s, 0.007 / s, 17, col('#0e1525', '#3d5468'))
    // 地面
    const gg = g.createLinearGradient(0, horizon, 0, H)
    gg.addColorStop(0, col('#0d1320', '#3c4a3a'))
    gg.addColorStop(1, col('#0a0e17', '#2c3a2c'))
    g.fillStyle = gg
    g.beginPath()
    g.moveTo(0, horizon + 22 * s)
    for (let x = 0; x <= W; x += 10) g.lineTo(x, horizon + 22 * s + Math.sin(x * 0.006) * 5 * s)
    g.lineTo(W, H)
    g.lineTo(0, H)
    g.fill()
    // 川
    g.strokeStyle = col('#121c30', '#4a6a88')
    g.lineCap = 'round'
    g.lineWidth = stream.w
    g.beginPath()
    g.moveTo(stream.x0, stream.y0)
    g.bezierCurveTo(stream.x0 + 60 * s, stream.y0 - 60 * s, stream.x1 - 120 * s, stream.y1 + 30 * s, stream.x1, stream.y1)
    g.stroke()
    g.strokeStyle = col('#172540', '#5f86a8')
    g.lineWidth = stream.w * 0.7
    g.stroke()
    // 遠くの木々
    const r = seeded(5)
    for (let i = 0; i < 26; i++) {
      const x = r() * W
      const h = (30 + r() * 40) * s
      this.pine(g, x, horizon + 24 * s, h, col('#0b111e', '#2e4236'))
    }
    // 手前の木
    this.pine(g, treeL.x, treeL.y, treeL.h, col('#070b14', '#1e2e24'))
    this.pine(g, treeL.x - 46 * s, treeL.y + 6 * s, treeL.h * 0.7, col('#080c16', '#22332a'))
    this.pine(g, treeR.x, treeR.y, treeR.h, col('#070b14', '#1e2e24'))
    this.pine(g, W * 0.93, H * 0.86, 210 * s, col('#070b14', '#1e2e24'))
    // 草むら
    g.fillStyle = col('#080c14', '#26341f')
    for (let x = 0; x < W; x += 5 * s) {
      const h = (3 + noise(x * 0.05) * 7) * s
      g.fillRect(x, H - h, 2 * s, h)
    }
    // 雪の日は、地面や木がうっすら白くなる
    if (this.input.snow) {
      g.globalCompositeOperation = 'source-atop'
      const sg = g.createLinearGradient(0, horizon - 60 * s, 0, H)
      sg.addColorStop(0, 'rgba(225,232,245,0.10)')
      sg.addColorStop(1, 'rgba(225,232,245,0.22)')
      g.fillStyle = sg
      g.fillRect(0, horizon - 120 * s, W, H)
      g.globalCompositeOperation = 'source-over'
    }
    return c
  }

  private pine(g: CanvasRenderingContext2D, x: number, y: number, h: number, color: string) {
    g.fillStyle = color
    g.fillRect(x - h * 0.02, y - h * 0.15, h * 0.04, h * 0.17)
    const tiers = 5
    for (let i = 0; i < tiers; i++) {
      const u = i / tiers
      const w = h * 0.26 * (1 - u * 0.75)
      const top = y - h * (0.28 + u * 0.72) - h * 0.02
      const bottom = y - h * (0.08 + u * 0.66)
      g.beginPath()
      g.moveTo(x - w, bottom)
      g.lineTo(x, top)
      g.lineTo(x + w, bottom)
      g.closePath()
      g.fill()
    }
  }

  private frame(dt: number) {
    const c = this.ctx
    const { W, H, s } = this.L
    const low = this.input.motion === 'low'
    const t = this.t
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.globalCompositeOperation = 'source-over'
    if (this.sky) c.drawImage(this.sky, 0, 0, W, H)

    this.drawAurora(dt)
    this.drawStars(low)
    this.drawConstellations()
    this.drawMoon()
    this.updateMeteors(dt, low)
    this.drawRainbow()
    if (this.land) c.drawImage(this.land, 0, 0, W, H)
    this.drawStream(low)
    this.drawFog(dt)

    const fl = fireFlicker(t) * (1 - 0.55 * this.input.light)
    const power = (1 + 0.05 * Math.min(this.input.logsToday, 6) + this.flare) * (this.input.rain || this.input.snow ? 0.85 : 1)
    this.flare *= Math.exp(-dt / 2.5)

    drawTent(c, this.L.tent.x, this.L.tent.y, this.L.tent.w, this.L.tent.h, s, t, this.tentLevel)
    c.globalAlpha = 1 - 0.6 * this.input.light
    drawLights(c, this.input.lights, this.L, t, low)
    c.globalAlpha = 1
    drawEventBack(c, this.input.event, this.L, t)
    this.updateVisitor(dt)
    const v = this.visitor
    if (v && v.key === 'owl') {
      c.globalAlpha = v.alpha
      drawVisitor(c, 'owl', v.x, v.y, s, t, v.facing, false)
      c.globalAlpha = 1
    }

    // 道具と焚き火を、奥（上）から手前（下）の順に描く
    const drawables: { y: number; fn: () => void }[] = this.input.items
      .filter((k) => ITEM_DRAW[k])
      .map((k) => {
        const p = this.itemPos(k)
        return { y: p.y * H, fn: () => ITEM_DRAW[k](c, p.x * W, p.y * H, s, t, this.lanternLevel[k] ?? 1) }
      })
    for (const it of eventGroundItems(this.input.event, this.L)) drawables.push({ y: it.y, fn: () => it.draw(c, t) })
    const drop = this.input.drop
    if (drop) drawables.push({ y: drop.y * H, fn: () => this.drawDrop(drop.x * W, drop.y * H, drop.color) })
    const cat = this.input.cat
    if (cat) drawables.push({ y: cat.y * H, fn: () => drawCat(c, cat.x * W, cat.y * H, s, t, cat.pose, t - this.catReactAt) })
    if (v && v.key !== 'owl') {
      drawables.push({
        y: v.y,
        fn: () => {
          c.globalAlpha = v.alpha
          drawVisitor(c, v.key, v.x, v.y, s, t, v.facing, v.phase !== 'stay')
          c.globalAlpha = 1
        },
      })
    }
    drawables.push({ y: this.L.fire.y, fn: () => this.drawFire(dt, power, low) })
    drawables.sort((a, b) => a.y - b.y).forEach((d) => d.fn())

    drawFireGlow(c, this.L.fire.x, this.L.fire.y, s, fl, power, this.input.flame.glow)
    updateDrawEmbers(c, this.embers, dt, t, s, this.input.flame.ember)
    this.drawFireworks(dt)
    this.drawRipples()
    this.drawFishing()
    this.drawSeason(dt, low)
    this.drawPapers()
    if (this.input.rain) this.drawRain(dt, low)
    if (this.input.snow) this.drawSnow(dt, low)
    this.updateThunder(dt, low)
    this.drawSparkles()
    this.updateTalk(dt)
    this.drawBubbles()
    if (this.editMode === 'items') this.drawItemHandles()
  }

  private drawFire(dt: number, power: number, low: boolean) {
    const c = this.ctx
    const { s } = this.L
    const { x, y } = this.L.fire
    // 石のかこい
    c.fillStyle = '#2a2d34'
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      c.beginPath()
      c.ellipse(x + Math.cos(a) * 34 * s, y + Math.sin(a) * 9 * s, 8 * s, 5 * s, 0, 0, Math.PI * 2)
      c.fill()
    }
    drawLogs(c, x, y, s, this.input.logsToday)

    // くべる薪が落ちてくるアニメーション
    if (this.logDrop !== null) {
      const k = (this.t - this.logDrop) / 0.8
      if (k >= 1) {
        this.logDrop = null
        this.flare = 0.45
        for (let i = 0; i < (low ? 8 : 20); i++) this.embers.push(spawnEmber(x, y, s, true))
      } else {
        const e = k * k
        c.save()
        c.translate(x, y - 130 * s * (1 - e) - 8 * s)
        c.rotate(0.6 - 0.8 * e)
        c.fillStyle = '#5a3b2b'
        c.beginPath()
        c.roundRect(-22 * s, -4.5 * s, 44 * s, 9 * s, 4.5 * s)
        c.fill()
        c.restore()
      }
    }
    drawFlames(c, x, y - 4 * s, s, this.t, power, this.input.flame ?? DEFAULT_FLAME)
    // 休憩中はやかんをかけて湯気を出す
    const target = this.input.breakTime ? 1 : 0
    this.steam += (target - this.steam) * Math.min(1, dt * 0.6)
    if (this.steam > 0.02) {
      c.globalAlpha = Math.min(1, this.steam * 1.5)
      drawKettle(c, x, y, s, this.t, this.steam)
      c.globalAlpha = 1
    }
    if (this.input.marshmallow) drawMarshmallow(c, x, y, s, this.t, this.input.marshmallow.color, this.input.marshmallow.progress)
    const rate = low ? 3 : 7
    if (Math.random() < rate * dt * power) this.embers.push(spawnEmber(x, y, s))
  }

  private drawStars(low: boolean) {
    const c = this.ctx
    const { W, H } = this.L
    const n = Math.min(this.input.starCount, this.stars.length)
    // 昼や雨のときは星が見えにくい
    const vis = Math.pow(1 - this.input.light, 2) * (this.overcast ? 0.1 : 1)
    if (vis < 0.02 && this.editMode !== 'constellation') return
    for (let i = 0; i < n; i++) {
      const st = this.stars[i]
      const tw = low ? 1 : 0.72 + 0.28 * Math.sin(this.t * st.tw + st.ph)
      const a = st.b * tw * Math.max(vis, this.editMode === 'constellation' ? 0.6 : 0)
      c.fillStyle = `rgba(${st.tint},${a})`
      const x = st.x * W
      const y = st.y * H
      if (st.r > 1.15) {
        c.beginPath()
        c.arc(x, y, st.r * 0.8, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = `rgba(${st.tint},${a * 0.07})`
        c.beginPath()
        c.arc(x, y, st.r * 2.4, 0, Math.PI * 2)
        c.fill()
      } else {
        c.fillRect(x - st.r / 2, y - st.r / 2, st.r, st.r)
      }
    }
    if (this.editMode === 'constellation') {
      for (let i = 0; i < n; i++) {
        const st = this.stars[i]
        if (st.b < 0.45) continue
        c.strokeStyle = i === this.draftSelected ? 'rgba(255,220,150,0.9)' : 'rgba(200,215,255,0.25)'
        c.lineWidth = 1
        c.beginPath()
        c.arc(st.x * W, st.y * H, 6, 0, Math.PI * 2)
        c.stroke()
      }
    }
  }

  private drawConstellations() {
    const c = this.ctx
    const { W, H, s } = this.L
    const n = Math.min(this.input.starCount, this.stars.length)
    const drawEdges = (edges: [number, number][], color: string) => {
      c.strokeStyle = color
      c.lineWidth = 0.8 * s
      c.beginPath()
      for (const [a, b] of edges) {
        if (a >= n || b >= n) continue
        c.moveTo(this.stars[a].x * W, this.stars[a].y * H)
        c.lineTo(this.stars[b].x * W, this.stars[b].y * H)
      }
      c.stroke()
    }
    c.font = `${10 * s}px "Hiragino Sans", system-ui, sans-serif`
    c.textAlign = 'center'
    const vis = Math.pow(1 - this.input.light, 2) * (this.overcast ? 0.1 : 1)
    if (vis < 0.05 && this.editMode !== 'constellation') return
    c.globalAlpha = Math.max(vis, this.editMode === 'constellation' ? 1 : 0)
    for (const con of this.input.constellations) {
      drawEdges(con.edges, 'rgba(190,205,255,0.2)')
      const ids = [...new Set(con.edges.flat())].filter((i) => i < n)
      if (!ids.length) continue
      const cx = ids.reduce((a, i) => a + this.stars[i].x, 0) / ids.length
      const cy = Math.max(...ids.map((i) => this.stars[i].y))
      c.fillStyle = 'rgba(200,210,240,0.32)'
      c.fillText(con.name, cx * W, cy * H + 16 * s)
    }
    c.globalAlpha = 1
    if (this.editMode === 'constellation') drawEdges(this.draftEdges, 'rgba(255,220,150,0.75)')
  }

  private drawMoon() {
    const c = this.ctx
    const { x, y, r } = this.L.moon
    const p = this.input.moonPhase
    const k = Math.cos(2 * Math.PI * p)
    const illum = (1 - k) / 2
    c.save()
    c.globalAlpha = this.overcast ? 0.2 : 1 - 0.6 * this.input.light
    // 月のまわりの光
    c.save()
    c.globalCompositeOperation = 'lighter'
    const gr = c.createRadialGradient(x, y, 0, x, y, r * 6)
    gr.addColorStop(0, `rgba(220,225,255,${0.12 * illum + 0.02})`)
    gr.addColorStop(1, 'rgba(220,225,255,0)')
    c.fillStyle = gr
    c.fillRect(x - r * 6, y - r * 6, r * 12, r * 12)
    c.restore()
    // 欠けている部分（うっすら見える）
    c.fillStyle = 'rgba(40,48,72,0.55)'
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
    if (illum < 0.01) {
      c.restore()
      return
    }
    // 光っている部分
    const waxing = p < 0.5
    const rx = r * Math.abs(k)
    c.fillStyle = '#e9e6d8'
    c.beginPath()
    if (waxing) {
      c.arc(x, y, r, -Math.PI / 2, Math.PI / 2, false)
      if (k > 0) c.ellipse(x, y, rx, r, 0, Math.PI / 2, -Math.PI / 2, true)
      else c.ellipse(x, y, rx, r, 0, Math.PI / 2, (3 * Math.PI) / 2, false)
    } else {
      c.arc(x, y, r, Math.PI / 2, (3 * Math.PI) / 2, false)
      if (k > 0) c.ellipse(x, y, rx, r, 0, (3 * Math.PI) / 2, Math.PI / 2, true)
      else c.ellipse(x, y, rx, r, 0, -Math.PI / 2, Math.PI / 2, false)
    }
    c.closePath()
    c.fill()
    c.restore()
  }

  private updateMeteors(dt: number, low: boolean) {
    const c = this.ctx
    const { W, H, s } = this.L
    const factor = (1 + (0.6 * this.input.meteorSteps) / METEOR_STEPS) * this.input.showerFactor
    const mean = (low ? 70 : 45) / factor
    this.nextMeteor -= dt
    const spawn = (big: boolean) => this.spawnMeteor(big, W * (0.25 + Math.random() * 0.75), H * (0.04 + Math.random() * 0.3))
    if (this.nextMeteor <= 0) {
      if (this.input.light < 0.3 && !this.overcast) spawn(false)
      this.nextMeteor = -Math.log(1 - Math.random()) * mean + 4
    }
    if (this.specialQueued) {
      this.specialQueued = false
      spawn(true)
    }
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.lineCap = 'round'
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i]
      m.life += dt
      if (m.life > m.max) {
        this.meteors.splice(i, 1)
        continue
      }
      m.x += m.vx * dt
      m.y += m.vy * dt
      const k = m.life / m.max
      const a = Math.sin(Math.PI * k) * (m.big ? 1 : 0.8)
      const sp = Math.hypot(m.vx, m.vy)
      const tx = m.x - (m.vx / sp) * m.len
      const ty = m.y - (m.vy / sp) * m.len
      const g = c.createLinearGradient(m.x, m.y, tx, ty)
      const col = m.big ? '255,236,190' : '225,235,255'
      g.addColorStop(0, `rgba(${col},${a})`)
      g.addColorStop(0.3, `rgba(${col},${a * 0.35})`)
      g.addColorStop(1, `rgba(${col},0)`)
      c.strokeStyle = g
      c.lineWidth = (m.big ? 2.4 : 1.4) * s
      c.beginPath()
      c.moveTo(m.x, m.y)
      c.lineTo(tx, ty)
      c.stroke()
      const hr = (m.big ? 9 : 4) * s
      const hg = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, hr)
      hg.addColorStop(0, `rgba(${col},${a})`)
      hg.addColorStop(1, `rgba(${col},0)`)
      c.fillStyle = hg
      c.fillRect(m.x - hr, m.y - hr, hr * 2, hr * 2)
    }
    c.restore()
  }

  private spawnMeteor(big: boolean, x: number, y: number, slow = false) {
    const s = this.L.s
    const ang = Math.PI * (0.78 + Math.random() * 0.12)
    const speed = (big ? 260 : slow ? 300 : 420 + Math.random() * 260) * s
    this.meteors.push({
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed * 0.6 + 30 * s,
      life: 0,
      // 流れているあいだにタップするとお願いごとができるので、少しゆっくりめ
      max: big ? 2.6 : slow ? 1.4 : 0.7 + Math.random() * 0.6,
      len: (big ? 260 : 90 + Math.random() * 120) * s,
      big,
    })
    this.cb.onMeteor?.(big)
  }

  private drawAurora(dt: number) {
    const c = this.ctx
    const { W, H } = this.L
    // たまに（だいたい数時間に一度）オーロラが出る
    this.nextAuroraCheck -= dt
    if (this.nextAuroraCheck <= 0) {
      this.nextAuroraCheck = 60
      if (!this.aurora && this.input.light < 0.15 && !this.overcast && Math.random() < 0.006) {
        this.aurora = { start: this.t, dur: 180 }
        this.cb.onRare?.('aurora')
      }
    }
    if (!this.aurora) return
    const k = (this.t - this.aurora.start) / this.aurora.dur
    if (k >= 1) {
      this.aurora = null
      return
    }
    const env = Math.min(1, k * 6, (1 - k) * 6)
    c.save()
    c.globalCompositeOperation = 'lighter'
    const step = 5
    for (let x = 0; x < W; x += step) {
      const u = x / W
      const top = H * (0.08 + 0.12 * fbm(u * 3 + this.t * 0.03))
      const len = H * (0.18 + 0.16 * fbm(u * 5 + 20 + this.t * 0.05))
      const a = 0.05 * env * (0.4 + fbm(u * 8 + this.t * 0.1))
      const g = c.createLinearGradient(0, top, 0, top + len)
      g.addColorStop(0, 'rgba(150,110,200,0)')
      g.addColorStop(0.35, `rgba(120,200,170,${a})`)
      g.addColorStop(1, 'rgba(90,220,150,0)')
      c.fillStyle = g
      c.fillRect(x, top, step + 1, len)
    }
    c.restore()
  }

  private drawStream(low: boolean) {
    const c = this.ctx
    const { s, stream } = this.L
    c.save()
    c.globalCompositeOperation = 'lighter'
    const n = low ? 10 : 20
    for (let i = 0; i < n; i++) {
      const u = ((i / n + this.t * 0.02) % 1 + 1) % 1
      // 川の線にそった位置（3次ベジェ曲線）
      const p0 = { x: stream.x0, y: stream.y0 }
      const p1 = { x: stream.x0 + 60 * s, y: stream.y0 - 60 * s }
      const p2 = { x: stream.x1 - 120 * s, y: stream.y1 + 30 * s }
      const p3 = { x: stream.x1, y: stream.y1 }
      const v = 1 - u
      const x = v ** 3 * p0.x + 3 * v * v * u * p1.x + 3 * v * u * u * p2.x + u ** 3 * p3.x
      const y = v ** 3 * p0.y + 3 * v * v * u * p1.y + 3 * v * u * u * p2.y + u ** 3 * p3.y
      const off = (noise(i * 3.1) - 0.5) * stream.w * 0.6 * (1 - u * 0.6)
      const a = 0.12 * (0.5 + 0.5 * Math.sin(this.t * 2 + i * 1.7)) * (1 - u * 0.5)
      c.strokeStyle = `rgba(170,190,230,${a})`
      c.lineWidth = 1 * s
      c.beginPath()
      c.moveTo(x + off - 6 * s * (1 - u * 0.5), y + off * 0.3)
      c.lineTo(x + off + 6 * s * (1 - u * 0.5), y + off * 0.3 - 1 * s)
      c.stroke()
    }
    c.restore()
  }

  private drawSeason(dt: number, low: boolean) {
    const c = this.ctx
    const { W, H, s, horizon } = this.L
    const season = this.input.season
    if (this.particleSeason !== season) {
      this.particleSeason = season
      const count = { winter: 45, summer: 14, spring: 14, autumn: 12 }[season]
      this.particles = Array.from({ length: low ? Math.ceil(count / 2) : count }, () => ({
        x: Math.random() * W,
        y: season === 'summer' ? horizon + Math.random() * (H - horizon) : Math.random() * H,
        vx: 0,
        vy: 0,
        ph: Math.random() * 100,
        r: (season === 'winter' ? 0.8 + Math.random() * 1.6 : 1.5 + Math.random() * 1.5) * s,
      }))
    }
    for (const p of this.particles) {
      if (season === 'summer') {
        if (this.input.light > 0.5) continue
        // ホタル：ゆっくりさまよいながら、ふわっと光る
        p.x += (noise(this.t * 0.3 + p.ph) - 0.5) * 30 * s * dt
        p.y += (noise(this.t * 0.25 + p.ph + 50) - 0.5) * 20 * s * dt
        p.x = clamp(p.x, 0, W)
        p.y = clamp(p.y, horizon, H)
        const a = Math.max(0, Math.sin(this.t * 0.8 + p.ph)) ** 2 * 0.8
        c.save()
        c.globalCompositeOperation = 'lighter'
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 8 * s)
        g.addColorStop(0, `rgba(200,240,140,${a})`)
        g.addColorStop(1, 'rgba(200,240,140,0)')
        c.fillStyle = g
        c.fillRect(p.x - 8 * s, p.y - 8 * s, 16 * s, 16 * s)
        c.restore()
        continue
      }
      const fall = season === 'winter' ? 14 : season === 'spring' ? 16 : 22
      p.y += fall * s * dt * (0.6 + p.r / (3 * s))
      p.x += (Math.sin(this.t * 0.6 + p.ph) * 10 - 4) * s * dt
      if (p.y > H + 5) {
        p.y = -5
        p.x = Math.random() * W
      }
      if (p.x < -10) p.x = W + 5
      if (season === 'winter') {
        c.fillStyle = 'rgba(230,236,250,0.55)'
        c.beginPath()
        c.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        c.fill()
      } else {
        c.save()
        c.translate(p.x, p.y)
        c.rotate(this.t * 0.8 + p.ph)
        c.fillStyle = season === 'spring' ? 'rgba(230,180,200,0.5)' : 'rgba(200,120,60,0.5)'
        c.beginPath()
        c.ellipse(0, 0, p.r * 1.4, p.r * 0.7, 0, 0, Math.PI * 2)
        c.fill()
        c.restore()
      }
    }
  }

  // ---------- さわったときの反応 ----------
  /** 画面をタップしたとき。何に当たったかを返す */
  tap(px: number, py: number): { kind: TapKind; key?: string } {
    const { W, H, s, fire, tent, moon, horizon } = this.L
    // 1. 流れ星（流れているあいだ） → お願いごと
    for (const m of this.meteors) {
      const sp = Math.hypot(m.vx, m.vy)
      const tx = m.x - (m.vx / sp) * m.len
      const ty = m.y - (m.vy / sp) * m.len
      if (distToSeg(px, py, m.x, m.y, tx, ty) < 44 * s) return { kind: 'wish' }
    }
    // 2. お客さん
    const v = this.visitor
    if (v && v.alpha > 0.5 && Math.abs(px - v.x) < 26 * s && py < v.y + 6 * s && py > v.y - (v.key === 'deer' ? 64 : 34) * s) {
      const def = VISITORS.find((x) => x.key === v.key)
      if (def) this.say(def.says[Math.floor(Math.random() * def.says.length)], v.x, v.y - 44 * s)
      return { kind: 'visitor', key: v.key }
    }
    // 落とし物 → 拾う
    const drop = this.input.drop
    if (drop && Math.hypot(px - drop.x * W, py - (drop.y * H - 4 * s)) < 20 * s) {
      this.sparkles.push({ x: drop.x * W, y: drop.y * H - 4 * s, start: this.t })
      this.cb.onPick?.()
      return { kind: 'drop' }
    }
    // 3. ねこ
    const cat = this.input.cat
    if (cat && Math.abs(px - cat.x * W) < 20 * s && Math.abs(py - (cat.y * H - 10 * s)) < 18 * s) {
      this.catReactAt = this.t
      const lines = cat.pose === 'sleep' ? ['（すやすや）', '（ごろごろ…）', '（耳だけ動いた）'] : ['にゃ', '（ごろごろ）', '（しっぽをぱたん）', '……（じっと見てる）']
      const nm = this.input.names.cat.trim()
      const line = lines[Math.floor(Math.random() * lines.length)]
      this.say(nm ? `${nm}「${line}」` : line, cat.x * W, cat.y * H - 34 * s)
      return { kind: 'cat' }
    }
    // 4. 焚き火 → 火の粉がぱっと舞う
    if (Math.abs(px - fire.x) < 46 * s && py > fire.y - 90 * s && py < fire.y + 18 * s) {
      this.flare = Math.max(this.flare, 0.35)
      for (let i = 0; i < 16; i++) this.embers.push(spawnEmber(fire.x, fire.y, s, true))
      if (Math.random() < 0.4 && this.cb.pickLine) this.sayFire(this.cb.pickLine('tap'))
      return { kind: 'fire' }
    }
    // 5. ランタン → 明るさを変える
    for (const k of ['lantern', 'polelantern']) {
      if (!this.input.items.includes(k)) continue
      const p = this.itemPos(k)
      const lx = p.x * W + (k === 'polelantern' ? 10 * s : 0)
      const ly = p.y * H - (k === 'polelantern' ? 50 * s : 14 * s)
      if (Math.abs(px - lx) < 18 * s && Math.abs(py - ly) < 20 * s) {
        const cur = this.lanternLevel[k] ?? 1
        this.lanternLevel[k] = cur === 1 ? 0.35 : cur < 1 ? 1.45 : 1
        return { kind: 'lantern' }
      }
    }
    // 6. テント → 中の灯りを変える
    if (py < tent.y + 4 * s && py > tent.y - tent.h && Math.abs(px - tent.x) < (tent.w / 2) * ((py - (tent.y - tent.h)) / tent.h) + 6 * s) {
      this.tentLevel = this.tentLevel === 1 ? 0.45 : this.tentLevel < 1 ? 1.3 : 1
      return { kind: 'tent' }
    }
    // 7. 月 → 月の名前と月齢
    if (Math.hypot(px - moon.x, py - moon.y) < moon.r * 2.4) {
      this.say(this.input.moonLabel, moon.x, moon.y + moon.r + 22 * s)
      return { kind: 'moon' }
    }
    // 8. 川 → 波紋。休憩中なら釣りができる
    if (this.nearStream(px, py)) {
      this.ripples.push({ x: px, y: py, start: this.t })
      if (this.input.canFish) {
        if (!this.fishing || this.fishing.done) {
          this.fishing = { x: px, y: py, start: this.t, biteAt: this.t + 3 + Math.random() * 6, done: false }
          return { kind: 'fish' }
        }
      } else if (this.cb.pickLine && Math.random() < 0.5) {
        this.sayFire(this.cb.pickLine('fishLater'))
      }
      return { kind: 'water' }
    }
    // 9. 空 → 流れ星（1日5回まで。それ以上は星がきらっとするだけ）
    if (py < horizon) {
      const day = new Date().toDateString()
      if (this.skyMeteors.day !== day) this.skyMeteors = { day, count: 0 }
      if (this.skyMeteors.count < 5 && Math.random() < 0.7 && this.input.light < 0.5 && !this.overcast) {
        this.skyMeteors.count++
        this.spawnMeteor(false, Math.min(W - 10, px + 80 * s), Math.max(10, py - 40 * s), true)
      } else {
        this.sparkles.push({ x: px, y: py, start: this.t })
      }
      return { kind: 'sky' }
    }
    return { kind: 'none' }
  }

  /** 焚き火のセリフ */
  sayFire(text: string) {
    this.bubbles = this.bubbles.filter((b) => !b.fire)
    const name = this.input.names.fire.trim()
    if (name) text = `${name}「${text}」`
    this.bubbles.push({ text, x: this.L.fire.x, y: this.L.fire.y - 104 * this.L.s, start: this.t, dur: 5.5, fire: true })
  }

  say(text: string, x: number, y: number) {
    this.bubbles.push({ text, x, y, start: this.t, dur: 3.5 })
  }

  private updateTalk(dt: number) {
    this.nextTalk -= dt
    if (this.nextTalk > 0) return
    this.nextTalk = 300 + Math.random() * 360
    if (this.cb.pickLine && this.editMode === 'none') this.sayFire(this.cb.pickLine('idle'))
  }

  /** 吹き出しを置ける横の範囲。メニューやパネルの下にかくれないようにする */
  private bubbleArea() {
    const W = this.L.W
    const a = this.cb.visibleArea?.()
    if (!a || a.right - a.left < 120) return { left: 6, right: W - 6 }
    return { left: Math.max(6, a.left + 6), right: Math.min(W - 6, a.right - 6) }
  }

  /** 長いセリフを、決めた幅に収まるように折り返す（最大3行。あふれたら「…」） */
  private wrapText(text: string, maxW: number) {
    const c = this.ctx
    const noStart = '、。，．）」』！？!?…ー〜'
    const lines: string[] = []
    let line = ''
    for (const ch of text) {
      if (line && c.measureText(line + ch).width > maxW && !noStart.includes(ch)) {
        lines.push(line)
        line = ch
      } else line += ch
    }
    if (line) lines.push(line)
    if (lines.length > 3) {
      let last = lines[2]
      while (last.length > 1 && c.measureText(last + '…').width > maxW) last = last.slice(0, -1)
      return [lines[0], lines[1], last + '…']
    }
    return lines
  }

  private drawBubbles() {
    const c = this.ctx
    const { s } = this.L
    c.font = `${11 * s}px "Hiragino Sans", system-ui, sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    this.bubbles = this.bubbles.filter((b) => this.t - b.start < b.dur)
    if (!this.bubbles.length) return
    const area = this.bubbleArea()
    const padX = 9 * s
    const lineH = 15 * s
    for (const b of this.bubbles) {
      const k = (this.t - b.start) / b.dur
      const a = Math.min(1, k * 8, (1 - k) * 5)
      const lines = this.wrapText(b.text, area.right - area.left - padX * 2)
      const w = Math.max(...lines.map((l) => c.measureText(l).width)) + padX * 2
      const h = lines.length === 1 ? 22 * s : lines.length * lineH + 8 * s
      const x = clamp(b.x, area.left + w / 2, area.right - w / 2)
      // 吹き出しの下の端の位置はそのままで、行が増えたぶん上にのばす
      const bottom = b.y + 11 * s - (1 - Math.min(1, k * 6)) * 4 * s
      const top = Math.max(6, bottom - h)
      c.globalAlpha = a
      c.fillStyle = 'rgba(14,16,28,0.72)'
      c.beginPath()
      c.roundRect(x - w / 2, top, w, h, Math.min(11 * s, h / 2))
      c.fill()
      if (b.fire) {
        // しっぽは焚き火のほうへ向ける（吹き出しの中に収まる範囲で）
        const tx = clamp(b.x, x - w / 2 + 10 * s, x + w / 2 - 10 * s)
        c.beginPath()
        c.moveTo(tx - 4 * s, top + h)
        c.lineTo(tx, top + h + 5 * s)
        c.lineTo(tx + 4 * s, top + h)
        c.fill()
      }
      c.fillStyle = b.fire ? '#f3d9b0' : '#e6e2d8'
      const firstY = top + h / 2 - ((lines.length - 1) * lineH) / 2
      lines.forEach((l, i) => c.fillText(l, x, firstY + i * lineH + 0.5 * s))
      c.globalAlpha = 1
    }
  }

  private drawRipples() {
    const c = this.ctx
    const s = this.L.s
    this.ripples = this.ripples.filter((r) => this.t - r.start < 2.2)
    c.lineWidth = 1 * s
    for (const r of this.ripples) {
      const k = (this.t - r.start) / 2.2
      for (let i = 0; i < 3; i++) {
        const kk = k - i * 0.18
        if (kk <= 0) continue
        c.strokeStyle = `rgba(190,205,235,${0.4 * (1 - kk)})`
        c.beginPath()
        c.ellipse(r.x, r.y, 4 * s + kk * 26 * s, (4 * s + kk * 26 * s) * 0.3, 0, 0, Math.PI * 2)
        c.stroke()
      }
    }
  }

  private drawSparkles() {
    const c = this.ctx
    const s = this.L.s
    this.sparkles = this.sparkles.filter((p) => this.t - p.start < 1.2)
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (const p of this.sparkles) {
      const k = (this.t - p.start) / 1.2
      const a = Math.sin(Math.PI * k)
      const r = (3 + k * 6) * s
      c.strokeStyle = `rgba(230,235,255,${a * 0.8})`
      c.lineWidth = 1 * s
      c.beginPath()
      c.moveTo(p.x - r, p.y)
      c.lineTo(p.x + r, p.y)
      c.moveTo(p.x, p.y - r)
      c.lineTo(p.x, p.y + r)
      c.stroke()
    }
    c.restore()
  }

  private nearStream(px: number, py: number) {
    const { s, stream } = this.L
    const p0 = { x: stream.x0, y: stream.y0 }
    const p1 = { x: stream.x0 + 60 * s, y: stream.y0 - 60 * s }
    const p2 = { x: stream.x1 - 120 * s, y: stream.y1 + 30 * s }
    const p3 = { x: stream.x1, y: stream.y1 }
    for (let i = 0; i <= 30; i++) {
      const u = i / 30
      const v = 1 - u
      const x = v ** 3 * p0.x + 3 * v * v * u * p1.x + 3 * v * u * u * p2.x + u ** 3 * p3.x
      const y = v ** 3 * p0.y + 3 * v * v * u * p1.y + 3 * v * u * u * p2.y + u ** 3 * p3.y
      if (Math.hypot(px - x, py - y) < stream.w * 0.7) return true
    }
    return false
  }

  // ---------- お客さん ----------
  private updateVisitor(dt: number) {
    const { W, H, s, horizon, treeL } = this.L
    if (!this.visitor) {
      this.nextVisitorCheck -= dt
      if (this.nextVisitorCheck > 0) return
      this.nextVisitorCheck = 60
      // 1分ごとに 7% → だいたい15分に1回くらい
      if (Math.random() > 0.07 || this.editMode !== 'none') return
      const def = pickWeighted(VISITORS, (v) => v.weight)
      const spots: Record<string, { x: number; y: number }> = {
        // 操作パネルに隠れないように、画面の左半分に来る
        tanuki: { x: W * 0.43, y: H * 0.975 },
        rabbit: { x: W * 0.14, y: H * 0.975 },
        hedgehog: { x: W * 0.29, y: H * 0.985 },
        fox: { x: W * 0.42, y: horizon + 62 * s },
        deer: { x: W * 0.3, y: horizon + 34 * s },
        owl: { x: treeL.x + 20 * s, y: treeL.y - treeL.h * 0.56 },
      }
      const spot = spots[def.key]
      const fromLeft = spot.x < W * 0.3
      const owl = def.key === 'owl'
      this.visitor = {
        key: def.key,
        x: owl ? spot.x : fromLeft ? -50 : W + 50,
        y: spot.y,
        tx: spot.x,
        facing: owl ? 1 : fromLeft ? 1 : -1,
        phase: 'in',
        until: this.t + 150 + Math.random() * 150,
        alpha: owl ? 0 : 1,
      }
      this.cb.onVisitor?.(def.key)
      return
    }
    const v = this.visitor
    const speed = (v.key === 'deer' ? 22 : v.key === 'hedgehog' ? 16 : 34) * s
    if (v.key === 'owl') {
      if (v.phase === 'in') {
        v.alpha = Math.min(1, v.alpha + dt * 0.5)
        if (v.alpha >= 1) v.phase = 'stay'
      } else if (v.phase === 'stay' && this.t > v.until) {
        v.phase = 'out'
        if (Math.random() < 0.4) this.cb.onDrop?.('owl', (treeL.x + 26 * s) / W, 0.97)
      }
      else if (v.phase === 'out') {
        v.alpha -= dt * 0.5
        if (v.alpha <= 0) this.visitor = null
      }
      return
    }
    if (v.phase === 'in') {
      const d = v.tx - v.x
      v.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt)
      if (Math.abs(d) < 1) {
        v.phase = 'stay'
        v.facing = v.x < this.L.fire.x ? 1 : -1 // 焚き火のほうを向く
      }
    } else if (v.phase === 'stay') {
      if (this.t > v.until) {
        v.phase = 'out'
        v.facing = v.x < W / 2 ? -1 : 1
        // 4割くらいの確率で、落とし物を置いていく
        if (Math.random() < 0.4) this.cb.onDrop?.(v.key, v.x / W + 0.015, v.y / H)
      }
    } else {
      v.x += v.facing * speed * dt
      if (v.x < -60 || v.x > W + 60) this.visitor = null
    }
  }

  /** ゴール達成の花火：数発、時間をずらして上げる */
  fireworks() {
    for (let i = 0; i < 7; i++) this.fwQueue.push(this.t + 0.3 + i * (0.6 + Math.random() * 0.5))
  }

  private drawFireworks(dt: number) {
    const c = this.ctx
    const { W, H, s } = this.L
    const COLS = ['255,200,120', '255,140,120', '160,210,255', '200,170,255', '170,240,170', '255,240,200']
    while (this.fwQueue.length && this.fwQueue[0] <= this.t) {
      this.fwQueue.shift()
      const x = W * (0.12 + Math.random() * 0.36)
      this.fw.push({ x, y: H * 0.8, vx: (Math.random() - 0.5) * 20 * s, vy: -260 * s, life: 0, max: 1.6, col: '255,230,190', rocket: true, ty: H * (0.12 + Math.random() * 0.2) })
    }
    if (!this.fw.length) return
    c.save()
    c.globalCompositeOperation = 'lighter'
    const born: typeof this.fw = []
    this.fw = this.fw.filter((p) => {
      p.life += dt
      if (p.rocket) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.y <= (p.ty ?? 0) || p.life > p.max) {
          // 開く
          const col = COLS[Math.floor(Math.random() * COLS.length)]
          const n = this.input.motion === 'low' ? 24 : 46
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2
            const sp = (60 + Math.random() * 50) * s
            born.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 1.4 + Math.random() * 0.6, col, rocket: false })
          }
          this.onBurst?.()
          return false
        }
        c.fillStyle = `rgba(${p.col},0.9)`
        c.fillRect(p.x - 1 * s, p.y, 2 * s, 5 * s)
        return true
      }
      p.vy += 40 * s * dt
      p.vx *= 1 - 0.9 * dt
      p.vy *= 1 - 0.6 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      const k = 1 - p.life / p.max
      if (k <= 0) return false
      c.fillStyle = `rgba(${p.col},${k})`
      c.beginPath()
      c.arc(p.x, p.y, 1.4 * s, 0, Math.PI * 2)
      c.fill()
      return true
    })
    this.fw.push(...born)
    c.restore()
  }

  /** 落とし物：小さく光って「ここにあるよ」とわかるようにする */
  private drawDrop(x: number, y: number, color: string) {
    const c = this.ctx
    const s = this.L.s
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y - 3 * s, 4 * s, 3 * s, 0.3, 0, Math.PI * 2)
    c.fill()
    const a = 0.5 + 0.5 * Math.sin(this.t * 3)
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.strokeStyle = `rgba(255,240,200,${0.5 * a})`
    c.lineWidth = 1 * s
    c.beginPath()
    c.moveTo(x + 5 * s, y - 10 * s)
    c.lineTo(x + 5 * s, y - 16 * s)
    c.moveTo(x + 2 * s, y - 13 * s)
    c.lineTo(x + 8 * s, y - 13 * s)
    c.stroke()
    c.restore()
  }

  /** 釣り：糸をたらして、しばらくすると浮きが沈んで魚がかかる */
  private drawFishing() {
    const f = this.fishing
    if (!f) return
    const c = this.ctx
    const s = this.L.s
    const elapsed = this.t - f.start
    if (!f.done && this.t >= f.biteAt) {
      f.done = true
      this.ripples.push({ x: f.x, y: f.y, start: this.t })
      for (let i = 0; i < 2; i++) this.ripples.push({ x: f.x + (i - 0.5) * 6 * s, y: f.y, start: this.t + 0.1 })
      const name = this.cb.onFish?.()
      if (name) this.say(name, f.x, f.y - 30 * s)
    }
    if (f.done && this.t - f.biteAt > 1.5) {
      this.fishing = null
      return
    }
    // 竿は手前の岸に置いて、浮きを川に落とす。魚がかかると浮きが沈んで竿がしなる
    const bx = Math.max(10 * s, f.x - 78 * s)
    const by = Math.min(this.L.H - 4 * s, f.y + 46 * s)
    const bite = f.done ? Math.min(1, (this.t - f.biteAt) * 3) : 0
    const nibble = !f.done && f.biteAt - this.t < 1.2 ? Math.abs(Math.sin(this.t * 14)) * 0.15 : 0
    const dip = (bite * 5 + nibble * 8) * s + (f.done ? 0 : Math.sin(elapsed * 2) * 0.6 * s)
    drawRod(c, bx, by, f.x - 18 * s, f.y - 44 * s, f.x, f.y + dip, s, this.t, Math.max(bite, nibble), true)
  }

  /** 雨：細い線が斜めに降る。地面に当たると小さくはねる */
  private drawRain(dt: number, low: boolean) {
    const c = this.ctx
    const { W, H, s } = this.L
    const n = low ? 70 : 150
    while (this.rainDrops.length < n) this.rainDrops.push({ x: Math.random() * W * 1.2, y: Math.random() * H, v: (500 + Math.random() * 250) * s, l: (10 + Math.random() * 10) * s })
    if (this.rainDrops.length > n) this.rainDrops.length = n
    c.strokeStyle = 'rgba(190,205,225,0.28)'
    c.lineWidth = 0.8 * s
    c.beginPath()
    for (const d of this.rainDrops) {
      d.y += d.v * dt
      d.x -= d.v * 0.15 * dt
      if (d.y > H) {
        if (Math.random() < 0.3) this.ripples.push({ x: d.x, y: H - Math.random() * (H - this.L.horizon) * 0.5, start: this.t + 1.6 })
        d.y = -d.l
        d.x = Math.random() * W * 1.2
      }
      c.moveTo(d.x, d.y)
      c.lineTo(d.x + d.l * 0.15, d.y - d.l)
    }
    c.stroke()
    // 雨のときは、波紋が増えすぎないようにする
    if (this.ripples.length > 40) this.ripples.splice(0, this.ripples.length - 40)
  }

  // ---------- 天気 ----------
  /** 雪：ゆっくり、ゆらゆら落ちる */
  private drawSnow(dt: number, low: boolean) {
    const c = this.ctx
    const { W, H, s } = this.L
    const n = low ? 60 : 130
    while (this.snowFlakes.length < n) this.snowFlakes.push({ x: Math.random() * W, y: Math.random() * H, r: (0.8 + Math.random() * 2) * s, v: (18 + Math.random() * 26) * s, ph: Math.random() * 10 })
    if (this.snowFlakes.length > n) this.snowFlakes.length = n
    c.fillStyle = 'rgba(235,240,250,0.75)'
    c.beginPath()
    for (const f of this.snowFlakes) {
      f.y += f.v * dt
      f.x += (Math.sin(this.t * 0.8 + f.ph) * 14 - 3) * s * dt
      if (f.y > H + 4) {
        f.y = -4
        f.x = Math.random() * W
      }
      if (f.x < -6) f.x = W + 4
      c.moveTo(f.x + f.r, f.y)
      c.arc(f.x, f.y, f.r, 0, Math.PI * 2)
    }
    c.fill()
  }

  /** 朝もや：地面の近くに、白いもやがゆっくり流れる */
  private drawFog(dt: number) {
    const target = this.input.fog ? 1 : 0
    this.fogAmt += (target - this.fogAmt) * Math.min(1, dt * 0.2)
    if (this.fogAmt < 0.01) return
    const c = this.ctx
    const { W, H, s, horizon } = this.L
    c.save()
    for (let i = 0; i < 4; i++) {
      const y = horizon + (i * 34 - 10) * s + Math.sin(this.t * 0.07 + i * 2) * 8 * s
      const x = W * 0.5 + Math.sin(this.t * 0.03 + i * 1.7) * W * 0.25
      const rx = W * 0.9
      const ry = (40 + i * 10) * s
      c.translate(x, y)
      c.scale(1, ry / rx)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx)
      g.addColorStop(0, `rgba(205,212,222,${0.22 * this.fogAmt})`)
      g.addColorStop(1, 'rgba(205,212,222,0)')
      c.fillStyle = g
      c.fillRect(-rx, -rx, rx * 2, rx * 2)
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    }
    // 全体にうっすら
    c.fillStyle = `rgba(200,206,216,${0.07 * this.fogAmt})`
    c.fillRect(0, 0, W, H)
    c.restore()
  }

  /** 雨上がりの虹（山のうしろにかかる） */
  private drawRainbow() {
    const rb = this.rainbow
    if (!rb) return
    const k = (this.t - rb.start) / rb.dur
    if (k >= 1 || this.input.rain || this.input.snow) {
      this.rainbow = null
      return
    }
    const env = Math.min(1, k * 10, (1 - k) * 6) * Math.min(1, this.input.light * 1.6)
    if (env <= 0) return
    const c = this.ctx
    const { W, s, horizon } = this.L
    const area = this.bubbleArea()
    const cx = (area.left + area.right) / 2
    const R = Math.min(W * 0.32, (area.right - area.left) * 0.62)
    const COLS = ['255,90,90', '255,160,80', '255,230,110', '120,210,120', '110,170,255', '120,110,220', '170,110,210']
    c.save()
    c.beginPath()
    c.rect(0, 0, W, horizon + 10 * s)
    c.clip()
    c.lineWidth = 4.5 * s
    COLS.forEach((col, i) => {
      c.strokeStyle = `rgba(${col},${0.2 * env})`
      c.beginPath()
      c.arc(cx, horizon + 30 * s, R - i * 4.2 * s, Math.PI, 0)
      c.stroke()
    })
    c.restore()
  }

  /** 雷：雨の日にまれに、空が光る（音は少しおくれて鳴る） */
  private updateThunder(dt: number, low: boolean) {
    if (this.input.rain) {
      this.nextThunder -= dt
      if (this.nextThunder <= 0) {
        // 雷雨のときは多め
        this.nextThunder = this.input.storm ? 25 + Math.random() * 60 : 150 + Math.random() * 300
        if (Math.random() < (this.input.storm ? 0.9 : 0.6)) {
          // 「ひかえめ」のときは光らせない（音だけ）
          if (!low) this.flash = { start: this.t }
          this.cb.onThunder?.(1 + Math.random() * 2.5)
          this.cb.onRare?.('thunder')
        }
      }
    }
    const f = this.flash
    if (!f) return
    const e = this.t - f.start
    if (e > 0.6) {
      this.flash = null
      return
    }
    // 2回、ぱっ・ぱっと光る
    const a = Math.max(0, 1 - e / 0.14) * 0.22 + (e > 0.2 ? Math.max(0, 1 - (e - 0.2) / 0.3) * 0.16 : 0)
    const c = this.ctx
    c.fillStyle = `rgba(210,220,255,${a})`
    c.fillRect(0, 0, this.L.W, this.L.H)
  }

  /** おはよう：焚き火がぱっと燃え上がる */
  morningFlare() {
    const { s, fire } = this.L
    this.flare = Math.max(this.flare, 1.3)
    for (let i = 0; i < 56; i++) this.embers.push(spawnEmber(fire.x, fire.y, s, true))
    for (let i = 0; i < 5; i++) this.sparkles.push({ x: fire.x + (Math.random() - 0.5) * 80 * s, y: fire.y - (40 + Math.random() * 70) * s, start: this.t + i * 0.15 })
  }

  // ---------- 燃やしたいことを燃やす ----------
  /** 紙を1枚、焚き火に投げ入れる（何が書いてあったかは、ここには来ない） */
  burnPaper() {
    const area = this.bubbleArea()
    this.papers.push({ start: this.t, x0: Math.min(area.right - 30 * this.L.s, this.L.fire.x + 160 * this.L.s), y0: this.L.H * 0.42, rot: (Math.random() - 0.5) * 0.6, landed: false })
  }

  private drawPapers() {
    if (!this.papers.length) return
    const c = this.ctx
    const { s, fire } = this.L
    const FLY = 1.1
    this.papers = this.papers.filter((p) => {
      const k = (this.t - p.start) / FLY
      if (k >= 1) {
        if (!p.landed) {
          p.landed = true
          // ぼっと燃え上がる
          this.flare = Math.max(this.flare, 1.1)
          for (let i = 0; i < 46; i++) this.embers.push(spawnEmber(fire.x, fire.y, s, true))
          this.cb.onBurned?.()
        }
        return false
      }
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
      const x = p.x0 + (fire.x - p.x0) * e
      const y = p.y0 + (fire.y - 26 * s - p.y0) * e - Math.sin(Math.PI * k) * 70 * s
      const size = (1 - 0.55 * k) * 28 * s
      // 落ちていくほど丸まって、端からこげる
      const crumple = Math.min(1, k * 1.4)
      c.save()
      c.translate(x, y)
      c.rotate(p.rot + k * 5)
      c.scale(1 - 0.35 * crumple, 1 - 0.5 * crumple)
      c.fillStyle = mixColor('#f1e8d4', '#7a5a3a', Math.max(0, k - 0.45) * 1.8)
      c.fillRect(-size / 2, -size * 0.65, size, size * 1.3)
      c.strokeStyle = 'rgba(120,110,95,0.5)'
      c.lineWidth = 0.8 * s
      c.beginPath()
      for (let i = 0; i < 4; i++) {
        const ly = -size * 0.4 + i * size * 0.25
        c.moveTo(-size * 0.32, ly)
        c.lineTo(size * (0.2 - (i % 2) * 0.12), ly)
      }
      c.stroke()
      if (k > 0.55) {
        c.globalCompositeOperation = 'lighter'
        c.fillStyle = `rgba(255,150,60,${(k - 0.55) * 1.6})`
        c.fillRect(-size / 2, size * 0.35, size, size * 0.3)
      }
      c.restore()
      return true
    })
  }

  private drawItemHandles() {
    const c = this.ctx
    const { W, H, s } = this.L
    c.save()
    c.setLineDash([4, 4])
    c.strokeStyle = 'rgba(255,220,170,0.7)'
    c.lineWidth = 1
    for (const k of this.input.items.filter((x) => ITEM_DRAW[x])) {
      const p = this.itemPos(k)
      c.beginPath()
      c.ellipse(p.x * W, p.y * H - 14 * s, ITEM_HIT.w * s, 26 * s, 0, 0, Math.PI * 2)
      c.stroke()
    }
    c.restore()
  }
}

function distToSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax
  const dy = by - ay
  const l = dx * dx + dy * dy || 1
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}
