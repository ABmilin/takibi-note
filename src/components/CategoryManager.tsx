// 種類（色・名前）の管理：追加・編集・削除
// 設定画面と、ToDo・予定・メモの入力画面の両方から開ける
import { useState } from 'react'
import type { Category } from '../types'
import { useStore } from '../store/store'
import { Confirm, Field, Modal } from './ui'
import { Icon } from './Icon'
import { addCategory, deleteCategory, updateCategory } from '../store/actions'
import { PALETTE } from '../config/defaults'

export function CategoryManager({ onClose }: { onClose: () => void }) {
  const cats = useStore((s) => s.categories)
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  return (
    <>
      <Modal
        title="種類の編集"
        onClose={onClose}
        footer={
          <button className="btn primary" onClick={onClose}>
            閉じる
          </button>
        }
      >
        <p className="small muted" style={{ marginTop: 0 }}>
          種類はToDo・予定・メモ・ゴールで共通です。予定のバーや、一覧の左の線の色になります。
        </p>
        <div className="list">
          {cats.map((c) => (
            <div key={c.id} className="item" style={{ borderLeftColor: c.color }} onClick={() => setEditing(c)}>
              <span className="dot" style={{ background: c.color, width: 14, height: 14 }} />
              <span className="title">{c.name}</span>
              <Icon name="edit" size={16} />
            </div>
          ))}
        </div>
        <button className="btn small" style={{ marginTop: 8 }} onClick={() => setEditing('new')}>
          <Icon name="plus" size={14} />
          種類を追加
        </button>
      </Modal>
      {editing && <CategoryForm cat={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

export function CategoryForm({ cat, onClose }: { cat?: Category; onClose: () => void }) {
  const [name, setName] = useState(cat?.name ?? '')
  const [color, setColor] = useState(cat?.color ?? PALETTE[0])
  const [confirm, setConfirm] = useState(false)
  const save = () => {
    if (!name.trim()) return
    if (cat) updateCategory(cat.id, { name: name.trim(), color })
    else addCategory(name.trim(), color)
    onClose()
  }
  return (
    <>
      <Modal
        title={cat ? '種類を編集' : '種類を追加'}
        onClose={onClose}
        footer={
          <>
            {cat && (
              <button className="btn danger" onClick={() => setConfirm(true)}>
                削除
              </button>
            )}
            <div className="grow" />
            <button className="btn ghost" onClick={onClose}>
              やめる
            </button>
            <button className="btn primary" disabled={!name.trim()} onClick={save}>
              保存
            </button>
          </>
        }
      >
        <Field label="名前">
          <input className="input" autoFocus={!cat} value={name} onChange={(e) => setName(e.target.value)} placeholder="例：読書、運動、趣味" />
        </Field>
        <Field label="色">
          <div className="row wrap" style={{ gap: 8 }}>
            {PALETTE.map((p) => (
              <button
                key={p}
                aria-label={p}
                onClick={() => setColor(p)}
                style={{ width: 30, height: 30, borderRadius: '50%', background: p, border: color === p ? '2px solid var(--text)' : '2px solid transparent', padding: 0 }}
              />
            ))}
          </div>
        </Field>
        <div className="row small muted">
          見え方：
          <span className="cal-bar" style={{ position: 'static', background: color, width: 160 }}>
            {name || '名前'}
          </span>
        </div>
      </Modal>
      {confirm && cat && (
        <Confirm
          message={`種類「${cat.name}」を削除しますか？この種類がついていたものは「種類なし」になります。`}
          onCancel={() => setConfirm(false)}
          onOk={() => {
            deleteCategory(cat.id)
            onClose()
          }}
        />
      )}
    </>
  )
}
