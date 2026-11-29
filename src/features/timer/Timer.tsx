// ポモドーロタイマー（デジタル／アナログの見た目を切り替えられる）
// 時間の進みは App の useTimerTick が見ていて、ここは表示と操作だけ。
import { useState } from 'react'
import { useStore } from '../../store/store'
import { useNow, Seg } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { finishWorkEarly, pauseTimer, resumeTimer, setTimerTask, startWork, stopTimer, updateSettings } from '../../store/actions'
import { isoToKey, todayKey } from '../../lib/date'

const PHASE_LABEL = { idle: '待機中', work: '作業中', short: '休憩', long: '長めの休憩' } as const

export function useRemaining() {
  const timer = useStore((s) => s.timer)
  const settings = useStore((s) => s.settings.timer)
  const now = useNow(250)
  const min = timer.phase === 'work' || timer.phase === 'idle' ? settings.work : timer.phase === 'long' ? settings.longBreak : settings.shortBreak
  const total = min * 60000
  const remaining = timer.endAt ? Math.max(0, timer.endAt - now) : timer.pausedRemaining ?? total
  return { timer, remaining, total, paused: timer.phase !== 'idle' && timer.endAt === null }
}

export const fmt = (ms: number) => {
  const sec = Math.ceil(ms / 1000)
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
}

/** アナログ表示：残り時間を扇形で表す（キッチンタイマーのような見た目） */
function AnalogClock({ remaining, total, size, phase }: { remaining: number; total: number; size: number; phase: string }) {
  const frac = Math.max(0, Math.min(1, remaining / total))
  const r = 44
  const a = frac * Math.PI * 2
  const x = 50 + r * Math.sin(a)
  const y = 50 - r * Math.cos(a)
  const color = phase === 'work' || phase === 'idle' ? 'rgba(232,149,90,0.5)' : 'rgba(150,180,220,0.42)'
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="rgba(10,14,26,0.45)" stroke="rgba(236,230,218,0.25)" strokeWidth="0.8" />
      {frac > 0.0005 && frac < 0.9995 && <path d={`M50 50 L50 ${50 - r} A${r} ${r} 0 ${frac > 0.5 ? 1 : 0} 1 ${x} ${y} Z`} fill={color} />}
      {frac >= 0.9995 && <circle cx="50" cy="50" r={r} fill={color} />}
      {Array.from({ length: 60 }, (_, i) => {
        const t = (i / 60) * Math.PI * 2
        const long = i % 5 === 0
        const r1 = long ? 40 : 43
        return <line key={i} x1={50 + r1 * Math.sin(t)} y1={50 - r1 * Math.cos(t)} x2={50 + 46 * Math.sin(t)} y2={50 - 46 * Math.cos(t)} stroke="rgba(236,230,218,0.55)" strokeWidth={long ? 1 : 0.4} />
      })}
      <line x1="50" y1="50" x2={50 + 36 * Math.sin(a)} y2={50 - 36 * Math.cos(a)} stroke="#ece6da" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="50" cy="50" r="2.2" fill="#ece6da" />
    </svg>
  )
}

export function TimerControls({ big }: { big?: boolean }) {
  const { timer, paused } = useRemaining()
  const sz = big ? 20 : 17
  const cls = big ? 'btn' : 'btn icon small'
  if (timer.phase === 'idle')
    return (
      <button className={`${cls} primary`} onClick={() => startWork(timer.taskId)} aria-label="作業をはじめる">
        <Icon name="play" size={sz} />
        {big && 'はじめる'}
      </button>
    )
  return (
    <div className="row" style={{ gap: 6 }}>
      {paused ? (
        <button className={`${cls} primary`} onClick={resumeTimer} aria-label="再開">
          <Icon name="play" size={sz} />
          {big && '再開'}
        </button>
      ) : (
        <button className={cls} onClick={pauseTimer} aria-label="一時停止">
          <Icon name="pause" size={sz} />
          {big && '一時停止'}
        </button>
      )}
      {big && timer.phase === 'work' && (
        <button className={cls} onClick={finishWorkEarly}>
          <Icon name="skip" size={sz} />
          ここで区切る
        </button>
      )}
      {timer.phase !== 'work' && (
        <button className={cls} onClick={() => startWork(timer.taskId)} aria-label="休憩をとばす">
          <Icon name="skip" size={sz} />
          {big && '休憩をとばす'}
        </button>
      )}
      <button className={`${cls} ghost`} onClick={stopTimer} aria-label="やめる">
        <Icon name="stop" size={sz} />
        {big && 'やめる'}
      </button>
    </div>
  )
}

export function MiniTimer({ onOpen }: { onOpen: () => void }) {
  const { timer, remaining, paused } = useRemaining()
  return (
    <div className="mini-timer">
      <span className="small muted" onClick={onOpen}>
        {PHASE_LABEL[timer.phase]}
        {paused ? '（停止中）' : ''}
      </span>
      <span className="num" onClick={onOpen}>
        {fmt(remaining)}
      </span>
      <TimerControls />
    </div>
  )
}

export function TimerView({ large }: { large?: boolean }) {
  const { timer, remaining, total, paused } = useRemaining()
  const style = useStore((s) => s.settings.clockStyle)
  const tasks = useStore((s) => s.tasks)
  const pomos = useStore((s) => s.pomodoros)
  const [pick, setPick] = useState(false)
  const today = todayKey()
  const todaysOpen = tasks.filter((t) => !t.done && t.date <= today)
  const todayCount = pomos.filter((p) => isoToKey(p.end) === today).length
  const linked = tasks.find((t) => t.id === timer.taskId)
  const h = Math.min(window.innerHeight, 440)
  const clockSize = large ? h * 0.5 : h * 0.4
  return (
    <div className="timer-big">
      <div className="phase-label">
        {PHASE_LABEL[timer.phase]}
        {paused ? '（停止中）' : ''} ・ 今日 {todayCount} 回
      </div>
      {style === 'digital' ? (
        <div className="digital" style={{ fontSize: clockSize * 0.46 }}>
          {fmt(remaining)}
        </div>
      ) : (
        <AnalogClock remaining={remaining} total={total} size={clockSize} phase={timer.phase} />
      )}
      <div className="row small muted" style={{ gap: 6 }}>
        {style === 'analog' && <span style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(remaining)}</span>}
        {(timer.phase === 'idle' || timer.phase === 'work') && (
          <button className="btn small ghost" onClick={() => setPick(!pick)}>
            {linked ? `作業：${linked.title}` : 'タスクを選ぶ（なくてもOK）'}
          </button>
        )}
      </div>
      {pick && (
        <div className="list" style={{ maxWidth: 360, width: '100%', maxHeight: 130, overflowY: 'auto' }}>
          <button
            className="btn small ghost"
            onClick={() => {
              setTimerTask(null)
              setPick(false)
            }}
          >
            選ばない
          </button>
          {todaysOpen.map((t) => (
            <button
              key={t.id}
              className="btn small"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => {
                setTimerTask(t.id)
                setPick(false)
              }}
            >
              {t.title}
            </button>
          ))}
        </div>
      )}
      <TimerControls big />
      <Seg value={style} onChange={(v) => updateSettings((s) => (s.clockStyle = v))} options={[{ value: 'digital', label: 'デジタル' }, { value: 'analog', label: 'アナログ' }]} />
    </div>
  )
}

/** タイマーの画面（左のメニューの「タイマー」） */
export function TimerPanel() {
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>タイマー</h2>
        <div className="grow" />
      </div>
      <div className="panel-body" style={{ display: 'flex' }}>
        <TimerView large />
      </div>
    </div>
  )
}
