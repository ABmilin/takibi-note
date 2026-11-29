// 寝る前に読むリスト（見直したいスライドや資料をためておく）
import { useState } from 'react'
import type { ReadingItem } from '../../types'
import { useStore } from '../../store/store'
import { Confirm, Field, Modal } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { addReading, deleteReading, updateReading } from '../../store/actions'

export function ReadingList({ compact }: { compact?: boolean }) {
  const items = useStore((s) => s.reading)
  const [editing, setEditing] = useState<ReadingItem | 'new' | null>(null)
  const [showDone, setShowDone] = useState(false)
  const list = items.filter((r) => showDone || !r.done)
  return (
    <div>
      <div className="row" style={{ marginBottom: 8 }}>
        <label className="small muted row" style={{ gap: 4 }}>
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />
          読んだものも表示
        </label>
        <div className="grow" />
        <button className="btn small" onClick={() => setEditing('new')}>
          <Icon name="plus" size={14} />
          追加
        </button>
      </div>
      <div className="list">
        {list.map((r) => (
          <div key={r.id} className={`item ${r.done ? 'done' : ''}`} style={{ borderLeftColor: 'var(--moon)' }}>
            <button className={`check ${r.done ? 'on' : ''}`} onClick={() => updateReading(r.id, { done: !r.done })} aria-label="読んだ">
              {r.done && <Icon name="check" size={15} stroke={2.4} />}
            </button>
            <div style={{ flex: 1, minWidth: 0 }} onClick={() => setEditing(r)}>
              <div className="title">{r.title}</div>
              {!compact && r.note && <div className="small faint" style={{ whiteSpace: 'pre-wrap' }}>{r.note}</div>}
            </div>
          </div>
        ))}
        {list.length === 0 && <div className="empty">寝る前に読みたい本や資料を入れておこう</div>}
      </div>
      {editing && <ReadingForm item={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

export function ReadingForm({ item, onClose }: { item?: ReadingItem; onClose: () => void }) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [note, setNote] = useState(item?.note ?? '')
  const [confirm, setConfirm] = useState(false)
  const save = () => {
    if (!title.trim()) return
    if (item) updateReading(item.id, { title: title.trim(), note })
    else addReading(title.trim(), note)
    onClose()
  }
  return (
    <>
      <Modal
        title={item ? '編集' : '寝る前に読むものを追加'}
        onClose={onClose}
        footer={
          <>
            {item && (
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
        <Field label="タイトル">
          <input className="input" autoFocus={!item} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例：読みかけの小説、論文の3章" />
        </Field>
        <Field label="メモ（どこを見るか、など）">
          <textarea className="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </Modal>
      {confirm && item && (
        <Confirm
          message={`「${item.title}」を削除しますか？`}
          onCancel={() => setConfirm(false)}
          onOk={() => {
            deleteReading(item.id)
            onClose()
          }}
        />
      )}
    </>
  )
}
