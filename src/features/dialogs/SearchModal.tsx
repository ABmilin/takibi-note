// さがす：ToDo・予定・メモ・ゴール・寝る前リストを言葉でさがす
// 結果をタップすると、その中身（編集画面）が開く
import { useMemo, useState } from 'react'
import type { EventItem, Goal, Memo, ReadingItem, Task } from '../../types'
import { useStore } from '../../store/store'
import { Modal, categoryColor } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { formatMD, todayKey } from '../../lib/date'
import { TaskForm } from '../todo/TaskForm'
import { EventForm } from '../calendar/EventForm'
import { MemoForm } from '../memo/MemoForm'
import { GoalForm } from '../goal/GoalPanel'
import { ReadingForm } from '../memo/ReadingList'

type Kind = 'todo' | 'event' | 'memo' | 'goal' | 'reading'
const KINDS: { id: Kind; label: string; icon: string; hint: string }[] = [
  { id: 'todo', label: 'ToDo', icon: 'todo', hint: 'タスク名とメモ' },
  { id: 'event', label: '予定', icon: 'calendar', hint: 'タイトルとメモ' },
  { id: 'memo', label: 'メモ', icon: 'memo', hint: '書いた内容' },
  { id: 'goal', label: 'ゴール', icon: 'goal', hint: 'ゴール名とメモ' },
  { id: 'reading', label: '寝る前', icon: 'book', hint: '寝る前に読むリスト' },
]

type Hit =
  | { kind: 'todo'; date: string; text: string; color: string; done: boolean; item: Task }
  | { kind: 'event'; date: string; text: string; color: string; done: boolean; item: EventItem }
  | { kind: 'memo'; date: string; text: string; color: string; done: boolean; item: Memo }
  | { kind: 'goal'; date: string; text: string; color: string; done: boolean; item: Goal }
  | { kind: 'reading'; date: string; text: string; color: string; done: boolean; item: ReadingItem }

export function SearchModal({ onClose }: { onClose: () => void }) {
  const d = useStore((s) => s)
  const [q, setQ] = useState('')
  const [kinds, setKinds] = useState<Set<Kind>>(new Set(KINDS.map((k) => k.id)))
  const [open, setOpen] = useState<Hit | null>(null)
  const col = (id: string | null) => categoryColor(d.categories, id)

  const all: Hit[] = useMemo(
    () => [
      ...d.tasks.map((t) => ({ kind: 'todo' as const, date: t.date, text: t.title + (t.note ? ` ${t.note}` : ''), color: col(t.categoryId), done: t.done, item: t })),
      ...d.events.map((e) => ({ kind: 'event' as const, date: e.startDate, text: e.title + (e.note ? ` ${e.note}` : ''), color: col(e.categoryId), done: false, item: e })),
      ...d.memos.map((m) => ({ kind: 'memo' as const, date: m.date, text: m.text, color: col(m.categoryId), done: false, item: m })),
      ...d.goals.map((g) => ({ kind: 'goal' as const, date: g.deadline, text: g.title + (g.note ? ` ${g.note}` : ''), color: col(g.categoryId), done: !!g.achievedAt, item: g })),
      ...d.reading.map((r) => ({ kind: 'reading' as const, date: r.createdAt.slice(0, 10), text: r.title + (r.note ? ` ${r.note}` : ''), color: 'var(--moon)', done: r.done, item: r })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [d],
  )

  const results = useMemo(() => {
    const k = q.trim().toLowerCase()
    if (!k) return []
    return all
      .filter((h) => kinds.has(h.kind) && h.text.toLowerCase().includes(k))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 100)
  }, [all, q, kinds])

  // 何も入力していないとき：最近のメモと、これからの予定・ゴール
  const today = todayKey()
  const recent = useMemo(() => {
    const memos = all.filter((h) => h.kind === 'memo').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
    const upcoming = all
      .filter((h) => (h.kind === 'event' || h.kind === 'goal') && h.date >= today && !h.done)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 3)
    return { memos, upcoming }
  }, [all, today])

  const toggle = (k: Kind) => {
    const n = new Set(kinds)
    if (n.has(k) && n.size > 1) n.delete(k)
    else n.add(k)
    setKinds(n)
  }

  const row = (h: Hit, i: number) => {
    const kind = KINDS.find((k) => k.id === h.kind)!
    return (
      <div key={i} className={`item ${h.done ? 'done' : ''}`} style={{ borderLeftColor: h.color }} onClick={() => setOpen(h)}>
        <span className="chip">
          <Icon name={kind.icon} size={11} />
          {kind.label}
        </span>
        <span className="small muted" style={{ width: 72, flex: 'none' }}>
          {formatMD(h.date)}
        </span>
        <span className="title" style={{ whiteSpace: 'nowrap' }}>
          {h.kind === 'memo' ? h.text : h.item && 'title' in h.item ? h.item.title : h.text}
        </span>
        <Icon name="right" size={14} />
      </div>
    )
  }

  return (
    <>
      <Modal title="さがす" onClose={onClose}>
        <input className="input" autoFocus placeholder="ToDo・予定・メモ・ゴール・寝る前リストからさがす" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 8 }} />
        <div className="search-kinds">
          {KINDS.map((k) => (
            <button key={k.id} className="chip" style={{ padding: '3px 9px', border: kinds.has(k.id) ? '1px solid var(--ember)' : '1px solid transparent', color: kinds.has(k.id) ? 'var(--text)' : undefined }} onClick={() => toggle(k.id)} title={k.hint}>
              <Icon name={k.icon} size={12} />
              {k.label}
            </button>
          ))}
        </div>
        {q.trim() ? (
          <div className="list">
            {results.map(row)}
            {results.length === 0 && <div className="empty">「{q}」は見つかりませんでした。言葉を短くすると見つかりやすいよ。</div>}
          </div>
        ) : (
          <>
            <div className="small muted" style={{ marginBottom: 6 }}>
              言葉の一部でさがせます（例：「論文」「買い物」）。上のボタンで、さがす場所をしぼれます。結果をタップすると中身が開きます。
            </div>
            {recent.upcoming.length > 0 && (
              <>
                <div className="section-title">これからの予定・ゴール</div>
                <div className="list">{recent.upcoming.map(row)}</div>
              </>
            )}
            {recent.memos.length > 0 && (
              <>
                <div className="section-title">最近のメモ</div>
                <div className="list">{recent.memos.map(row)}</div>
              </>
            )}
          </>
        )}
      </Modal>
      {open?.kind === 'todo' && <TaskForm task={open.item} onClose={() => setOpen(null)} />}
      {open?.kind === 'event' && <EventForm event={open.item} onClose={() => setOpen(null)} />}
      {open?.kind === 'memo' && <MemoForm memo={open.item} onClose={() => setOpen(null)} />}
      {open?.kind === 'goal' && <GoalForm goal={open.item} onClose={() => setOpen(null)} />}
      {open?.kind === 'reading' && <ReadingForm item={open.item} onClose={() => setOpen(null)} />}
    </>
  )
}
