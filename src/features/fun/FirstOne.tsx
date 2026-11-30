// 明日の最初の1つ
// ・寝る前に決める（明日の ToDo から選ぶか、新しく書く）
// ・次の朝、「今日」の画面の一番上に出る
import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { useStore } from '../../store/store'
import { addTask, setFirstOne, startWork, toggleTask } from '../../store/actions'
import { addDays, formatMD, todayKey } from '../../lib/date'
import { ANY_PLACE } from '../../types'

/** 「明日」の日付（夜中の0時〜4時に開いたときは、その日のこと） */
export function tomorrowKey() {
  return new Date().getHours() < 4 ? todayKey() : addDays(todayKey(), 1)
}

/** 寝る前の画面に出す：明日の最初の1つを決める */
export function FirstOnePicker() {
  const date = tomorrowKey()
  const tasks = useStore((s) => s.tasks)
  const first = useStore((s) => s.ui.firstOne)
  const [text, setText] = useState('')
  const chosen = first && first.date === date ? first.taskId : null
  const list = tasks.filter((t) => t.date === date && !t.done).slice(0, 8)
  const addNew = () => {
    const title = text.trim()
    if (!title) return
    const id = addTask({ title, date, categoryId: null, place: ANY_PLACE, weight: 'light', goalId: null, note: '' })
    if (id) setFirstOne(date, id)
    setText('')
  }
  return (
    <div>
      <div className="small muted" style={{ marginBottom: 6 }}>
        {formatMD(date)}の朝、「今日」の画面の一番上に出ます。決めなくてもOK。
      </div>
      {list.length > 0 && (
        <div className="choice-list" style={{ marginBottom: 6 }}>
          {list.map((t) => (
            <button key={t.id} className={`btn small ${chosen === t.id ? 'on' : ''}`} onClick={() => setFirstOne(date, chosen === t.id ? null : t.id)} aria-pressed={chosen === t.id}>
              {chosen === t.id && <Icon name="check" size={13} />}
              {t.title}
            </button>
          ))}
        </div>
      )}
      <div className="row" style={{ gap: 6 }}>
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={list.length ? 'または、新しく書く' : '明日いちばんにやること'}
          onKeyDown={(e) => e.key === 'Enter' && addNew()}
        />
        <button className="btn small" disabled={!text.trim()} onClick={addNew}>
          決める
        </button>
      </div>
      {chosen && !list.some((t) => t.id === chosen) && (
        <div className="small" style={{ marginTop: 6, color: 'var(--lantern)' }}>
          <Icon name="check" size={13} /> {tasks.find((t) => t.id === chosen)?.title}
        </div>
      )}
    </div>
  )
}

/** 朝、「今日」の画面の一番上に出す */
export function FirstOneCard({ onOpenTimer }: { onOpenTimer: () => void }) {
  const today = todayKey()
  const first = useStore((s) => s.ui.firstOne)
  const task = useStore((s) => (first && first.date === today ? s.tasks.find((t) => t.id === first.taskId) : undefined))
  if (!task) return null
  if (task.done)
    return (
      <div className="first-one-card done small">
        <Icon name="check" size={14} /> 昨日の自分が決めた最初の1つ「{task.title}」、できたね！
      </div>
    )
  return (
    <div className="first-one-card">
      <div className="small muted">昨日の自分が決めた、最初の1つ</div>
      <div className="title" style={{ margin: '2px 0 8px', fontWeight: 600 }}>
        {task.title}
      </div>
      <div className="row wrap">
        <button
          className="btn primary small"
          onClick={() => {
            startWork(task.id)
            onOpenTimer()
          }}
        >
          <Icon name="play" size={14} />
          ポモドーロで始める
        </button>
        <button className="btn small" onClick={() => toggleTask(task.id)}>
          <Icon name="check" size={14} />
          終わった
        </button>
      </div>
    </div>
  )
}
