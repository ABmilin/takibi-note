import { useState } from 'react'
import type { Task } from '../../types'
import { Icon } from '../../components/Icon'
import { CategoryChip, categoryColor } from '../../components/ui'
import { useStore } from '../../store/store'
import { toggleStep, toggleTask } from '../../store/actions'
import { formatMD, todayKey } from '../../lib/date'
import { placeIcon, placeName } from '../../lib/places'

export function TaskItem({ task, onEdit, showDate }: { task: Task; onEdit: () => void; showDate?: boolean }) {
  const cats = useStore((s) => s.categories)
  const all = useStore((s) => s)
  const goal = useStore((s) => s.goals.find((g) => g.id === task.goalId))
  const [open, setOpen] = useState(false)
  const overdue = !task.done && task.date < todayKey()
  const steps = task.steps ?? []
  const stepsDone = steps.filter((x) => x.done).length
  return (
    <div className={`item-wrap ${open ? 'open' : ''}`}>
    <div className={`item ${task.done ? 'done' : ''}`} style={{ borderLeftColor: categoryColor(cats, task.categoryId) }}>
      <button className={`check ${task.done ? 'on' : ''}`} onClick={() => toggleTask(task.id)} aria-label={task.done ? '未達成に戻す' : '達成にする'}>
        {task.done && <Icon name="check" size={16} stroke={2.4} />}
      </button>
      <div className="grow" style={{ minWidth: 0, flex: 1 }} onClick={onEdit}>
        <div className="title">{task.title}</div>
        <div className="meta">
          {steps.length > 0 && (
            <button
              className={`chip step-chip ${open ? 'on' : ''}`}
              onClick={(e) => {
                e.stopPropagation()
                setOpen(!open)
              }}
              aria-expanded={open}
              aria-label={`手順 ${stepsDone}/${steps.length}`}
            >
              <Icon name={open ? 'down' : 'right'} size={10} />
              {stepsDone}/{steps.length}
            </button>
          )}
          {(showDate || overdue) && <span className="chip" style={overdue ? { color: 'var(--danger)' } : undefined}>{formatMD(task.date)}</span>}
          <span className="chip">
            <Icon name={placeIcon(all, task.place)} size={11} />
            {placeName(all, task.place)}
          </span>
          <span className="chip">{task.weight === 'light' ? '軽い' : '重い'}</span>
          <CategoryChip id={task.categoryId} />
          {goal && (
            <span className="chip">
              <Icon name="goal" size={11} />
              {goal.title}
            </span>
          )}
          {task.seriesId && <span className="chip">繰り返し</span>}
        </div>
      </div>
      <button className="btn icon ghost" onClick={onEdit} aria-label="編集">
        <Icon name="edit" size={17} />
      </button>
    </div>
    {open && steps.length > 0 && (
      <div className="steps">
        {steps.map((st) => (
          <button key={st.id} className={`step ${st.done ? 'done' : ''}`} onClick={() => toggleStep(task.id, st.id)}>
            <span className={`check small ${st.done ? 'on' : ''}`}>{st.done && <Icon name="check" size={11} stroke={2.6} />}</span>
            <span>{st.text}</span>
          </button>
        ))}
        {!task.done && stepsDone === steps.length && (
          <button className="btn small primary" style={{ alignSelf: 'flex-start', marginTop: 2 }} onClick={() => toggleTask(task.id)}>
            <Icon name="check" size={13} />
            手順が全部できた！タスクも終わりにする
          </button>
        )}
      </div>
    )}
    </div>
  )
}
