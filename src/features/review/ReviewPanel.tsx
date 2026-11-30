// 振り返り：週ごとのまとめと、草のヒートマップ
import { useMemo, useState } from 'react'
import type { EnergyLevel } from '../../types'
import { useStore } from '../../store/store'
import { EnergyIcon, Icon } from '../../components/Icon'
import { categoryColor } from '../../components/ui'
import { addDays, formatMD, fromKey, isoToKey, rangeKeys, startOfWeek, todayKey, WEEKDAYS } from '../../lib/date'
import { fireDiary } from '../../lib/diary'
import { summaryYear } from '../../lib/yearSummary'
import { isOutside, outsideLabel } from '../../lib/places'

export function ReviewPanel({ onYearSummary }: { onYearSummary: (year: string) => void }) {
  const d = useStore((s) => s)
  const year = summaryYear()
  const [offset, setOffset] = useState(0)
  const ws = addDays(startOfWeek(todayKey()), offset * 7)
  const we = addDays(ws, 6)
  const days = rangeKeys(ws, we)

  const stats = useMemo(() => {
    const inWeek = (k: string) => k >= ws && k <= we
    const pomos = d.pomodoros.filter((p) => inWeek(isoToKey(p.end)))
    const byCat = new Map<string | null, number>()
    pomos.forEach((p) => byCat.set(p.categoryId, (byCat.get(p.categoryId) ?? 0) + p.minutes))
    const minutes = pomos.reduce((s, p) => s + p.minutes, 0)
    const interrupts = pomos.reduce((s, p) => s + p.interruptions, 0)
    const done = d.tasks.filter((t) => t.done && t.doneAt && inWeek(isoToKey(t.doneAt))).length
    const xp = d.xp.filter((e) => inWeek(e.date)).reduce((s, e) => s + e.amount, 0)
    const memos = d.memos.filter((m) => inWeek(m.date)).length
    const library = pomos.filter((p) => isOutside(d, p.place)).length
    return { pomos: pomos.length, minutes, byCat: [...byCat.entries()].sort((a, b) => b[1] - a[1]), interrupts, done, xp, memos, library }
  }, [d, ws, we])

  // ヒートマップ：過去20週間の、日ごとのXP
  const heat = useMemo(() => {
    const end = addDays(startOfWeek(todayKey()), 6)
    const start = addDays(end, -20 * 7 + 1)
    const map = new Map<string, number>()
    d.xp.forEach((e) => map.set(e.date, (map.get(e.date) ?? 0) + e.amount))
    return rangeKeys(start, end).map((k) => ({ k, v: map.get(k) ?? 0, future: k > todayKey() }))
  }, [d.xp])
  const maxCat = Math.max(1, ...stats.byCat.map((x) => x[1]))
  const diary = useMemo(() => fireDiary(d, ws), [d, ws])
  const hm = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}時間${m % 60 ? (m % 60) + '分' : ''}` : `${m}分`)

  return (
    <div className="panel">
      <div className="panel-head">
        <button className="btn icon ghost" onClick={() => setOffset(offset - 1)} aria-label="前の週">
          <Icon name="left" />
        </button>
        <h2>
          {formatMD(ws)} 〜 {formatMD(we)}
        </h2>
        <button className="btn icon ghost" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} aria-label="次の週">
          <Icon name="right" />
        </button>
        <div className="grow" />
        {year && (
          <button className="btn small" style={{ borderColor: 'var(--lantern)', color: 'var(--lantern)' }} onClick={() => onYearSummary(year)}>
            <Icon name="star" size={14} />
            {year}年のまとめ
          </button>
        )}
        {offset !== 0 && (
          <button className="btn small" onClick={() => setOffset(0)}>
            今週
          </button>
        )}
      </div>
      <div className="panel-body">
        <div className="letter">
          <div className="small" style={{ color: 'var(--lantern)', marginBottom: 4 }}>
            {diary.title}
          </div>
          {diary.body.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        <div className="cols" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {[
            ['ポモドーロ', `${stats.pomos}回`],
            ['作業時間', hm(stats.minutes)],
            ['達成ToDo', `${stats.done}個`],
            ['XP', `${stats.xp}`],
          ].map(([l, v]) => (
            <div key={l} className="item stat">
              <span className="muted">{l}</span>
              <span>{v}</span>
            </div>
          ))}
        </div>
        <div className="small muted" style={{ marginTop: 6 }}>
          {outsideLabel(d)} {stats.library}回 ・ メモ {stats.memos}つ ・ 作業中にアプリを離れた回数 {stats.interrupts}回
        </div>

        <div className="section-title">元気度</div>
        <div className="row" style={{ gap: 4 }}>
          {days.map((k) => (
            <div key={k} className="center" style={{ flex: 1 }}>
              <div className="small faint">{WEEKDAYS[fromKey(k).getDay()]}</div>
              <div style={{ height: 24, display: 'grid', placeItems: 'center' }}>{d.energy[k] ? <EnergyIcon level={d.energy[k] as EnergyLevel} size={20} /> : <span className="faint">・</span>}</div>
            </div>
          ))}
        </div>

        <div className="section-title">種類ごとの作業時間</div>
        {stats.byCat.length === 0 && <div className="small faint">この週はまだポモドーロがありません</div>}
        {stats.byCat.map(([cid, m]) => {
          const c = d.categories.find((x) => x.id === cid)
          return (
            <div key={String(cid)} className="row small" style={{ marginBottom: 5 }}>
              <span style={{ width: 70, flex: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c?.name ?? '種類なし'}</span>
              <div style={{ flex: 1, height: 8, background: 'rgba(236,230,218,0.06)', borderRadius: 4 }}>
                <div style={{ width: `${(m / maxCat) * 100}%`, height: '100%', borderRadius: 4, background: categoryColor(d.categories, cid) }} />
              </div>
              <span style={{ width: 76, textAlign: 'right' }}>{hm(m)}</span>
            </div>
          )
        })}

        <div className="section-title">草（過去20週間）</div>
        <div className="heat">
          {heat.map(({ k, v, future }) => {
            const lv = v === 0 ? 0 : v < 20 ? 1 : v < 45 ? 2 : v < 80 ? 3 : 4
            const colors = ['', 'rgba(232,149,90,0.25)', 'rgba(232,149,90,0.45)', 'rgba(232,149,90,0.7)', 'rgba(240,184,96,0.95)']
            return <div key={k} title={`${k}: ${v} XP`} style={{ background: future ? 'transparent' : lv ? colors[lv] : undefined }} />
          })}
        </div>
      </div>
    </div>
  )
}
