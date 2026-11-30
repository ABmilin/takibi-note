// 今日：元気度と場所を選ぶと、合ったタスクが1つ出てくる
import { useMemo, useState } from 'react'
import type { EnergyLevel, Task } from '../../types'
import { useStore } from '../../store/store'
import { Seg } from '../../components/ui'
import { EnergyIcon, ENERGY_LABEL, Icon } from '../../components/Icon'
import { setEnergy, setPlace, startWork, toggleTask } from '../../store/actions'
import { addMonths, formatMD, isoToKey, todayKey } from '../../lib/date'
import { xpOnDate } from '../../lib/game'
import { TaskForm } from '../todo/TaskForm'
import { MemoForm } from '../memo/MemoForm'
import { OutingModal } from './OutingModal'
import { TodayHabits } from '../goal/HabitTab'
import { diffDays } from '../../lib/date'
import { isOmikujiTime } from '../../store/actions'
import { OmikujiCard } from '../fun/Omikuji'
import { RequestCard } from '../fun/RequestCard'
import { PlacePicker } from '../../components/PlacePicker'
import { FirstOneCard } from '../fun/FirstOne'
import { isOutside } from '../../lib/places'
import { ANY_PLACE } from '../../types'

/** 元気度に合わせて、タスクの並び順を決める */
export function recommend(tasks: Task[], energy: EnergyLevel | undefined, place: string): Task[] {
  const today = todayKey()
  // その場所のタスクと、「どこでも」のタスク
  const c = tasks.filter((t) => !t.done && t.date <= today && (t.place === place || t.place === ANY_PLACE))
  const light = c.filter((t) => t.weight === 'light')
  const heavy = c.filter((t) => t.weight === 'heavy')
  if (energy === 1) return light // 元気が低い日は軽いものだけ
  if (energy === 3) return [...heavy, ...light]
  return [...light, ...heavy]
}

export function TodayPanel({ onOpenTimer, onBurn, onOmikuji }: { onOpenTimer: () => void; onBurn: () => void; onOmikuji: () => void }) {
  const d = useStore((s) => s)
  const today = todayKey()
  const energy = d.energy[today]
  const place = d.ui.place
  const [skip, setSkip] = useState(0)
  const [adding, setAdding] = useState(false)
  const [memo, setMemo] = useState(false)
  const [outing, setOuting] = useState(false)

  const recs = useMemo(() => recommend(d.tasks, energy, place), [d.tasks, energy, place])
  const rec = recs.length ? recs[skip % recs.length] : null
  const todays = d.tasks.filter((t) => t.date === today)
  const pomosToday = d.pomodoros.filter((p) => isoToKey(p.end) === today).length

  // 1か月前・1年前の今日のメモ
  const lookback = useMemo(() => {
    const m1 = addMonths(today, -1)
    const y1 = addMonths(today, -12)
    const a = d.memos.find((m) => m.date === y1)
    const b = d.memos.find((m) => m.date === m1)
    if (a) return { label: '1年前の今日', memo: a }
    if (b) return { label: '1か月前の今日', memo: b }
    return null
  }, [d.memos, today])

  const upcoming = d.goals
    .filter((g) => !g.achievedAt)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 3)
  const omikuji = d.game.omikuji[today]
  const hour = new Date().getHours()
  const greeting = hour < 5 ? '夜おそくまでおつかれさま' : hour < 11 ? 'おはよう' : hour < 17 ? 'こんにちは' : 'こんばんは'

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>今日</h2>
        <span className="small muted">{formatMD(today)}</span>
        <div className="grow" />
        <span className="small muted">
          ToDo {todays.filter((t) => t.done).length}/{todays.length} ・ ポモドーロ {pomosToday} ・ {xpOnDate(d, today)} XP
        </span>
      </div>
      <div className="panel-body">
        <FirstOneCard onOpenTimer={onOpenTimer} />
        <div className="small muted" style={{ marginBottom: 8 }}>
          {greeting}。今の元気と、いる場所を選んでね。
        </div>
        <div className="row wrap" style={{ gap: 10, marginBottom: 10 }}>
          <Seg
            value={energy ?? 0}
            onChange={(v) => {
              setEnergy(today, v as EnergyLevel)
              setSkip(0)
            }}
            options={([1, 2, 3] as EnergyLevel[]).map((l) => ({
              value: l,
              label: (
                <>
                  <EnergyIcon level={l} size={18} />
                  {ENERGY_LABEL[l]}
                </>
              ),
            }))}
          />
          <PlacePicker
            value={place}
            onChange={(v) => {
              setPlace(v)
              setSkip(0)
            }}
          />
        </div>

        {energy ? (
          rec ? (
            <div className="rec-card">
              <div className="small muted">いまの1つ</div>
              <div className="title" style={{ margin: '2px 0 10px' }}>
                {rec.title}
                {(() => {
                  const next = rec.steps?.find((x) => !x.done)
                  return next ? <div className="small muted" style={{ fontWeight: 400, marginTop: 2 }}>次の手順：{next.text}</div> : null
                })()}
              </div>
              <div className="row wrap">
                <button
                  className="btn primary"
                  onClick={() => {
                    startWork(rec.id)
                    onOpenTimer()
                  }}
                >
                  <Icon name="play" size={16} />
                  ポモドーロで始める
                </button>
                <button className="btn" onClick={() => toggleTask(rec.id)}>
                  <Icon name="check" size={16} />
                  終わった
                </button>
                {recs.length > 1 && (
                  <button className="btn ghost" onClick={() => setSkip(skip + 1)}>
                    別のにする（{recs.length}件）
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="rec-card">
              <div style={{ marginBottom: 8 }}>
                {energy === 1
                  ? 'この場所でできる軽いタスクはないみたい。今日は休むのも大事だよ。'
                  : 'この場所でできる、今日のタスクはありません。'}
              </div>
              <button className="btn small" onClick={() => setAdding(true)}>
                <Icon name="plus" size={14} />
                ToDoを追加
              </button>
            </div>
          )
        ) : (
          <div className="empty" style={{ textAlign: 'left', padding: '4px 0' }}>
            元気度を選ぶと、合ったタスクが1つ出てきます。
          </div>
        )}

        <div className="row wrap" style={{ marginTop: 12 }}>
          <button className="btn small" onClick={() => setMemo(true)}>
            <Icon name="memo" size={15} />
            今日やったことを書く
          </button>
          {!isOutside(d, place) && (
            <button className="btn small" onClick={() => setOuting(true)}>
              <Icon name="walk" size={15} />
              出かける準備
            </button>
          )}
          <button className="btn small" onClick={() => setAdding(true)}>
            <Icon name="plus" size={15} />
            ToDo
          </button>
          <button className="btn small" onClick={onBurn}>
            <Icon name="burn" size={15} />
            燃やす
          </button>
          {!omikuji && isOmikujiTime() && (
            <button className="btn small" onClick={onOmikuji} style={{ borderColor: 'var(--lantern)', color: 'var(--lantern)' }}>
              <Icon name="omikuji" size={15} />
              朝のおみくじ
            </button>
          )}
        </div>

        <RequestCard />

        <TodayHabits />

        {upcoming.length > 0 && (
          <>
            <div className="section-title">近づいているゴール</div>
            <div className="list">
              {upcoming.map((g) => {
                const left = diffDays(today, g.deadline)
                const done = d.tasks.filter((t) => t.goalId === g.id)
                return (
                  <div key={g.id} className="goal-card" style={left <= 3 ? { borderColor: 'var(--ember)', background: 'var(--ember-soft)' } : undefined}>
                    <Icon name="flag" size={16} />
                    <span className="title" style={{ flex: 1, fontWeight: 600 }}>
                      {g.title}
                    </span>
                    <span className="small muted">
                      {done.filter((t) => t.done).length}/{done.length}
                    </span>
                    <span style={{ fontWeight: 600, color: left <= 3 ? 'var(--ember)' : 'var(--lantern)', whiteSpace: 'nowrap' }}>{left > 0 ? `あと${left}日` : left === 0 ? '今日まで' : `${-left}日すぎ`}</span>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {omikuji && (
          <>
            <div className="section-title">今朝のおみくじ</div>
            <OmikujiCard r={omikuji} compact />
          </>
        )}

        {d.game.mealDates[today] && (
          <>
            <div className="section-title">今日のキャンプ飯</div>
            <div className="item" style={{ borderLeftColor: 'var(--lantern)' }}>
              {d.game.mealDates[today]}
            </div>
          </>
        )}

        {lookback && (
          <>
            <div className="section-title">{lookback.label}</div>
            <div className="item" style={{ borderLeftColor: 'var(--moon)', whiteSpace: 'pre-wrap' }}>
              {lookback.memo.text}
            </div>
          </>
        )}
      </div>
      {adding && <TaskForm onClose={() => setAdding(false)} />}
      {memo && <MemoForm onClose={() => setMemo(false)} />}
      {outing && <OutingModal onClose={() => setOuting(false)} />}
    </div>
  )
}
