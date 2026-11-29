// 習慣トラッカー：毎日（または決めた曜日に）やることにチェックをつけて、続いた回数を見る
import { useState } from 'react'
import type { Habit, ID } from '../../types'
import { useStore } from '../../store/store'
import { CategorySelect, Confirm, Field, Modal, categoryColor } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { addHabit, deleteHabit, toggleHabit, updateHabit } from '../../store/actions'
import { addDays, fromKey, todayKey, WEEKDAYS } from '../../lib/date'
import { habitStreak, isHabitDay } from '../../lib/habit'

export function HabitTab() {
  const habits = useStore((s) => s.habits)
  const log = useStore((s) => s.habitLog)
  const cats = useStore((s) => s.categories)
  const [editing, setEditing] = useState<Habit | 'new' | null>(null)
  const today = todayKey()
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

  return (
    <div>
      <div className="row" style={{ marginBottom: 8 }}>
        <span className="small muted">チェックは今日の分だけXPが入ります（+3）。過去の日もタップでつけ直せます。</span>
        <div className="grow" />
        <button className="btn small primary" onClick={() => setEditing('new')}>
          <Icon name="plus" size={14} />
          習慣を追加
        </button>
      </div>
      <div className="list" style={{ gap: 7 }}>
        {habits.map((h) => {
          const done = new Set(log[h.id] ?? [])
          const streak = habitStreak(h, log[h.id] ?? [])
          return (
            <div key={h.id} className="item" style={{ flexDirection: 'column', alignItems: 'stretch', borderLeftColor: categoryColor(cats, h.categoryId) }}>
              <div className="row">
                <span className="title" style={{ fontWeight: 600 }}>
                  {h.title}
                </span>
                <span className="small muted">{h.weekdays.length ? h.weekdays.map((w) => WEEKDAYS[w]).join('・') : '毎日'}</span>
                <span className="chip" style={{ color: streak ? 'var(--lantern)' : undefined }}>
                  {streak}回つづいてる
                </span>
                <button className="btn icon ghost" onClick={() => setEditing(h)} aria-label="編集">
                  <Icon name="edit" size={16} />
                </button>
              </div>
              <div className="row" style={{ gap: 4, marginTop: 6 }}>
                {days.map((d) => {
                  const target = isHabitDay(h, d)
                  const on = done.has(d)
                  return (
                    <button
                      key={d}
                      className="habit-day"
                      style={{
                        background: on ? categoryColor(cats, h.categoryId) : 'transparent',
                        opacity: target ? 1 : 0.35,
                        borderColor: d === today ? 'var(--text)' : undefined,
                      }}
                      onClick={() => toggleHabit(h.id, d)}
                      aria-label={`${d} ${on ? 'やった' : 'まだ'}`}
                    >
                      <span>{WEEKDAYS[fromKey(d).getDay()]}</span>
                      {on && <Icon name="check" size={12} stroke={2.6} />}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
        {habits.length === 0 && <div className="empty">「毎日読書」「週3で運動」みたいな習慣を追加してみよう</div>}
      </div>
      {editing && <HabitForm habit={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

/** 今日の画面に出す、今日やる習慣のチェック */
export function TodayHabits() {
  const habits = useStore((s) => s.habits)
  const log = useStore((s) => s.habitLog)
  const cats = useStore((s) => s.categories)
  const today = todayKey()
  const list = habits.filter((h) => isHabitDay(h, today))
  if (!list.length) return null
  return (
    <>
      <div className="section-title">今日の習慣</div>
      <div className="row wrap" style={{ gap: 5 }}>
        {list.map((h) => {
          const on = (log[h.id] ?? []).includes(today)
          const col = categoryColor(cats, h.categoryId)
          return (
            <button key={h.id} className="chip" style={{ padding: '4px 10px', border: `1px solid ${col}`, background: on ? col : undefined, color: on ? '#16110c' : 'var(--text)' }} onClick={() => toggleHabit(h.id)}>
              {on && <Icon name="check" size={12} stroke={2.6} />}
              {h.title}
            </button>
          )
        })}
      </div>
    </>
  )
}

function HabitForm({ habit, onClose }: { habit?: Habit; onClose: () => void }) {
  const [title, setTitle] = useState(habit?.title ?? '')
  const [weekdays, setWeekdays] = useState<number[]>(habit?.weekdays ?? [])
  const [categoryId, setCategoryId] = useState<ID | null>(habit?.categoryId ?? null)
  const [confirm, setConfirm] = useState(false)
  const save = () => {
    if (!title.trim()) return
    if (habit) updateHabit(habit.id, { title: title.trim(), weekdays, categoryId })
    else addHabit(title.trim(), weekdays, categoryId)
    onClose()
  }
  return (
    <>
      <Modal
        title={habit ? '習慣を編集' : '習慣を追加'}
        onClose={onClose}
        footer={
          <>
            {habit && (
              <button className="btn danger" onClick={() => setConfirm(true)}>
                削除
              </button>
            )}
            <div className="grow" />
            <button className="btn ghost" onClick={onClose}>
              やめる
            </button>
            <button className="btn primary" disabled={!title.trim()} onClick={save}>
              保存
            </button>
          </>
        }
      >
        <Field label="習慣">
          <input className="input" autoFocus={!habit} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例：10分読書する" />
        </Field>
        <Field label="やる曜日（選ばなければ毎日）">
          <div className="row wrap" style={{ gap: 4 }}>
            {WEEKDAYS.map((w, i) => {
              const on = weekdays.includes(i)
              return (
                <button key={w} className="btn small" style={on ? { background: 'var(--ember-soft)', borderColor: 'var(--ember)' } : undefined} onClick={() => setWeekdays(on ? weekdays.filter((x) => x !== i) : [...weekdays, i].sort())}>
                  {w}
                </button>
              )
            })}
          </div>
        </Field>
        <Field label="種類">
          <CategorySelect value={categoryId} onChange={setCategoryId} />
        </Field>
      </Modal>
      {confirm && habit && (
        <Confirm
          message={`習慣「${habit.title}」を削除しますか？これまでの記録も消えます。`}
          onCancel={() => setConfirm(false)}
          onOk={() => {
            deleteHabit(habit.id)
            onClose()
          }}
        />
      )}
    </>
  )
}
