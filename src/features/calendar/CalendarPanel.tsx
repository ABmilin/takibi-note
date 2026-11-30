// カレンダー（月・週・1日の表示を切り替えられる）
// 予定・ToDo・メモ・元気度・ポモドーロが、日付ごとにまとめて表示される。
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppData, CalendarFilters, DateKey, EnergyLevel, EventItem, Goal, Memo, PomodoroSession, Task } from '../../types'
import { useStore } from '../../store/store'
import { placeName } from '../../lib/places'
import { Seg, categoryColor, ExpandButton } from '../../components/ui'
import { EnergyIcon, ENERGY_LABEL, Icon } from '../../components/Icon'
import { addDays, addMonths, diffDays, formatTime, formatYMD, fromKey, isoToKey, rangeKeys, startOfWeek, todayKey, WEEKDAYS } from '../../lib/date'
import { eventsInRange, type EventOccurrence } from '../../lib/repeat'
import { setEnergy, toggleTask, updateSettings } from '../../store/actions'
import { EventForm } from './EventForm'
import { TaskForm } from '../todo/TaskForm'
import { MemoForm } from '../memo/MemoForm'

type View = 'month' | 'week' | 'day'

interface DayData {
  habits: string[]
  goals: Goal[]
  tasks: Task[]
  memos: Memo[]
  energy?: EnergyLevel
  pomos: PomodoroSession[]
}

function buildDays(d: AppData, from: DateKey, to: DateKey, f: CalendarFilters): Map<DateKey, DayData> {
  const m = new Map<DateKey, DayData>()
  for (const k of rangeKeys(from, to)) m.set(k, { habits: [], goals: [], tasks: [], memos: [], pomos: [] })
  if (f.habits) for (const h of d.habits) for (const day of d.habitLog[h.id] ?? []) m.get(day)?.habits.push(h.title)
  if (f.goals) for (const g of d.goals) m.get(g.deadline)?.goals.push(g)
  for (const t of d.tasks) {
    const day = m.get(t.date)
    if (!day) continue
    if ((t.done && f.todoDone) || (!t.done && f.todoOpen)) day.tasks.push(t)
  }
  if (f.memos) for (const me of d.memos) m.get(me.date)?.memos.push(me)
  if (f.pomodoro) for (const p of d.pomodoros) m.get(isoToKey(p.end))?.pomos.push(p)
  if (f.energy) for (const [k, v] of Object.entries(d.energy)) {
    const day = m.get(k)
    if (day) day.energy = v
  }
  m.forEach((v) => v.tasks.sort((a, b) => Number(a.done) - Number(b.done)))
  return m
}

const PRESETS: { label: string; f: CalendarFilters }[] = [
  { label: '全部', f: { events: true, todoOpen: true, todoDone: true, memos: true, energy: true, pomodoro: true, goals: true, habits: true } },
  { label: '予定だけ', f: { events: true, todoOpen: false, todoDone: false, memos: false, energy: false, pomodoro: false, goals: false, habits: false } },
  { label: 'ToDoだけ', f: { events: false, todoOpen: true, todoDone: true, memos: false, energy: false, pomodoro: false, goals: false, habits: false } },
  { label: 'ポモドーロだけ', f: { events: false, todoOpen: false, todoDone: false, memos: false, energy: false, pomodoro: true, goals: false, habits: false } },
  { label: 'ゴールだけ', f: { events: false, todoOpen: false, todoDone: false, memos: false, energy: false, pomodoro: false, goals: true, habits: false } },
  { label: '習慣だけ', f: { events: false, todoOpen: false, todoDone: false, memos: false, energy: false, pomodoro: false, goals: false, habits: true } },
]

const FILTER_LABELS: { key: keyof CalendarFilters; label: string }[] = [
  { key: 'events', label: '予定' },
  { key: 'todoOpen', label: '未達成のToDo' },
  { key: 'todoDone', label: '達成したToDo' },
  { key: 'memos', label: 'メモ' },
  { key: 'energy', label: '元気度' },
  { key: 'pomodoro', label: 'ポモドーロ' },
  { key: 'goals', label: 'ゴールの期限' },
  { key: 'habits', label: '習慣' },
]

type Editing =
  | { kind: 'event'; occ?: EventOccurrence; date?: DateKey }
  | { kind: 'task'; task?: Task; date?: DateKey }
  | { kind: 'memo'; memo?: Memo; date?: DateKey }
  | null

export function CalendarPanel() {
  const data = useStore((s) => s)
  const filters = data.settings.calendarFilters
  const [view, setView] = useState<View>('month')
  const [cursor, setCursor] = useState<DateKey>(todayKey())
  const [showFilters, setShowFilters] = useState(false)
  const [editing, setEditing] = useState<Editing>(null)

  const range = useMemo(() => {
    if (view === 'day') return { from: cursor, to: cursor }
    if (view === 'week') {
      const s = startOfWeek(cursor)
      return { from: s, to: addDays(s, 6) }
    }
    const first = cursor.slice(0, 8) + '01'
    const s = startOfWeek(first)
    return { from: s, to: addDays(s, 41) }
  }, [view, cursor])

  const days = useMemo(() => buildDays(data, range.from, range.to, filters), [data, range, filters])
  const occs = useMemo(() => (filters.events ? eventsInRange(data.events, range.from, range.to) : []), [data.events, range, filters.events])

  // 画面が小さいときも、今日の週が見えるようにスクロールする
  const bodyRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = bodyRef.current?.querySelector('.cal-cell.today') as HTMLElement | null
    el?.scrollIntoView({ block: 'nearest' })
  }, [view, cursor])

  const move = (n: number) => {
    if (view === 'month') setCursor(addMonths(cursor, n))
    else if (view === 'week') setCursor(addDays(cursor, 7 * n))
    else setCursor(addDays(cursor, n))
  }
  const title =
    view === 'month'
      ? `${fromKey(cursor).getFullYear()}年${fromKey(cursor).getMonth() + 1}月`
      : view === 'week'
        ? `${range.from.slice(5).replace('-', '/')} 〜 ${range.to.slice(5).replace('-', '/')}`
        : formatYMD(cursor)

  const openDay = (k: DateKey) => {
    setCursor(k)
    setView('day')
  }
  const colorOf = (id: string | null) => categoryColor(data.categories, id)

  return (
    <div className="panel">
      <div className="panel-head" style={{ flexWrap: 'wrap', rowGap: 6 }}>
        <button className="btn icon ghost" onClick={() => move(-1)} aria-label="前へ">
          <Icon name="left" />
        </button>
        <h2 style={{ minWidth: 0 }}>{title}</h2>
        <button className="btn icon ghost" onClick={() => move(1)} aria-label="次へ">
          <Icon name="right" />
        </button>
        <button className="btn small" onClick={() => setCursor(todayKey())}>
          今日
        </button>
        <div className="grow" />
        <Seg value={view} onChange={setView} options={[{ value: 'month', label: '月' }, { value: 'week', label: '週' }, { value: 'day', label: '日' }]} />
        <button className={`btn small ${showFilters ? 'primary' : ''}`} onClick={() => setShowFilters(!showFilters)}>
          表示
        </button>
        <button className="btn small" onClick={() => setEditing({ kind: 'event', date: cursor })}>
          <Icon name="plus" size={15} />
          予定
        </button>
        <ExpandButton />
      </div>
      {showFilters && (
        <div style={{ padding: '0 12px 8px' }}>
          <div className="row wrap" style={{ gap: 5, marginBottom: 6 }}>
            {PRESETS.map((p) => (
              <button key={p.label} className="btn small" onClick={() => updateSettings((s) => (s.calendarFilters = { ...p.f }))}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="row wrap" style={{ gap: 5 }}>
            {FILTER_LABELS.map(({ key, label }) => (
              <label key={key} className="chip" style={{ padding: '3px 9px', color: filters[key] ? 'var(--text)' : undefined }}>
                <input type="checkbox" checked={filters[key]} onChange={(e) => updateSettings((s) => (s.calendarFilters[key] = e.target.checked))} />
                {label}
              </label>
            ))}
          </div>
        </div>
      )}
      <div className="panel-body" ref={bodyRef}>
        {view === 'month' && (
          <>
            <div className="cal-grid">
              {[1, 2, 3, 4, 5, 6, 0].map((w) => (
                <div key={w} className={`cal-wd ${w === 0 ? 'sun' : w === 6 ? 'sat' : ''}`}>
                  {WEEKDAYS[w]}
                </div>
              ))}
            </div>
            {Array.from({ length: 6 }, (_, wi) => {
              const ws = addDays(range.from, wi * 7)
              return (
                <WeekRow
                  key={ws}
                  start={ws}
                  days={days}
                  occs={occs}
                  month={fromKey(cursor).getMonth()}
                  colorOf={colorOf}
                  maxLines={2}
                  onDay={openDay}
                  onEvent={(o) => setEditing({ kind: 'event', occ: o })}
                />
              )
            })}
          </>
        )}
        {view === 'week' && (
          <>
            <div className="cal-grid">
              {rangeKeys(range.from, range.to).map((k) => (
                <div key={k} className="cal-wd" onClick={() => openDay(k)}>
                  {WEEKDAYS[fromKey(k).getDay()]} {fromKey(k).getDate()}
                </div>
              ))}
            </div>
            <WeekRow
              start={range.from}
              days={days}
              occs={occs}
              colorOf={colorOf}
              maxLines={30}
              tall
              onDay={openDay}
              onEvent={(o) => setEditing({ kind: 'event', occ: o })}
              onTask={(t) => setEditing({ kind: 'task', task: t })}
            />
          </>
        )}
        {view === 'day' && (
          <DayView
            date={cursor}
            day={days.get(cursor)!}
            occs={occs}
            filters={filters}
            colorOf={colorOf}
            onEdit={setEditing}
          />
        )}
      </div>
      {editing?.kind === 'event' && (
        <EventForm event={editing.occ?.event} occurrence={editing.occ?.start} defaultDate={editing.date} onClose={() => setEditing(null)} />
      )}
      {editing?.kind === 'task' && <TaskForm task={editing.task} defaultDate={editing.date} onClose={() => setEditing(null)} />}
      {editing?.kind === 'memo' && <MemoForm memo={editing.memo} defaultDate={editing.date} onClose={() => setEditing(null)} />}
    </div>
  )
}

/** 1週間ぶんの行。何日も続く予定は、種類の色のバーで期間ぶん伸ばす */
function WeekRow({
  start,
  days,
  occs,
  month,
  colorOf,
  maxLines,
  tall,
  onDay,
  onEvent,
  onTask,
}: {
  start: DateKey
  days: Map<DateKey, DayData>
  occs: EventOccurrence[]
  month?: number
  colorOf: (id: string | null) => string
  maxLines: number
  tall?: boolean
  onDay: (k: DateKey) => void
  onEvent: (o: EventOccurrence) => void
  onTask?: (t: Task) => void
}) {
  const end = addDays(start, 6)
  const today = todayKey()
  const keys = rangeKeys(start, end)
  // 複数日の予定 → バー。重ならないように段（レーン）を分ける
  const multi = occs.filter((o) => o.end > o.start && o.end >= start && o.start <= end)
  const lanes: DateKey[] = []
  const bars = multi.map((o) => {
    const s = o.start < start ? start : o.start
    const e = o.end > end ? end : o.end
    let lane = lanes.findIndex((last) => last < s)
    if (lane === -1) {
      lane = lanes.length
      lanes.push(e)
    } else lanes[lane] = e
    return { o, col: diffDays(start, s), span: diffDays(s, e) + 1, lane }
  })
  const barSpace = lanes.length * 17

  return (
    <div className="cal-week">
      {bars.map((b, i) => (
        <div
          key={i}
          className="cal-bar"
          style={{
            left: `calc(${(b.col / 7) * 100}% + 2px)`,
            width: `calc(${(b.span / 7) * 100}% - 4px)`,
            top: 22 + b.lane * 17,
            background: colorOf(b.o.event.categoryId),
          }}
          onClick={(e) => {
            e.stopPropagation()
            onEvent(b.o)
          }}
        >
          {b.o.event.title}
        </div>
      ))}
      {keys.map((k) => {
        const d = days.get(k)
        const singles = occs.filter((o) => o.start === k && o.end === o.start)
        const lines: ReactNode[] = []
        d?.goals.forEach((g) =>
          lines.push(
            <div
              key={g.id}
              className="goal-pill"
              title="ゴールの期限"
              style={{
                background: g.achievedAt ? 'rgba(236,230,218,0.08)' : g.categoryId ? colorOf(g.categoryId) : 'var(--lantern)',
                color: g.achievedAt ? 'var(--text-faint)' : '#16110c',
              }}
            >
              <Icon name="flag" size={10} stroke={2.2} />
              {g.title}
            </div>,
          ),
        )
        singles.forEach((o, i) =>
          lines.push(
            <div
              key={'e' + i}
              className="cal-line"
              onClick={(e) => {
                e.stopPropagation()
                onEvent(o)
              }}
            >
              <span className="dot" style={{ background: colorOf(o.event.categoryId), borderRadius: 2 }} />
              {o.event.startTime && <span className="faint">{o.event.startTime}</span>}
              {o.event.title}
            </div>,
          ),
        )
        d?.tasks.forEach((t) =>
          lines.push(
            <div
              key={t.id}
              className={`cal-line ${t.done ? 'done' : ''}`}
              onClick={(e) => {
                if (!onTask) return
                e.stopPropagation()
                onTask(t)
              }}
            >
              <span className="dot" style={{ background: t.done ? 'transparent' : colorOf(t.categoryId), border: `1.5px solid ${colorOf(t.categoryId)}` }} />
              {t.title}
            </div>,
          ),
        )
        if (tall) d?.memos.forEach((m) => lines.push(<div key={m.id} className="cal-line faint">{m.text}</div>))
        const shown = lines.slice(0, maxLines)
        const more = lines.length - shown.length
        const pomoMin = d?.pomos.reduce((s, p) => s + p.minutes, 0) ?? 0
        const wd = fromKey(k).getDay()
        return (
          <div
            key={k}
            className={`cal-cell ${month !== undefined && fromKey(k).getMonth() !== month ? 'other' : ''} ${k === today ? 'today' : ''}`}
            style={tall ? { minHeight: 220 } : undefined}
            onClick={() => onDay(k)}
          >
            <div className="daynum" style={{ color: k === today ? undefined : wd === 0 ? '#d99a8e' : wd === 6 ? '#93a9d9' : undefined }}>
              {fromKey(k).getDate()}
            </div>
            <div style={{ height: barSpace }} />
            {shown}
            {more > 0 && <div className="cal-line faint">ほか{more}件</div>}
            <div className="cal-icons">
              {d?.energy && <EnergyIcon level={d.energy} size={13} />}
              {d && d.pomos.length > 0 && (
                <span className="row" style={{ gap: 1 }}>
                  <Icon name="timer" size={10} />
                  {tall ? `${d.pomos.length}回 ${pomoMin}分` : d.pomos.length}
                </span>
              )}
              {d && d.habits.length > 0 && (
                <span className="row" style={{ gap: 1 }} title={d.habits.join('、')}>
                  <Icon name="check" size={10} />
                  {d.habits.length}
                </span>
              )}
              {!tall && d && d.memos.length > 0 && (
                <span className="row" style={{ gap: 1 }}>
                  <Icon name="memo" size={10} />
                  {d.memos.length}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function DayView({
  date,
  day,
  occs,
  filters,
  colorOf,
  onEdit,
}: {
  date: DateKey
  day: DayData
  occs: EventOccurrence[]
  filters: CalendarFilters
  colorOf: (id: string | null) => string
  onEdit: (e: Editing) => void
}) {
  const energy = useStore((s) => s.energy[date])
  const all = useStore((s) => s)
  const dayOccs = occs.filter((o) => o.start <= date && o.end >= date)
  type Row = { time: string; sort: string; node: ReactNode; key: string }
  const rows: Row[] = []
  dayOccs.forEach((o, i) => {
    const multi = o.end > o.start
    const ev: EventItem = o.event
    rows.push({
      key: 'e' + i,
      sort: ev.allDay ? '00:00' : ev.startTime ?? '00:00',
      time: ev.allDay ? (multi ? `〜${o.end.slice(5).replace('-', '/')}` : '終日') : `${ev.startTime}〜${ev.endTime ?? ''}`,
      node: (
        <div onClick={() => onEdit({ kind: 'event', occ: o })} style={{ flex: 1 }}>
          <div className="row" style={{ gap: 6 }}>
            <span className="dot" style={{ background: colorOf(ev.categoryId), borderRadius: 2 }} />
            {ev.title}
          </div>
          {ev.note && <div className="small faint">{ev.note}</div>}
        </div>
      ),
    })
  })
  day.goals.forEach((g) =>
    rows.push({
      key: g.id,
      sort: '00:00',
      time: 'ゴールの期限',
      node: (
        <div className="goal-card" style={{ flex: 1 }}>
          <Icon name="flag" size={15} />
          <span style={{ color: 'var(--text)' }}>{g.title}</span>
          {g.achievedAt && <span className="chip">達成</span>}
        </div>
      ),
    }),
  )
  if (day.habits.length)
    rows.push({
      key: 'habits',
      sort: '99:97',
      time: '習慣',
      node: (
        <div className="row wrap" style={{ gap: 4, flex: 1 }}>
          {day.habits.map((t) => (
            <span key={t} className="chip">
              <Icon name="check" size={11} />
              {t}
            </span>
          ))}
        </div>
      ),
    })
  day.pomos.forEach((p) =>
    rows.push({
      key: p.id,
      sort: formatTime(p.start),
      time: `${formatTime(p.start)}〜${formatTime(p.end)}`,
      node: (
        <div className="row muted" style={{ gap: 6, flex: 1 }}>
          <Icon name="timer" size={15} />
          ポモドーロ {p.minutes}分 {p.place !== 'home' ? `（${placeName(all, p.place)}）` : ''}
          {p.interruptions > 0 && <span className="chip">中断 {p.interruptions}回</span>}
        </div>
      ),
    }),
  )
  day.tasks.forEach((t) =>
    rows.push({
      key: t.id,
      sort: t.done && t.doneAt ? formatTime(t.doneAt) : '99:98',
      time: t.done && t.doneAt ? `${formatTime(t.doneAt)} 達成` : 'ToDo',
      node: (
        <div className="row" style={{ flex: 1, gap: 8 }}>
          <button className={`check ${t.done ? 'on' : ''}`} onClick={() => toggleTask(t.id)} aria-label="達成">
            {t.done && <Icon name="check" size={15} stroke={2.4} />}
          </button>
          <span style={{ flex: 1, textDecoration: t.done ? 'line-through' : undefined, color: t.done ? 'var(--text-faint)' : undefined, borderLeft: `3px solid ${colorOf(t.categoryId)}`, paddingLeft: 6 }} onClick={() => onEdit({ kind: 'task', task: t })}>
            {t.title}
          </span>
        </div>
      ),
    }),
  )
  day.memos.forEach((m) =>
    rows.push({
      key: m.id,
      sort: '99:99',
      time: 'メモ',
      node: (
        <div style={{ flex: 1, whiteSpace: 'pre-wrap', borderLeft: `3px solid ${colorOf(m.categoryId)}`, paddingLeft: 6 }} onClick={() => onEdit({ kind: 'memo', memo: m })}>
          {m.text}
        </div>
      ),
    }),
  )
  rows.sort((a, b) => a.sort.localeCompare(b.sort))

  return (
    <div>
      <div className="row wrap" style={{ marginBottom: 8 }}>
        {filters.energy && (
          <>
            <span className="small muted">元気度</span>
            <Seg
              value={energy ?? 0}
              onChange={(v) => v && setEnergy(date, v as EnergyLevel)}
              options={([1, 2, 3] as EnergyLevel[]).map((l) => ({ value: l, label: <><EnergyIcon level={l} size={16} />{ENERGY_LABEL[l]}</> }))}
            />
          </>
        )}
        <div className="grow" />
        <button className="btn small" onClick={() => onEdit({ kind: 'task', date })}>
          <Icon name="plus" size={14} />
          ToDo
        </button>
        <button className="btn small" onClick={() => onEdit({ kind: 'memo', date })}>
          <Icon name="plus" size={14} />
          メモ
        </button>
        <button className="btn small" onClick={() => onEdit({ kind: 'event', date })}>
          <Icon name="plus" size={14} />
          予定
        </button>
      </div>
      {rows.map((r) => (
        <div key={r.key} className="timeline-item">
          <div className="time">{r.time}</div>
          {r.node}
        </div>
      ))}
      {rows.length === 0 && <div className="empty">この日はまだ何もありません</div>}
    </div>
  )
}
