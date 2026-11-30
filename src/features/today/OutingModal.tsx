// 出かけるまでのステップ：いきなり「図書館に行く」ではなく、小さく分けて1つずつ進める
import { getState } from '../../store/store'
import { placeName } from '../../lib/places'
import { useState } from 'react'
import { useStore } from '../../store/store'
import { Modal } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { completeOuting, setOutingSteps } from '../../store/actions'
import { newId } from '../../lib/date'
import { emit } from '../../lib/bus'

export function OutingModal({ onClose }: { onClose: () => void }) {
  const steps = useStore((s) => s.outingSteps)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [edit, setEdit] = useState(false)
  const [draft, setDraft] = useState(steps)
  const all = steps.length > 0 && steps.every((s) => checked.has(s.id))

  if (edit)
    return (
      <Modal
        title="ステップを編集"
        onClose={() => setEdit(false)}
        footer={
          <>
            <button className="btn ghost" onClick={() => setEdit(false)}>
              やめる
            </button>
            <button
              className="btn primary"
              onClick={() => {
                setOutingSteps(draft.filter((s) => s.text.trim()))
                setEdit(false)
              }}
            >
              保存
            </button>
          </>
        }
      >
        <div className="list">
          {draft.map((s, i) => (
            <div key={s.id} className="row">
              <input className="input grow" value={s.text} onChange={(e) => setDraft(draft.map((x) => (x.id === s.id ? { ...x, text: e.target.value } : x)))} />
              <button className="btn icon small" disabled={i === 0} onClick={() => { const n = [...draft]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setDraft(n) }} aria-label="上へ">↑</button>
              <button className="btn icon small danger" onClick={() => setDraft(draft.filter((x) => x.id !== s.id))} aria-label="削除">
                <Icon name="trash" size={15} />
              </button>
            </div>
          ))}
          <button className="btn small" onClick={() => setDraft([...draft, { id: newId(), text: '' }])}>
            <Icon name="plus" size={14} />
            ステップを追加
          </button>
        </div>
      </Modal>
    )

  return (
    <Modal
      title="出かけるまでのステップ"
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={() => { setDraft(steps); setEdit(true) }}>
            編集
          </button>
          <div className="grow" />
          <button className="btn ghost" onClick={onClose}>
            閉じる
          </button>
          <button
            className="btn primary"
            disabled={!all}
            onClick={() => {
              completeOuting()
              const s = getState()
              emit({ type: 'toast', text: `いってらっしゃい。場所を「${placeName(s, s.ui.place)}」にしておいたよ` })
              onClose()
            }}
          >
            出発する
          </button>
        </>
      }
    >
      <p className="small muted" style={{ marginTop: 0 }}>
        途中でやめても大丈夫。1つ進めたらそれで十分。
      </p>
      <div className="list">
        {steps.map((s) => {
          const on = checked.has(s.id)
          return (
            <div key={s.id} className={`item ${on ? 'done' : ''}`} style={{ borderLeftColor: on ? 'var(--ember)' : 'var(--line-strong)' }} onClick={() => {
              const n = new Set(checked)
              if (on) n.delete(s.id)
              else n.add(s.id)
              setChecked(n)
            }}>
              <span className={`check ${on ? 'on' : ''}`}>{on && <Icon name="check" size={15} stroke={2.4} />}</span>
              <span className="title">{s.text}</span>
            </div>
          )
        })}
      </div>
    </Modal>
  )
}
