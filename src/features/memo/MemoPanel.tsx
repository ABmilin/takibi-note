// メモの一覧と「寝る前に読むリスト」
import { useMemo, useState } from 'react'
import type { Memo } from '../../types'
import { useStore } from '../../store/store'
import { Seg, categoryColor } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { MemoForm } from './MemoForm'
import { ReadingList } from './ReadingList'
import { formatMD } from '../../lib/date'

export function MemoPanel() {
  const memos = useStore((s) => s.memos)
  const cats = useStore((s) => s.categories)
  const [tab, setTab] = useState<'memo' | 'reading'>('memo')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Memo | 'new' | null>(null)

  const list = useMemo(() => {
    const k = q.trim().toLowerCase()
    return [...memos].filter((m) => !k || m.text.toLowerCase().includes(k)).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  }, [memos, q])

  return (
    <div className="panel">
      <div className="panel-head">
        <Seg value={tab} onChange={setTab} options={[{ value: 'memo', label: 'メモ' }, { value: 'reading', label: '寝る前に読む' }]} />
        <div className="grow" />
        {tab === 'memo' && (
          <button className="btn primary small" onClick={() => setEditing('new')}>
            <Icon name="plus" size={16} />
            書く
          </button>
        )}
      </div>
      {tab === 'memo' ? (
        <>
          <div style={{ padding: '0 12px 6px' }}>
            <input className="input" placeholder="メモをさがす" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="panel-body">
            <div className="list">
              {list.map((m) => (
                <div key={m.id} className="item" style={{ borderLeftColor: categoryColor(cats, m.categoryId), alignItems: 'flex-start' }} onClick={() => setEditing(m)}>
                  <div className="small muted" style={{ width: 64, flex: 'none' }}>
                    {formatMD(m.date)}
                  </div>
                  <div style={{ flex: 1, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.text}</div>
                </div>
              ))}
              {list.length === 0 && <div className="empty">{q ? '見つかりませんでした' : '今日やったことを1行書いてみよう'}</div>}
            </div>
          </div>
        </>
      ) : (
        <div className="panel-body">
          <ReadingList />
        </div>
      )}
      {editing && <MemoForm memo={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
