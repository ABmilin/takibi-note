// よく使う画面の部品
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import { CategoryManager } from './CategoryManager'
import { useStore } from '../store/store'
import { setUi } from '../store/actions'
import type { ID } from '../types'

export function Modal({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  // 画面のいちばん上（body）に出す。スクロールする枠の中で開いても、iPhone で見切れないように
  return createPortal(
    <div className="overlay" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-label={title}>
        <div className="panel-head">
          <h2>{title}</h2>
          <div className="grow" />
          <button className="btn icon ghost" onClick={onClose} aria-label="閉じる">
            <Icon name="close" />
          </button>
        </div>
        <div className="panel-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Confirm({
  message,
  okLabel = '削除する',
  onOk,
  onCancel,
  extra,
}: {
  message: string
  okLabel?: string
  onOk: () => void
  onCancel: () => void
  extra?: ReactNode
}) {
  return (
    <Modal
      title="確認"
      onClose={onCancel}
      footer={
        <>
          <button className="btn ghost" onClick={onCancel}>
            やめる
          </button>
          {extra}
          <button className="btn danger" onClick={onOk}>
            {okLabel}
          </button>
        </>
      }
    >
      <p style={{ margin: '4px 0 8px' }}>{message}</p>
    </Modal>
  )
}

export function Seg<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="seg" role="radiogroup">
      {options.map((o) => (
        <button key={String(o.value)} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)} role="radio" aria-checked={o.value === value}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function CategorySelect({ value, onChange }: { value: ID | null; onChange: (v: ID | null) => void }) {
  const cats = useStore((s) => s.categories)
  const [manage, setManage] = useState(false)
  return (
    <div className="row wrap" style={{ gap: 5 }}>
      <button className={`chip`} style={{ border: value === null ? '1px solid var(--text-sub)' : '1px solid transparent' }} onClick={() => onChange(null)}>
        種類なし
      </button>
      {cats.map((c) => (
        <button
          key={c.id}
          className="chip"
          style={{ border: value === c.id ? `1px solid ${c.color}` : '1px solid transparent', color: value === c.id ? 'var(--text)' : undefined }}
          onClick={() => onChange(c.id)}
        >
          <span className="dot" style={{ background: c.color }} />
          {c.name}
        </button>
      ))}
      <button className="chip" style={{ border: '1px dashed var(--line-strong)' }} onClick={() => setManage(true)}>
        <Icon name="edit" size={11} />
        種類を編集
      </button>
      {manage && <CategoryManager onClose={() => setManage(false)} />}
    </div>
  )
}

export function useCategory(id: ID | null) {
  return useStore((s) => s.categories.find((c) => c.id === id) ?? null)
}

export function CategoryChip({ id }: { id: ID | null }) {
  const c = useCategory(id)
  if (!c) return null
  return (
    <span className="chip">
      <span className="dot" style={{ background: c.color }} />
      {c.name}
    </span>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  )
}

/** 1秒ごと（など）に再描画するための時刻 */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(id)
  }, [ms])
  return now
}

export const categoryColor = (cats: { id: ID; color: string }[], id: ID | null) => cats.find((c) => c.id === id)?.color ?? '#8b8a99'

/** パネルを広げる・戻すボタン（各画面の右上） */
export function ExpandButton() {
  const expanded = useStore((s) => s.ui.expanded)
  return (
    <button className="btn icon ghost" onClick={() => setUi({ expanded: !expanded })} aria-label={expanded ? 'もとの大きさに戻す' : '大きく表示'} title={expanded ? 'もとの大きさに戻す' : '大きく表示'}>
      <Icon name={expanded ? 'shrink' : 'expand'} size={18} />
    </button>
  )
}
