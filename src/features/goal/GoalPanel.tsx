// ゴール：タスクをひもづけて、進み具合と残り日数を見る
import { useState } from 'react'
import type { Goal, Task } from '../../types'
import { useStore } from '../../store/store'
import { CategorySelect, Confirm, Field, Modal, categoryColor } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { addGoal, deleteGoal, updateGoal } from '../../store/actions'
import { addDays, diffDays, formatMD, todayKey } from '../../lib/date'
import { TaskItem } from '../todo/TaskItem'
import { TaskForm } from '../todo/TaskForm'
import { HabitTab } from './HabitTab'
import { Seg } from '../../components/ui'

export function GoalPanel() {
  const goals = useStore((s) => s.goals)
  const tasks = useStore((s) => s.tasks)
  const cats = useStore((s) => s.categories)
  const [editing, setEditing] = useState<Goal | 'new' | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [taskEdit, setTaskEdit] = useState<{ task?: Task; goalId: string } | null>(null)
  const [tab, setTab] = useState<'goal' | 'habit'>('goal')
  const today = todayKey()
  const sorted = [...goals].sort((a, b) => Number(!!a.achievedAt) - Number(!!b.achievedAt) || a.deadline.localeCompare(b.deadline))

  return (
    <div className="panel">
      <div className="panel-head">
        <Seg value={tab} onChange={setTab} options={[{ value: 'goal', label: 'ゴール' }, { value: 'habit', label: '習慣' }]} />
        <div className="grow" />
        {tab === 'goal' && (
          <button className="btn primary small" onClick={() => setEditing('new')}>
            <Icon name="plus" size={16} />
            ゴールを作る
          </button>
        )}
      </div>
      <div className="panel-body">
        {tab === 'habit' ? (
          <HabitTab />
        ) : (
        <>
        <div className="list" style={{ gap: 8 }}>
          {sorted.map((g) => {
            const linked = tasks.filter((t) => t.goalId === g.id)
            const done = linked.filter((t) => t.done).length
            const left = diffDays(today, g.deadline)
            const isOpen = open === g.id
            return (
              <div key={g.id} className="item" style={{ flexDirection: 'column', alignItems: 'stretch', borderLeftColor: g.categoryId ? categoryColor(cats, g.categoryId) : 'var(--lantern)' }}>
                <div className="row" onClick={() => setOpen(isOpen ? null : g.id)}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="title" style={{ fontWeight: 600 }}>
                      {g.title}
                      {g.achievedAt && <span className="chip" style={{ marginLeft: 6, color: 'var(--lantern)' }}>達成</span>}
                    </div>
                    <div className="small muted">
                      {formatMD(g.deadline)}まで ・ {g.achievedAt ? 'おつかれさま' : left > 0 ? `あと${left}日` : left === 0 ? '今日まで' : `${-left}日すぎています`}
                    </div>
                  </div>
                  <div className="small" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {done}/{linked.length}
                  </div>
                  <button
                    className="btn icon ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      setEditing(g)
                    }}
                    aria-label="編集"
                  >
                    <Icon name="edit" size={17} />
                  </button>
                </div>
                <div className="progress" style={{ marginTop: 6 }}>
                  <div style={{ width: `${linked.length ? (done / linked.length) * 100 : 0}%` }} />
                </div>
                {isOpen && (
                  <div style={{ marginTop: 8 }}>
                    <div className="list">
                      {linked
                        .sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date))
                        .map((t) => (
                          <TaskItem key={t.id} task={t} showDate onEdit={() => setTaskEdit({ task: t, goalId: g.id })} />
                        ))}
                    </div>
                    <button className="btn small" style={{ marginTop: 6 }} onClick={() => setTaskEdit({ goalId: g.id })}>
                      <Icon name="plus" size={14} />
                      このゴールのタスクを追加
                    </button>
                  </div>
                )}
              </div>
            )
          })}
          {goals.length === 0 && <div className="empty">ゴールを作って、タスクをひもづけよう</div>}
        </div>
        </>
        )}
      </div>
      {editing && <GoalForm goal={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      {taskEdit && <TaskForm task={taskEdit.task} defaultGoal={taskEdit.goalId} onClose={() => setTaskEdit(null)} />}
    </div>
  )
}

export function GoalForm({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const [title, setTitle] = useState(goal?.title ?? '')
  const [deadline, setDeadline] = useState(goal?.deadline ?? addDays(todayKey(), 14))
  const [categoryId, setCategoryId] = useState(goal?.categoryId ?? null)
  const [note, setNote] = useState(goal?.note ?? '')
  const [confirm, setConfirm] = useState(false)
  const valid = title.trim() && deadline
  const save = () => {
    if (!valid) return
    const input = { title: title.trim(), deadline, categoryId, note }
    if (goal) updateGoal(goal.id, input)
    else addGoal(input)
    onClose()
  }
  return (
    <>
      <Modal
        title={goal ? 'ゴールを編集' : 'ゴールを作る'}
        onClose={onClose}
        footer={
          <>
            {goal && (
              <button className="btn danger" onClick={() => setConfirm(true)}>
                削除
              </button>
            )}
            <div className="grow" />
            <button className="btn ghost" onClick={onClose}>
              やめる
            </button>
            <button className="btn primary" disabled={!valid} onClick={save}>
              保存
            </button>
          </>
        }
      >
        <Field label="ゴール">
          <input className="input" autoFocus={!goal} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例：小説を1冊読み終える" />
        </Field>
        <Field label="期限">
          <input className="input" type="date" style={{ maxWidth: 190 }} value={deadline} onChange={(e) => e.target.value && setDeadline(e.target.value)} />
        </Field>
        <Field label="種類">
          <CategorySelect value={categoryId} onChange={setCategoryId} />
        </Field>
        <Field label="メモ">
          <textarea className="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </Modal>
      {confirm && goal && (
        <Confirm
          message={`ゴール「${goal.title}」を削除しますか？ひもづいたタスクは残ります。`}
          onCancel={() => setConfirm(false)}
          onOk={() => {
            deleteGoal(goal.id)
            onClose()
          }}
        />
      )}
    </>
  )
}
