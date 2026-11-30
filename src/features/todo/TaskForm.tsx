// ToDo の追加・編集
import { useState } from 'react'
import type { DateKey, ID, Place, RepeatRule, Task, TaskStep, Weight } from '../../types'
import { CategorySelect, Confirm, Field, Modal, Seg } from '../../components/ui'
import { RepeatEditor } from '../../components/RepeatEditor'
import { addTask, deleteTask, updateTask } from '../../store/actions'
import { fromKey, newId, todayKey } from '../../lib/date'
import { Icon } from '../../components/Icon'
import { PlaceChoices } from '../../components/PlacePicker'

const MAX_STEPS = 10
import { describeRule } from '../../lib/repeat'
import { useStore } from '../../store/store'

export function TaskForm({ task, defaultDate, defaultGoal, onClose }: { task?: Task; defaultDate?: DateKey; defaultGoal?: ID | null; onClose: () => void }) {
  const goals = useStore((s) => s.goals)
  const series = useStore((s) => (task?.seriesId ? s.taskSeries.find((x) => x.id === task.seriesId) : undefined))
  const uiPlace = useStore((s) => s.ui.place)
  const [title, setTitle] = useState(task?.title ?? '')
  const [date, setDate] = useState<DateKey>(task?.date ?? defaultDate ?? todayKey())
  const [categoryId, setCategoryId] = useState<ID | null>(task?.categoryId ?? null)
  const [place, setPlace] = useState<Place>(task?.place ?? uiPlace)
  const [weight, setWeight] = useState<Weight>(task?.weight ?? 'light')
  const [goalId, setGoalId] = useState<ID | null>(task?.goalId ?? defaultGoal ?? null)
  const [note, setNote] = useState(task?.note ?? '')
  const [steps, setSteps] = useState<TaskStep[]>(task?.steps ?? [])
  const [showSteps, setShowSteps] = useState((task?.steps?.length ?? 0) > 0)
  const [stepText, setStepText] = useState('')
  const addStep = () => {
    const t = stepText.trim()
    if (!t || steps.length >= MAX_STEPS) return
    setSteps([...steps, { id: newId(), text: t, done: false }])
    setStepText('')
  }
  const [repeat, setRepeat] = useState<RepeatRule | undefined>(undefined)
  const [applySeries, setApplySeries] = useState(false)
  const [confirm, setConfirm] = useState(false)

  const valid = title.trim().length > 0 && !!date
  const save = () => {
    if (!valid) return
    // 入力欄に書きかけの手順があれば、それも入れる
    const pending = stepText.trim() && steps.length < MAX_STEPS ? [{ id: newId(), text: stepText.trim(), done: false }] : []
    const all = [...steps.filter((x) => x.text.trim()), ...pending]
    const input = { title: title.trim(), date, categoryId, place, weight, goalId, note, steps: all.length ? all : undefined }
    if (task) updateTask(task.id, input, applySeries)
    else addTask(input, repeat)
    onClose()
  }

  return (
    <>
      <Modal
        title={task ? 'ToDoを編集' : 'ToDoを追加'}
        onClose={onClose}
        footer={
          <>
            {task && (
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
        <Field label="タスク名">
          <input className="input" value={title} autoFocus={!task} onChange={(e) => setTitle(e.target.value)} placeholder="例：論文を1ページ読む" onKeyDown={(e) => e.key === 'Enter' && save()} />
        </Field>
        <div className="cols">
          <Field label="日付（必須）">
            <input className="input" type="date" required value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </Field>
          <Field label="ゴール">
            <select className="select" value={goalId ?? ''} onChange={(e) => setGoalId(e.target.value || null)}>
              <option value="">なし</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="重さ">
            <Seg value={weight} onChange={setWeight} options={[{ value: 'light', label: '軽い' }, { value: 'heavy', label: '重い' }]} />
          </Field>
        </div>
        <Field label="場所（「どこでも」なら、どの場所でもおすすめに出ます）">
          <PlaceChoices value={place} onChange={setPlace} />
        </Field>
        <Field label="種類">
          <CategorySelect value={categoryId} onChange={setCategoryId} />
        </Field>
        {!task && (
          <Field label="繰り返し">
            <RepeatEditor value={repeat} onChange={setRepeat} baseWeekday={fromKey(date).getDay()} />
          </Field>
        )}
        {series && (
          <div className="field">
            <label>繰り返し：{describeRule(series.rule)}</label>
            <label className="row small" style={{ color: 'var(--text)' }}>
              <input type="checkbox" checked={applySeries} onChange={(e) => setApplySeries(e.target.checked)} />
              この変更を、これから先の繰り返しにも反映する
            </label>
          </div>
        )}
        {showSteps ? (
          <div className="field">
            <label>手順（小さく分けると始めやすい・{steps.length}/{MAX_STEPS}）</label>
            <div className="step-edit">
              {steps.map((st, i) => (
                <div key={st.id} className="row" style={{ gap: 4 }}>
                  <span className="small faint" style={{ width: 16, textAlign: 'right' }}>
                    {i + 1}
                  </span>
                  <input className="input" value={st.text} onChange={(e) => setSteps(steps.map((x) => (x.id === st.id ? { ...x, text: e.target.value } : x)))} />
                  <button className="btn icon ghost" onClick={() => setSteps(steps.filter((x) => x.id !== st.id))} aria-label="この手順を消す">
                    <Icon name="close" size={15} />
                  </button>
                </div>
              ))}
              {steps.length < MAX_STEPS && (
                <div className="row" style={{ gap: 4 }}>
                  <span style={{ width: 16 }} />
                  <input
                    className="input"
                    value={stepText}
                    onChange={(e) => setStepText(e.target.value)}
                    placeholder={steps.length === 0 ? '例：最初の5分でできること' : '次の手順'}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addStep()
                      }
                    }}
                  />
                  <button className="btn small" disabled={!stepText.trim()} onClick={addStep}>
                    追加
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <button className="btn small ghost" style={{ marginBottom: 8 }} onClick={() => setShowSteps(true)}>
            <Icon name="plus" size={14} />
            手順に分ける（なくてもOK）
          </button>
        )}
        <Field label="メモ">
          <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
        </Field>
      </Modal>
      {confirm && task && (
        <Confirm
          message={task.seriesId ? 'このタスクを削除しますか？繰り返しごと止めることもできます。' : `「${task.title}」を削除しますか？`}
          okLabel={task.seriesId ? 'この日だけ削除' : '削除する'}
          onCancel={() => setConfirm(false)}
          onOk={() => {
            deleteTask(task.id, 'one')
            onClose()
          }}
          extra={
            task.seriesId ? (
              <button
                className="btn danger"
                onClick={() => {
                  deleteTask(task.id, 'series')
                  onClose()
                }}
              >
                今後の繰り返しも削除
              </button>
            ) : undefined
          }
        />
      )}
    </>
  )
}
