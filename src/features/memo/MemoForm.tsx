// メモの追加・編集（「今日やったこと」もここに書く）
import { useState } from 'react'
import type { DateKey, ID, Memo } from '../../types'
import { CategorySelect, Confirm, Field, Modal } from '../../components/ui'
import { addMemo, deleteMemo, updateMemo } from '../../store/actions'
import { todayKey } from '../../lib/date'

export function MemoForm({ memo, defaultDate, placeholder, onClose }: { memo?: Memo; defaultDate?: DateKey; placeholder?: string; onClose: () => void }) {
  const [text, setText] = useState(memo?.text ?? '')
  const [date, setDate] = useState<DateKey>(memo?.date ?? defaultDate ?? todayKey())
  const [categoryId, setCategoryId] = useState<ID | null>(memo?.categoryId ?? null)
  const [confirm, setConfirm] = useState(false)
  const valid = text.trim().length > 0 && !!date
  const save = () => {
    if (!valid) return
    if (memo) updateMemo(memo.id, { text: text.trim(), date, categoryId })
    else addMemo(date, text.trim(), categoryId)
    onClose()
  }
  return (
    <>
      <Modal
        title={memo ? 'メモを編集' : 'メモを書く'}
        onClose={onClose}
        footer={
          <>
            {memo && (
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
        <Field label="日付">
          <input className="input" type="date" style={{ maxWidth: 190 }} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </Field>
        <Field label="内容">
          <textarea className="textarea" rows={4} autoFocus={!memo} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder ?? '今日やったこと、思ったこと'} />
        </Field>
        <Field label="種類">
          <CategorySelect value={categoryId} onChange={setCategoryId} />
        </Field>
      </Modal>
      {confirm && memo && (
        <Confirm
          message="このメモを削除しますか？"
          onCancel={() => setConfirm(false)}
          onOk={() => {
            deleteMemo(memo.id)
            onClose()
          }}
        />
      )}
    </>
  )
}
