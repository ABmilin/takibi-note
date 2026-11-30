// 環境音・タイマー終了音・さわったときの音（すべてプログラムで音を作る。音声ファイルは使わない）
//
// 本物っぽく聞こえるようにしている工夫：
// ・焚き火：低い燃焼音 ＋ 高いシューという音 ＋ パチパチ（ときどき連続して鳴る）＋ たまにポンという音
// ・水：ちょろちょろ・ころころという小さな水の粒の音（「ザー」というノイズは使わない）
// ・風：左右で少しずれた風の音 ＋ 強く吹いたときだけかすかにヒューという音
// ・木々：ふだんは静か。ときどき風がひと吹きしたときだけ、数秒さわさわ鳴る
// ・雨：細かい雨粒 ＋ テントに当たるポツポツ ＋ ときどき大きめのしずく
// ・左右の位置：焚き火は左、川は右（画面の配置に合わせる）
// ・残響：屋外っぽい響きを少しだけ足す
import type { Settings, SoundMix } from '../types'
import type { TapKind } from '../scene/Scene'

type EndSound = Settings['sound']['endSound']
type Ch = keyof SoundMix

/** 各音の基準の大きさ（スライダー100%のとき） */
const BASE: SoundMix = { fire: 0.8, meteor: 0.35, wind: 0.42, trees: 0.5, water: 0.6, rain: 0.6 }
/** 左右の位置（-1 = 左, 1 = 右） */
const PAN: SoundMix = { fire: -0.35, meteor: 0, wind: 0, trees: 0, water: 0.55, rain: 0 }
/** 残響の量 */
const SEND: SoundMix = { fire: 0.08, meteor: 0.5, wind: 0.05, trees: 0.12, water: 0.18, rain: 0.06 }

const rand = (a: number, b: number) => a + Math.random() * (b - a)

class AudioEngine {
  private ctx: AudioContext | null = null
  private master!: GainNode
  /** いちばん最後の音量。止める前・再開した後に、ここをゆっくり上げ下げして「プツッ」という音を防ぐ */
  private out!: GainNode
  private suspendTimer = 0
  private ambient!: GainNode
  private fx!: GainNode
  private reverb!: ConvolverNode
  private ch = {} as Record<Ch, GainNode>
  private send = {} as Record<Ch, GainNode>
  private noise!: AudioBuffer
  private brown!: AudioBuffer
  private timers: number[] = []
  private settings: Settings['sound'] | null = null
  private started = false
  private gust = 0.5
  /** 木々がさわさわ鳴っている強さ（0 = 静か） */
  private leafGust = 0
  private raining = false
  private rainGate!: GainNode

  /** 画面を最初にタップしたときに呼ぶ（iPhone・ブラウザはタップしないと音を出せない） */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      this.ctx = new AC()
      this.build()
    }
    this.resume()
    if (this.settings) this.apply(this.settings)
  }

  /** 音を出せる状態か */
  get running() {
    return this.ctx?.state === 'running'
  }

  /**
   * 音を止める（アプリを閉じたとき・別のアプリに移ったとき）。
   * いきなり止めると波形が途中で切れて「プツッ」と鳴るので、0.12秒かけて小さくしてから止める。
   */
  suspend() {
    const ctx = this.ctx
    if (!ctx || ctx.state !== 'running') return
    const now = ctx.currentTime
    const g = this.out.gain
    g.cancelScheduledValues(now)
    g.setValueAtTime(g.value, now)
    g.linearRampToValueAtTime(0, now + 0.12)
    window.clearTimeout(this.suspendTimer)
    this.suspendTimer = window.setTimeout(() => {
      // 小さくしている間に画面へ戻ってきたときは止めない
      if (document.hidden) void ctx.suspend()
    }, 160)
  }

  /** 音を再開する。0 から 0.3 秒かけて元の大きさに戻す */
  resume() {
    const ctx = this.ctx
    if (!ctx) return
    window.clearTimeout(this.suspendTimer)
    const fadeIn = () => {
      const now = ctx.currentTime
      const g = this.out.gain
      g.cancelScheduledValues(now)
      g.setValueAtTime(g.value, now)
      g.linearRampToValueAtTime(1, now + 0.3)
    }
    if (ctx.state === 'suspended') void ctx.resume().then(fadeIn, () => {})
    else fadeIn()
  }

  private build() {
    const ctx = this.ctx!
    // 全体の音量 → 音割れ防止 → スピーカー
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 3
    this.out = ctx.createGain()
    this.out.gain.value = 0
    comp.connect(this.out).connect(ctx.destination)
    this.master = ctx.createGain()
    this.master.connect(comp)
    this.ambient = ctx.createGain()
    this.ambient.connect(this.master)
    this.fx = ctx.createGain()
    this.fx.connect(this.master)
    // 屋外っぽい残響（ノイズを少しずつ小さくした「響きの型」を作る）
    this.reverb = ctx.createConvolver()
    this.reverb.buffer = this.makeImpulse(2.6)
    const revOut = ctx.createGain()
    revOut.gain.value = 0.6
    this.reverb.connect(revOut).connect(this.master)

    for (const k of Object.keys(BASE) as Ch[]) {
      const g = ctx.createGain()
      g.gain.value = 0
      const pan = ctx.createStereoPanner()
      pan.pan.value = PAN[k]
      g.connect(pan).connect(this.ambient)
      const sg = ctx.createGain()
      sg.gain.value = SEND[k]
      g.connect(sg).connect(this.reverb)
      this.ch[k] = g
      this.send[k] = sg
    }
    const len = ctx.sampleRate * 4
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    this.brown = ctx.createBuffer(1, len, ctx.sampleRate)
    const b = this.brown.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      b[i] = last * 3.5
    }
  }

  private makeImpulse(sec: number) {
    const ctx = this.ctx!
    const n = Math.floor(ctx.sampleRate * sec)
    const buf = ctx.createBuffer(2, n, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c)
      let lp = 0
      for (let i = 0; i < n; i++) {
        const t = i / n
        // 高い音ほど早く消える（簡単なローパス）
        lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * t)
        d[i] = lp * Math.pow(1 - t, 3.2) * (i < ctx.sampleRate * 0.012 ? i / (ctx.sampleRate * 0.012) : 1)
      }
    }
    return buf
  }

  private loop(buf: AudioBuffer) {
    const src = this.ctx!.createBufferSource()
    src.buffer = buf
    src.loop = true
    src.start(0, Math.random() * 3.5)
    return src
  }

  private filter(type: BiquadFilterType, freq: number, q = 0.7) {
    const f = this.ctx!.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    return f
  }

  private gain(v: number) {
    const g = this.ctx!.createGain()
    g.gain.value = v
    return g
  }

  /** 環境音がオンで、音を出せる状態のときだけ動く定期処理 */
  private every(ms: number, fn: () => void) {
    this.timers.push(
      window.setInterval(() => {
        if (this.settings?.enabled && this.ctx?.state === 'running') fn()
      }, ms),
    )
  }

  private startAmbient() {
    if (this.started || !this.ctx) return
    this.started = true
    const ctx = this.ctx

    // ===== 焚き火 =====
    const roar = this.gain(0.4)
    this.loop(this.brown).connect(this.filter('lowpass', 260)).connect(roar).connect(this.ch.fire)
    const hiss = this.gain(0.025)
    this.loop(this.noise).connect(this.filter('bandpass', 5200, 0.6)).connect(hiss).connect(this.ch.fire)
    this.every(380, () => {
      const now = ctx.currentTime
      roar.gain.setTargetAtTime(rand(0.28, 0.5), now, 0.25)
      hiss.gain.setTargetAtTime(rand(0.015, 0.04), now, 0.2)
    })
    // パチパチ：ときどき「連続」で鳴るのが本物っぽさのポイント
    this.every(40, () => {
      if (Math.random() < 0.18) {
        const n = Math.random() < 0.3 ? Math.floor(rand(2, 7)) : 1
        let at = ctx.currentTime + 0.02
        for (let i = 0; i < n; i++) {
          this.crackle(at, Math.random() < 0.06)
          at += rand(0.015, 0.12)
        }
      }
    })

    // ===== 風 =====
    const windL = this.gain(0.3)
    const windR = this.gain(0.3)
    const wfL = this.filter('bandpass', 420, 0.55)
    const wfR = this.filter('bandpass', 380, 0.55)
    const pL = ctx.createStereoPanner()
    pL.pan.value = -0.6
    const pR = ctx.createStereoPanner()
    pR.pan.value = 0.6
    this.loop(this.noise).connect(wfL).connect(windL).connect(pL).connect(this.ch.wind)
    this.loop(this.noise).connect(wfR).connect(windR).connect(pR).connect(this.ch.wind)
    const whistle = this.gain(0)
    this.loop(this.noise).connect(this.filter('bandpass', 920, 9)).connect(whistle).connect(this.ch.wind)

    // ===== 木々（葉のこすれ） =====
    // ふだんは静かで、ときどき風がひと吹きしたときだけ鳴る
    const leaves = this.gain(0)
    this.loop(this.noise).connect(this.filter('highpass', 1800)).connect(this.filter('lowpass', 6500)).connect(leaves).connect(this.ch.trees)
    let nextGust = ctx.currentTime + rand(6, 15)
    this.every(200, () => {
      const now = ctx.currentTime
      if (now < nextGust) return
      // ひと吹き：ふくらんで、しぼむ（3〜7秒）
      const len = rand(3, 7)
      const peak = rand(0.5, 1)
      leaves.gain.cancelScheduledValues(now)
      leaves.gain.setValueAtTime(leaves.gain.value, now)
      leaves.gain.linearRampToValueAtTime(0.16 * peak, now + len * 0.35)
      leaves.gain.linearRampToValueAtTime(0, now + len)
      this.leafGust = peak
      window.setTimeout(() => (this.leafGust = 0), len * 1000)
      nextGust = now + len + rand(18, 55)
    })
    // 葉のこすれる短い音（ひと吹きのあいだだけ）
    this.every(60, () => {
      if (this.leafGust > 0 && Math.random() < this.leafGust * 0.6) this.rustle(ctx.currentTime + 0.01)
    })

    // 風の強さ（gust）がゆっくり変わり、風とヒューという音がそれに合わせて動く
    this.every(1600, () => {
      this.gust = Math.min(1, Math.max(0.1, this.gust + rand(-0.28, 0.28)))
      const g = this.gust
      const now = ctx.currentTime
      windL.gain.setTargetAtTime(0.08 + g * 0.45, now, 1.1)
      windR.gain.setTargetAtTime(0.08 + g * 0.4, now + 0.3, 1.3)
      wfL.frequency.setTargetAtTime(260 + g * 420, now, 1.4)
      wfR.frequency.setTargetAtTime(240 + g * 380, now + 0.3, 1.6)
      whistle.gain.setTargetAtTime(g > 0.8 ? (g - 0.8) * 0.1 : 0, now, 1.5)
    })

    // ===== 水 =====
    // ① 流れの厚み：ノイズを細い帯域に分けて、それぞれの音の高さをゆっくり動かす。
    //    高いシャーという音と、低いゴーという音は削って、中くらいの「さらさら」だけ残す
    const body = this.gain(0.5)
    const bodyIn = this.loop(this.noise)
    const bodyHp = this.filter('highpass', 350)
    const bodyLp = this.filter('lowpass', 3200)
    bodyIn.connect(bodyHp).connect(bodyLp)
    const bands: BiquadFilterNode[] = []
    for (const [f, q, v] of [
      [520, 7, 0.5],
      [860, 8, 0.45],
      [1350, 9, 0.38],
      [2100, 10, 0.28],
    ] as const) {
      const bp = this.filter('bandpass', f, q)
      const g = this.gain(v)
      bodyLp.connect(bp).connect(g).connect(body)
      bands.push(bp)
    }
    body.connect(this.ch.water)
    this.every(120, () => {
      const now = ctx.currentTime
      bands.forEach((bp, i) => {
        const base = [520, 860, 1350, 2100][i]
        bp.frequency.setTargetAtTime(base * rand(0.82, 1.22), now, rand(0.08, 0.25))
      })
      body.gain.setTargetAtTime(rand(0.4, 0.6), now, 0.3)
    })
    // ② 細かい水の粒：とても短く・小さく・たくさん鳴らすと、粒ではなく「流れ」に聞こえる
    this.every(16, () => {
      const at = ctx.currentTime + 0.01
      const n = Math.floor(rand(2, 5))
      for (let i = 0; i < n; i++) this.microBubble(at + rand(0, 0.016))
    })
    this.startRain()
  }

  /** とても短い泡の音（1つ1つは聞こえないくらい小さい） */
  private microBubble(at: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const f0 = Math.exp(rand(Math.log(1200), Math.log(3600)))
    const dur = rand(0.006, 0.018)
    o.frequency.setValueAtTime(f0, at)
    o.frequency.exponentialRampToValueAtTime(f0 * rand(1.2, 1.6), at + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(rand(0.004, 0.014), at + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0002, at + dur)
    o.connect(g).connect(this.waterPan())
    o.start(at)
    o.stop(at + dur + 0.01)
  }

  /** 水の粒を左右に少し散らす出口（使い回す） */
  private waterPans: StereoPannerNode[] = []
  private waterPan() {
    const ctx = this.ctx!
    if (this.waterPans.length < 6) {
      const p = ctx.createStereoPanner()
      p.pan.value = rand(-0.35, 0.35)
      p.connect(this.ch.water)
      this.waterPans.push(p)
      return p
    }
    return this.waterPans[Math.floor(Math.random() * this.waterPans.length)]
  }

  private startRain() {
    const ctx = this.ctx!
    // ===== 雨（雨のときだけ鳴る） =====
    this.rainGate = this.gain(this.raining ? 1 : 0)
    this.rainGate.connect(this.ch.rain)
    const bed = this.gain(0.22)
    this.loop(this.noise).connect(this.filter('highpass', 500)).connect(this.filter('lowpass', 7000)).connect(bed).connect(this.rainGate)
    const far = this.gain(0.18)
    this.loop(this.brown).connect(this.filter('lowpass', 900)).connect(far).connect(this.rainGate)
    this.every(400, () => {
      if (!this.raining) return
      bed.gain.setTargetAtTime(rand(0.17, 0.27), ctx.currentTime, 0.5)
    })
    // 細かい雨粒
    this.every(25, () => {
      if (!this.raining) return
      if (Math.random() < 0.8) this.drop(ctx.currentTime + rand(0, 0.025), rand(2500, 8000), rand(0.003, 0.008), rand(0.04, 0.16), rand(-0.9, 0.9))
    })
    // テントに当たるポツポツ（左のほう）
    this.every(90, () => {
      if (!this.raining) return
      if (Math.random() < 0.6) this.drop(ctx.currentTime + rand(0, 0.08), rand(350, 900), rand(0.02, 0.04), rand(0.15, 0.4), rand(-0.7, -0.2), 2)
    })
    // ときどき葉から落ちる大きめのしずく
    this.every(700, () => {
      if (!this.raining) return
      if (Math.random() < 0.4) this.plink(ctx.currentTime + 0.01, this.rainGate, rand(0.04, 0.09))
    })
  }

  /** 雨を降らせる・止める（ゆっくり音量を変える） */
  setRain(on: boolean) {
    this.raining = on
    if (this.rainGate && this.ctx) this.rainGate.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 2)
  }

  /** 雨粒の音：短いノイズ */
  private drop(at: number, freq: number, dur: number, vol: number, pan: number, q = 1) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = this.filter('bandpass', freq, q)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(vol, at + 0.001)
    g.gain.exponentialRampToValueAtTime(0.0004, at + dur)
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    src.connect(f).connect(g).connect(p).connect(this.rainGate)
    src.start(at, Math.random() * 3.5, dur + 0.02)
  }

  /** 澄んだしずくの音（「ころん」） */
  private plink(at: number, out: AudioNode, vol: number) {
    const ctx = this.ctx!
    const f0 = rand(1100, 2400)
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(f0, at)
    o.frequency.exponentialRampToValueAtTime(f0 * 1.25, at + 0.05)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(vol, at + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0003, at + 0.16)
    const p = ctx.createStereoPanner()
    p.pan.value = rand(-0.4, 0.4)
    o.connect(g).connect(p).connect(out)
    o.start(at)
    o.stop(at + 0.2)
  }

  /** パチッ（big = ポンという低めの音） */
  private crackle(at: number, big: boolean, out: AudioNode = this.ch.fire, vol = 1) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = this.filter('bandpass', big ? rand(160, 420) : Math.exp(rand(Math.log(1200), Math.log(6500))), big ? 3 : rand(0.7, 2))
    const g = ctx.createGain()
    const pan = ctx.createStereoPanner()
    pan.pan.value = rand(-0.25, 0.25)
    const dur = big ? rand(0.05, 0.09) : rand(0.004, 0.035)
    // 大きさはばらつきを大きく（小さい音が多く、たまに大きい）
    const peak = (big ? 1.6 : 0.9 * Math.pow(Math.random(), 1.8) + 0.08) * vol
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(peak, at + 0.0012)
    g.gain.exponentialRampToValueAtTime(0.0005, at + dur)
    src.connect(f).connect(g).connect(pan).connect(out)
    src.start(at, Math.random() * 3.5, dur + 0.03)
  }

  /** 泡の音：短いあいだに音の高さがすっと上がる */
  private bubble(at: number, out: AudioNode, vol: number, lo = 450, hi = 1700) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const f0 = Math.exp(rand(Math.log(lo), Math.log(hi)))
    const dur = rand(0.02, 0.06)
    o.frequency.setValueAtTime(f0, at)
    o.frequency.exponentialRampToValueAtTime(f0 * rand(1.5, 2.3), at + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(vol, at + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0003, at + dur)
    const pan = ctx.createStereoPanner()
    pan.pan.value = rand(-0.3, 0.3)
    o.connect(g).connect(pan).connect(out)
    o.start(at)
    o.stop(at + dur + 0.02)
  }

  /** 葉のこすれる短い音 */
  private rustle(at: number) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = this.filter('bandpass', rand(2500, 6500), rand(0.8, 1.6))
    const g = ctx.createGain()
    const dur = rand(0.03, 0.14)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(rand(0.05, 0.22), at + dur * 0.3)
    g.gain.exponentialRampToValueAtTime(0.0005, at + dur)
    const pan = ctx.createStereoPanner()
    pan.pan.value = rand(-0.9, 0.9)
    src.connect(f).connect(g).connect(pan).connect(this.ch.trees)
    src.start(at, Math.random() * 3.5, dur + 0.03)
  }

  private tone(out: AudioNode, freq: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine', glideTo?: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(freq, at)
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(vol, at + Math.min(0.02, dur / 4))
    g.gain.exponentialRampToValueAtTime(0.0004, at + dur)
    o.connect(g).connect(out)
    o.start(at)
    o.stop(at + dur + 0.05)
  }

  /** 効果音の出口（残響つき） */
  private fxOut(rev = 0.35, pan = 0) {
    const ctx = this.ctx!
    const g = ctx.createGain()
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    g.connect(p).connect(this.fx)
    const s = ctx.createGain()
    s.gain.value = rev
    g.connect(s).connect(this.reverb)
    return g
  }

  /** 流れ星の音：きらっとした高い音が、すっと下がって消える */
  meteor(big: boolean) {
    if (!this.ctx || !this.settings?.enabled) return
    const ctx = this.ctx
    const at = ctx.currentTime + 0.02
    const out = this.ch.meteor
    const dur = big ? 3.2 : 1.8
    const base = big ? 1568 : rand(1700, 2100)
    this.tone(out, base, at, dur, 0.16, 'sine', base * 0.72)
    this.tone(out, base * 1.005, at, dur * 0.9, 0.1, 'sine', base * 0.715)
    this.tone(out, base * 2.01, at + 0.05, dur * 0.5, 0.04, 'sine', base * 1.45)
    if (big) this.tone(out, base * 1.5, at + 0.3, dur, 0.08, 'sine', base * 1.1)
    // かすかな「シュッ」
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = this.filter('bandpass', 6000, 2)
    f.frequency.setValueAtTime(7000, at)
    f.frequency.exponentialRampToValueAtTime(1800, at + 0.9)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(0.05, at + 0.2)
    g.gain.exponentialRampToValueAtTime(0.0005, at + 0.9)
    src.connect(f).connect(g).connect(out)
    src.start(at, 0, 1)
  }

  /** 景色にさわったときの音 */
  tap(kind: TapKind, key?: string) {
    if (!this.ctx || !this.settings?.enabled) return
    const ctx = this.ctx
    const at = ctx.currentTime + 0.01
    switch (kind) {
      case 'fire':
        for (let i = 0; i < 6; i++) this.crackle(at + i * rand(0.02, 0.07), i === 0, this.fxOut(0.15, -0.3), 1.2)
        break
      case 'water': {
        const out = this.fxOut(0.2, 0.5)
        for (let i = 0; i < 9; i++) this.bubble(at + rand(0, 0.35), out, rand(0.08, 0.2))
        break
      }
      case 'tent': {
        const src = ctx.createBufferSource()
        src.buffer = this.noise
        const f = this.filter('lowpass', 900)
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, at)
        g.gain.linearRampToValueAtTime(0.25, at + 0.05)
        g.gain.exponentialRampToValueAtTime(0.0005, at + 0.25)
        src.connect(f).connect(g).connect(this.fxOut(0.1, -0.5))
        src.start(at, Math.random() * 3, 0.3)
        break
      }
      case 'lantern':
        this.tone(this.fxOut(0.1, -0.2), 2400, at, 0.03, 0.12, 'triangle')
        break
      case 'moon':
      case 'sky':
        this.tone(this.fxOut(0.6, 0.2), 2093, at, 1.6, 0.06)
        this.tone(this.fxOut(0.6, 0.2), 3136, at + 0.08, 1.2, 0.03)
        break
      case 'drop':
        this.tone(this.fxOut(0.4), 1568, at, 0.25, 0.08)
        this.tone(this.fxOut(0.4), 2093, at + 0.08, 0.4, 0.07)
        break
      case 'fish': {
        // 糸をなげて、ぽちゃん
        const out = this.fxOut(0.2, 0.5)
        this.bubble(at + 0.35, out, 0.25, 300, 600)
        this.bubble(at + 0.4, out, 0.12, 500, 900)
        break
      }
      case 'wish':
        this.tone(this.fxOut(0.7), 1319, at, 2, 0.08)
        this.tone(this.fxOut(0.7), 1976, at + 0.15, 2, 0.06)
        break
      case 'cat': {
        // ごろごろ：低いノイズを1秒に約25回ふるわせる
        const src = ctx.createBufferSource()
        src.buffer = this.brown
        const f = this.filter('lowpass', 220)
        const g = ctx.createGain()
        g.gain.value = 0
        const lfo = ctx.createOscillator()
        lfo.frequency.value = 25
        const lg = ctx.createGain()
        lg.gain.value = 0.35
        lfo.connect(lg).connect(g.gain)
        const env = ctx.createGain()
        env.gain.setValueAtTime(0, at)
        env.gain.linearRampToValueAtTime(1, at + 0.2)
        env.gain.setValueAtTime(1, at + 1.4)
        env.gain.linearRampToValueAtTime(0, at + 1.9)
        src.connect(f).connect(g).connect(env).connect(this.fxOut(0.05))
        src.start(at, 0, 2)
        lfo.start(at)
        lfo.stop(at + 2)
        break
      }
      case 'visitor':
        if (key === 'owl') {
          // ほう、ほーう
          const out = this.fxOut(0.5, -0.6)
          this.tone(out, 370, at, 0.35, 0.12, 'sine', 340)
          this.tone(out, 370, at + 0.55, 0.7, 0.12, 'sine', 320)
        } else {
          this.tone(this.fxOut(0.3), 880, at, 0.25, 0.05, 'triangle', 1100)
        }
        break
      default:
        break
    }
  }

  /** 花火：遠くでドンと鳴って、パチパチはじける */
  firework() {
    if (!this.ctx || !this.settings?.enabled) return
    const ctx = this.ctx
    const at = ctx.currentTime + 0.02
    const out = this.fxOut(0.5, rand(-0.6, 0))
    const src = ctx.createBufferSource()
    src.buffer = this.brown
    const f = this.filter('lowpass', 180)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(0.9, at + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0005, at + 0.7)
    src.connect(f).connect(g).connect(out)
    src.start(at, Math.random() * 2, 0.8)
    for (let i = 0; i < 10; i++) this.crackle(at + 0.25 + Math.random() * 0.6, false, out, 0.5)
  }

  /** 遠くの雷：低いゴロゴロが、ゆっくり大きくなって消える */
  thunder(delay: number) {
    if (!this.ctx || !this.settings?.enabled) return
    const ctx = this.ctx
    const at = ctx.currentTime + delay
    const out = this.fxOut(0.6, rand(-0.5, 0.5))
    const src = ctx.createBufferSource()
    src.buffer = this.brown
    const f = this.filter('lowpass', 140)
    const g = ctx.createGain()
    const dur = rand(3, 5)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(0.5, at + 0.25)
    // ゴロゴロと揺れながら小さくなる
    for (let i = 1; i < 8; i++) g.gain.linearRampToValueAtTime(rand(0.15, 0.55) * (1 - i / 8), at + 0.25 + (i * dur) / 8)
    g.gain.linearRampToValueAtTime(0, at + dur + 0.4)
    src.connect(f).connect(g).connect(out)
    src.start(at, Math.random() * 2, dur + 0.6)
  }

  /** 紙が燃える：ぼっという音と、パチパチ */
  burn() {
    if (!this.ctx || !this.settings?.enabled) return
    const ctx = this.ctx
    const at = ctx.currentTime + 0.01
    const out = this.fxOut(0.2, -0.3)
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = this.filter('bandpass', 700, 0.6)
    f.frequency.setValueAtTime(400, at)
    f.frequency.exponentialRampToValueAtTime(2200, at + 0.5)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(0.35, at + 0.08)
    g.gain.exponentialRampToValueAtTime(0.0005, at + 0.9)
    src.connect(f).connect(g).connect(out)
    src.start(at, Math.random() * 2, 1)
    for (let i = 0; i < 12; i++) this.crackle(at + 0.1 + Math.random() * 1.2, i < 2, out, 0.9)
  }

  /** 音の確認：終了音 → パチパチ → 泡 → 流れ星 */
  test(kind: EndSound) {
    this.unlock()
    if (!this.ctx) return
    this.endSound(kind)
    const was = this.settings?.enabled
    if (this.settings) this.settings = { ...this.settings, enabled: true }
    window.setTimeout(() => this.tap('fire'), 1600)
    window.setTimeout(() => this.tap('water'), 2300)
    window.setTimeout(() => {
      this.meteor(false)
      if (this.settings) this.settings = { ...this.settings, enabled: !!was }
    }, 3000)
  }

  /** タイマー終了音（環境音をオフにしていても鳴る） */
  endSound(kind: EndSound) {
    if (!this.ctx) return
    const at = this.ctx.currentTime + 0.02
    const out = this.fxOut(0.35)
    out.gain.value = 0.55
    switch (kind) {
      case 'bell': // 鈴：倍音が整数倍でない音を重ねる
        for (const r of [0, 1.4]) {
          this.tone(out, 660, at + r, 3, 0.35)
          this.tone(out, 660 * 2.76, at + r, 1.6, 0.12)
          this.tone(out, 660 * 5.4, at + r, 0.8, 0.05)
        }
        break
      case 'chime':
        this.tone(out, 784, at, 2.2, 0.32)
        this.tone(out, 1568, at, 0.8, 0.05)
        this.tone(out, 659, at + 0.5, 2.6, 0.32)
        this.tone(out, 1318, at + 0.5, 0.8, 0.05)
        break
      case 'wood': // 木をたたいたような短い音
        for (const st of [0, 0.28, 0.56]) {
          this.tone(out, 520, at + st, 0.35, 0.4, 'triangle')
          this.tone(out, 1040, at + st, 0.12, 0.12)
        }
        break
      case 'glass':
        this.tone(out, 1568, at, 2.6, 0.22)
        this.tone(out, 2349, at + 0.02, 2.0, 0.1)
        this.tone(out, 1175, at + 0.9, 2.6, 0.18)
        break
    }
  }

  /** 設定（音量・割合）を反映する */
  apply(s: Settings['sound']) {
    this.settings = s
    if (!this.ctx) return
    const now = this.ctx.currentTime
    this.master.gain.setTargetAtTime(s.master / 100, now, 0.1)
    this.ambient.gain.setTargetAtTime(s.enabled ? 1 : 0, now, 0.3)
    if (s.enabled) this.startAmbient()
    for (const k of Object.keys(BASE) as Ch[]) {
      const v = (s.mix[k] / 100) * BASE[k]
      this.ch[k].gain.setTargetAtTime(v, now, 0.15)
      this.send[k].gain.setTargetAtTime(SEND[k], now, 0.15)
    }
    // マナーモードでも鳴らすか（Safari 16.4 以降で使える設定）
    const as = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (as) as.type = s.ignoreSilentSwitch ? 'playback' : 'ambient'
  }
}

export const audio = new AudioEngine()
