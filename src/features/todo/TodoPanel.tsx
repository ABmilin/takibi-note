// ToDo の一覧
import { useMemo, useState } from 'react'
import type { Task } from '../../types'
import { useStore } from '../../store/store'
import { Seg } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { TaskForm } from './TaskForm'
import { TaskItem } from './TaskItem'
import { addDays, startOfWeek, todayKey } from '../../lib/date'

type Tab = 'today' | 'week' | 'open' | 'done'

export function TodoPanel() {
  const tasks = useStore((s) => s.tasks)
  const [tab, setTab] = useState<Tab>('today')
  const [editing, setEditing] = useState<Task | 'new' | null>(null)
  const today = todayKey()

  const list = useMemo(() => {
    const wk0 = startOfWeek(today)
    const wk1 = addDays(wk0, 6)
    let l = tasks
    if (tab === 'today') l = tasks.filter((t) => t.date === today || (!t.done && t.date < today))
    if (tab === 'week') l = tasks.filter((t) => t.date >= wk0 && t.date <= wk1)
    if (tab === 'open') l = tasks.filter((t) => !t.done)
    if (tab === 'done') l = tasks.filter((t) => t.done).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')).slice(0, 100)
    if (tab !== 'done') l = [...l].sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date))
    return l
  }, [tasks, tab, today])

  const todays = tasks.filter((t) => t.date === today)
  const doneCount = todays.filter((t) => t.done).length

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>ToDo</h2>
        <span className="small muted">
          今日 {doneCount}/{todays.length}
        </span>
        <div className="grow" />
        <button className="btn primary small" onClick={() => setEditing('new')}>
          <Icon name="plus" size={16} />
          追加
        </button>
      </div>
      <div style={{ padding: '0 12px 6px' }}>
        <Seg
          value={tab}
          onChange={setTab}
          options={[
            { value: 'today', label: '今日' },
            { value: 'week', label: '今週' },
            { value: 'open', label: '未達成' },
            { value: 'done', label: '達成' },
          ]}
        />
      </div>
      <div className="panel-body">
        <div className="list">
          {list.map((t) => (
            <TaskItem key={t.id} task={t} onEdit={() => setEditing(t)} showDate={tab !== 'today'} />
          ))}
          {list.length === 0 && <div className="empty">{tab === 'today' ? '今日のToDoはまだありません' : 'ここには何もありません'}</div>}
        </div>
      </div>
      {editing && <TaskForm task={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
