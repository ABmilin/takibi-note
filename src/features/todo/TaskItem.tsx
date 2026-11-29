import type { Task } from '../../types'
import { Icon } from '../../components/Icon'
import { CategoryChip, categoryColor } from '../../components/ui'
import { useStore } from '../../store/store'
import { toggleTask } from '../../store/actions'
import { formatMD, todayKey } from '../../lib/date'

export function TaskItem({ task, onEdit, showDate }: { task: Task; onEdit: () => void; showDate?: boolean }) {
  const cats = useStore((s) => s.categories)
  const goal = useStore((s) => s.goals.find((g) => g.id === task.goalId))
  const overdue = !task.done && task.date < todayKey()
  return (
    <div className={`item ${task.done ? 'done' : ''}`} style={{ borderLeftColor: categoryColor(cats, task.categoryId) }}>
      <button className={`check ${task.done ? 'on' : ''}`} onClick={() => toggleTask(task.id)} aria-label={task.done ? '未達成に戻す' : '達成にする'}>
        {task.done && <Icon name="check" size={16} stroke={2.4} />}
      </button>
      <div className="grow" style={{ minWidth: 0, flex: 1 }} onClick={onEdit}>
        <div className="title">{task.title}</div>
        <div className="meta">
          {(showDate || overdue) && <span className="chip" style={overdue ? { color: 'var(--danger)' } : undefined}>{formatMD(task.date)}</span>}
          <span className="chip">
            <Icon name={task.place === 'home' ? 'home' : 'library'} size={11} />
            {task.place === 'home' ? '家' : '図書館'}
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
  )
}
