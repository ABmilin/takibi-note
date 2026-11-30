// 背景のキャンバスと、道具の配置・星座づくりの操作
import { useEffect, useRef, useState } from 'react'
import { Scene, type SceneInput } from '../scene/Scene'
import { getState, subscribe, useStore } from '../store/store'
import { progress } from '../lib/game'
import { isoToKey, todayKey } from '../lib/date'
import { daylight, meteorShowerToday, moonAge, moonPhase, moonPhaseName, seasonEvent, seasonOf } from '../lib/sky'
import { currentWeather } from '../lib/realWeather'
import { isOutside } from '../lib/places'
import { FINDS, MARSHMALLOWS } from '../config/fun'
import { FIRE_COLORS } from '../config/fireColors'
import { afterWorkLine, birthdayLine, burnLine, morningLine, fishLaterLine, goalLine, idleLine, rainbowLine, snowLine, tappedLine, unlockLine, visitorArriveLine, wishLine, type TalkContext } from '../config/fireTalk'
import { streak } from '../lib/game'
import { startOfWeek } from '../lib/date'
import { seeded } from '../scene/util'
import type { CatPose } from '../scene/creatures'
import { on } from '../lib/bus'
import { audio } from '../audio/AudioEngine'
import { catchFish, dropFind, markRare, maybeOfferRequest, pickDrop, placeItem, recordVisitor, saveConstellation } from '../store/actions'
import type { AppData } from '../types'

/** ねこの気まぐれ：日によって居場所とかっこうが変わる。7日に1日くらいはいない */
const CAT_SPOTS = [
  { x: 0.27, y: 0.98 },
  { x: 0.2, y: 0.9 },
  { x: 0.46, y: 0.93 },
  { x: 0.36, y: 0.965 },
  { x: 0.05, y: 0.9 },
  { x: 0.09, y: 0.96 },
]
function catOfDay(date: string): { x: number; y: number; pose: CatPose } | null {
  let h = 0
  for (const ch of date) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const r = seeded(h)
  if (r() < 1 / 7) return null
  const spot = CAT_SPOTS[Math.floor(r() * CAT_SPOTS.length)]
  const poses: CatPose[] = ['sleep', 'sleep', 'loaf', 'sit']
  return { ...spot, pose: poses[Math.floor(r() * poses.length)] }
}

/** 焚き火のひとことを、レベル・時間・状況・記録の数字に合わせて選ぶ */
function pickFireLine(kind: 'idle' | 'tap' | 'afterWork' | 'fishLater'): string {
  if (kind === 'tap') return tappedLine()
  if (kind === 'afterWork') return afterWorkLine()
  if (kind === 'fishLater') return fishLaterLine()
  const d = getState()
  const now = new Date()
  const today = todayKey()
  const wk = startOfWeek(today)
  const cw = currentWeather(d, now)
  const ctx: TalkContext = {
    level: progress(d).level,
    hour: now.getHours(),
    rain: cw.weather === 'rain',
    snow: cw.weather === 'snow',
    temp: cw.real?.temp ?? null,
    day: daylight(now).light > 0.7,
    event: seasonEvent(now, d.settings.birthday),
    energy: d.energy[today],
    library: d.ui.place === 'library',
    outside: d.ui.place !== 'library' && isOutside(d, d.ui.place),
    onBreak: d.timer.phase === 'short' || d.timer.phase === 'long',
    logsToday: d.pomodoros.filter((x) => isoToKey(x.end) === today).length,
    pomosWeek: d.pomodoros.filter((x) => isoToKey(x.end) >= wk).length,
    streak: streak(d).days,
    meal: d.game.mealDates[today] ?? null,
    visitor: currentVisitor,
    cat: d.settings.names.cat || 'ねこ',
    openTasks: d.tasks.filter((t) => t.date === today && !t.done).length,
  }
  return idleLine(ctx)
}

let currentVisitor: string | null = null

function inputFrom(d: AppData): SceneInput {
  const p = progress(d)
  const now = new Date()
  const today = todayKey()
  const cw = currentWeather(d, now)
  const weather = cw.weather
  return {
    items: p.items,
    lights: p.lights,
    starCount: p.starCount,
    meteorSteps: p.meteorSteps,
    placements: d.game.placements,
    constellations: d.game.constellations,
    logsToday: d.pomodoros.filter((x) => isoToKey(x.end) === today).length,
    breakTime: d.timer.phase === 'short' || d.timer.phase === 'long',
    motion: d.settings.motion,
    moonPhase: moonPhase(now),
    showerFactor: meteorShowerToday(now)?.factor ?? 1,
    season: seasonOf(now),
    cat: p.items.includes('cat') ? catOfDay(today) : null,
    marshmallow: marshmallowOf(d),
    moonLabel: `${moonPhaseName(now)}（月齢 ${moonAge(now).toFixed(1)}）`,
    light: daylight(now).light,
    glow: daylight(now).glow,
    rain: weather === 'rain',
    snow: weather === 'snow',
    cloudy: weather === 'cloudy',
    storm: cw.storm,
    fog: cw.fog,
    event: seasonEvent(now, d.settings.birthday),
    drop: dropOf(d, today),
    names: d.settings.names,
    canFish: d.timer.phase === 'short' || d.timer.phase === 'long',
    flame: flameOf(d, p),
  }
}

/** 選んでいる炎の色（まだ使えない色なら、いつもの色） */
function flameOf(d: AppData, p: ReturnType<typeof progress>) {
  const c = FIRE_COLORS.find((x) => x.key === d.settings.fireColor)
  return c && c.unlocked(d, p) ? c : FIRE_COLORS[0]
}

function dropOf(d: AppData, today: string): SceneInput['drop'] {
  const drop = d.game.drop
  if (!drop || drop.date !== today) return null
  const f = FINDS.find((x) => x.key === drop.key)
  return f ? { x: drop.x, y: drop.y, color: f.color } : null
}

function marshmallowOf(d: AppData): SceneInput['marshmallow'] {
  const t = d.timer
  if ((t.phase !== 'short' && t.phase !== 'long') || !t.marshmallow) return null
  const def = MARSHMALLOWS.find((x) => x.key === t.marshmallow)
  if (!def) return null
  const total = (t.phase === 'long' ? d.settings.timer.longBreak : d.settings.timer.shortBreak) * 60000
  const remaining = t.endAt ? t.endAt - Date.now() : t.pausedRemaining ?? total
  return { color: def.color, progress: Math.max(0, Math.min(1, 1 - remaining / total)) }
}

export type EditState = { kind: 'items' } | { kind: 'constellation'; id?: string } | null

let sceneRef: Scene | null = null

/**
 * 景色が見えている横の範囲を調べる（左のメニューの右はし 〜 右のパネルの左はし）。
 * 毎回調べると重いので、0.5秒ごとに測り直す。
 */
let areaCache: { at: number; v: { left: number; right: number } } | null = null
function visibleArea() {
  const now = performance.now()
  if (areaCache && now - areaCache.at < 500) return areaCache.v
  const rail = document.querySelector('.rail-wrap')?.getBoundingClientRect()
  const side = document.querySelector('.side')?.getBoundingClientRect()
  const v = { left: rail ? rail.right : 0, right: side ? side.left : window.innerWidth }
  areaCache = { at: now, v }
  return v
}

export function SceneCanvas({ edit, onEditDone, onWish }: { edit: EditState; onEditDone: () => void; onWish: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const wishRef = useRef(onWish)
  wishRef.current = onWish
  useEffect(() => {
    const canvas = ref.current!
    const scene = new Scene(canvas, inputFrom(getState()), {
      onMeteor: (big) => audio.meteor(big),
      onRare: (key) => {
        markRare(key)
        if (key === 'rainbow') window.setTimeout(() => scene.sayFire(rainbowLine()), 4000)
      },
      onThunder: (delay) => {
        if (getState().settings.sound.thunder) audio.thunder(delay)
      },
      onBurned: () => audio.burn(),
      onVisitor: (key) => {
        currentVisitor = key
        recordVisitor(key)
        window.setTimeout(() => scene.sayFire(visitorArriveLine(key)), 5000)
        window.setTimeout(() => (currentVisitor = null), 300000)
        // ときどき、おねがいを持ってくる（1日1回まで）
        window.setTimeout(() => maybeOfferRequest(key), 9000)
      },
      pickLine: (kind) => pickFireLine(kind),
      onDrop: (key, x, y) => dropFind(key, x, y),
      onPick: () => pickDrop(),
      onFish: () => catchFish(),
      visibleArea: visibleArea,
    })
    // 誕生日は、開いたときに特別な流れ星とお祝いのひとこと
    const first = inputFrom(getState())
    audio.setRain(first.rain)
    if (first.event === 'birthday') {
      scene.specialMeteor()
      window.setTimeout(() => scene.sayFire(birthdayLine()), 1500)
    }
    sceneRef = scene
    scene.onBurst = () => audio.firework()
    // 開発中だけ、ブラウザの開発者ツールから背景を操作できるようにする（本番には入らない）
    if (import.meta.env.DEV) (window as unknown as { __scene: Scene }).__scene = scene
    scene.start()
    const unsub = subscribe(() => {
      const inp = inputFrom(getState())
      scene.setInput(inp)
      audio.setRain(inp.rain)
    })
    const off = on((e) => {
      if (e.type === 'log-added') {
        scene.addLog()
        window.setTimeout(() => scene.sayFire(pickFireLine('afterWork')), 1200)
      }
      if (e.type === 'special-meteor') scene.specialMeteor()
      if (e.type === 'say') scene.sayFire(e.text)
      if (e.type === 'unlock') window.setTimeout(() => scene.sayFire(unlockLine(e.name)), 2500)
      if (e.type === 'goal') {
        scene.fireworks()
        window.setTimeout(() => scene.sayFire(goalLine(e.title)), 800)
      }
      if (e.type === 'wish-done') scene.sayFire(wishLine())
      if (e.type === 'morning') {
        scene.morningFlare()
        audio.burn()
        const d = getState()
        const f = d.ui.firstOne
        const t = f && f.date === todayKey() ? d.tasks.find((x) => x.id === f.taskId && !x.done) : undefined
        window.setTimeout(() => scene.sayFire(morningLine(t?.title ?? null)), 1300)
      }
      if (e.type === 'burn') {
        scene.burnPaper()
        window.setTimeout(() => scene.sayFire(burnLine()), 2300)
      }
    })
    // 画面の大きさ：向きを変えた直後などは、少したってからもう一度測り直す
    const later: number[] = []
    const onResize = () => {
      scene.resize()
      later.forEach((t) => window.clearTimeout(t))
      later.length = 0
      for (const ms of [300, 1000]) later.push(window.setTimeout(() => scene.resize(), ms))
    }
    const onVis = () => {
      if (document.hidden) scene.stop()
      else {
        scene.start()
        onResize()
      }
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onResize)
    window.addEventListener('pageshow', onResize)
    window.visualViewport?.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVis)
    onResize()
    // 雪が降りはじめたら、ひとこと（開いているあいだに1回だけ）
    let snowSaid = false
    // マシュマロの焼け具合・日付の変化（月の形・季節・ねこ）のために、ときどき更新
    const iv = window.setInterval(() => {
      const inp = inputFrom(getState())
      scene.setInput(inp)
      audio.setRain(inp.rain)
      if (inp.snow && !snowSaid) {
        snowSaid = true
        window.setTimeout(() => scene.sayFire(snowLine()), 3000)
      }
    }, 2000)
    return () => {
      scene.stop()
      unsub()
      off()
      later.forEach((t) => window.clearTimeout(t))
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
      window.removeEventListener('pageshow', onResize)
      window.visualViewport?.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVis)
      window.clearInterval(iv)
      sceneRef = null
    }
  }, [])

  return (
    <>
      <canvas
        ref={ref}
        className="scene"
        onPointerDown={(e) => {
          if (edit || !sceneRef) return
          const hit = sceneRef.tap(e.clientX, e.clientY)
          audio.tap(hit.kind, hit.key)
          if (hit.kind === 'wish') wishRef.current()
        }}
      />
      {edit?.kind === 'items' && <ItemEditor onDone={onEditDone} />}
      {edit?.kind === 'constellation' && <ConstellationEditor id={edit.id} onDone={onEditDone} />}
    </>
  )
}

function ItemEditor({ onDone }: { onDone: () => void }) {
  const drag = useRef<string | null>(null)
  useEffect(() => {
    if (sceneRef) sceneRef.editMode = 'items'
    return () => {
      if (sceneRef) {
        sceneRef.editMode = 'none'
        sceneRef.dragOverride = null
      }
    }
  }, [])
  return (
    <>
      <div
        className="edit-layer"
        onPointerDown={(e) => {
          const k = sceneRef?.hitItem(e.clientX, e.clientY)
          if (!k) return
          drag.current = k
          ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!drag.current || !sceneRef) return
          const g = sceneRef.toGround(e.clientX, e.clientY + 10)
          sceneRef.dragOverride = { key: drag.current, ...g }
        }}
        onPointerUp={() => {
          if (drag.current && sceneRef?.dragOverride) placeItem(drag.current, sceneRef.dragOverride.x, sceneRef.dragOverride.y)
          drag.current = null
          if (sceneRef) sceneRef.dragOverride = null
        }}
      />
      <div className="edit-bar">
        <span className="small">道具をドラッグして好きな場所に置いてね</span>
        <button className="btn small primary" onClick={onDone}>
          完了
        </button>
      </div>
    </>
  )
}

function ConstellationEditor({ id, onDone }: { id?: string; onDone: () => void }) {
  const existing = useStore((s) => s.game.constellations.find((c) => c.id === id))
  const [edges, setEdges] = useState<[number, number][]>(existing?.edges ?? [])
  const [sel, setSel] = useState<number | null>(null)
  const [name, setName] = useState(existing?.name ?? '')
  useEffect(() => {
    if (sceneRef) sceneRef.editMode = 'constellation'
    return () => {
      if (sceneRef) {
        sceneRef.editMode = 'none'
        sceneRef.draftEdges = []
        sceneRef.draftSelected = null
      }
    }
  }, [])
  useEffect(() => {
    if (!sceneRef) return
    sceneRef.draftEdges = edges
    sceneRef.draftSelected = sel
  }, [edges, sel])
  return (
    <>
      <div
        className="edit-layer"
        onPointerDown={(e) => {
          const i = sceneRef?.pickStar(e.clientX, e.clientY)
          if (i == null) return
          if (sel !== null && sel !== i) setEdges([...edges, [sel, i]])
          setSel(i)
        }}
      />
      <div className="edit-bar" style={{ flexWrap: 'wrap', borderRadius: 16 }}>
        <span className="small">明るい星を順にタップしてつなげる</span>
        <button className="btn small" onClick={() => setSel(null)}>
          線を区切る
        </button>
        <button className="btn small" disabled={!edges.length} onClick={() => { setEdges(edges.slice(0, -1)); setSel(edges.length > 1 ? edges[edges.length - 2][1] : null) }}>
          ひとつ戻す
        </button>
        <input className="input" style={{ width: 130, minHeight: 30, padding: '3px 8px' }} placeholder="星座の名前" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn small ghost" onClick={onDone}>
          やめる
        </button>
        <button
          className="btn small primary"
          disabled={!edges.length || !name.trim()}
          onClick={() => {
            saveConstellation({ name: name.trim(), edges }, id)
            onDone()
          }}
        >
          保存
        </button>
      </div>
    </>
  )
}
