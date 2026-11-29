// 流れ星にお願いごと
import { useState } from 'react'
import { Modal } from '../../components/ui'
import { addWish } from '../../store/actions'
import { emit } from '../../lib/bus'

export function WishDialog({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const save = () => {
    if (!text.trim()) return
    addWish(text.trim())
    emit({ type: 'toast', text: 'お願いごとを星にあずけたよ' })
    onClose()
  }
  return (
    <Modal
      title="流れ星にお願いごと"
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            やめる
          </button>
          <button className="btn primary" disabled={!text.trim()} onClick={save}>
            お願いする
          </button>
        </>
      }
    >
      <p className="small muted" style={{ marginTop: 0 }}>
        流れ星が消えないうちに。書いたお願いごとは「キャンプ」の図鑑であとから見返せます。
      </p>
      <input className="input" autoFocus maxLength={80} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} placeholder="例：今週中に3章を書き終えられますように" />
    </Modal>
  )
}
