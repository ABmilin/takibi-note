// 繰り返しの設定（なし／毎日／毎週○曜日／毎月）
import type { RepeatRule } from '../types'
import { WEEKDAYS } from '../lib/date'
import { Seg } from './ui'

export function RepeatEditor({ value, onChange, baseWeekday }: { value: RepeatRule | undefined; onChange: (r: RepeatRule | undefined) => void; baseWeekday: number }) {
  const freq = value?.freq ?? 'none'
  return (
    <div>
      <Seg
        value={freq}
        options={[
          { value: 'none', label: 'なし' },
          { value: 'daily', label: '毎日' },
          { value: 'weekly', label: '毎週' },
          { value: 'monthly', label: '毎月' },
        ]}
        onChange={(f) => {
          if (f === 'none') onChange(undefined)
          else onChange({ freq: f, weekdays: f === 'weekly' ? [baseWeekday] : undefined, until: value?.until })
        }}
      />
      {value?.freq === 'weekly' && (
        <div className="row wrap" style={{ marginTop: 6, gap: 4 }}>
          {WEEKDAYS.map((w, i) => {
            const on = value.weekdays?.includes(i)
            return (
              <button
                key={w}
                className="btn small"
                style={on ? { background: 'var(--ember-soft)', borderColor: 'var(--ember)' } : undefined}
                onClick={() => {
                  const set = new Set(value.weekdays ?? [])
                  if (on) set.delete(i)
                  else set.add(i)
                  onChange({ ...value, weekdays: [...set].sort() })
                }}
              >
                {w}
              </button>
            )
          })}
        </div>
      )}
      {value && (
        <div className="row" style={{ marginTop: 6 }}>
          <span className="small muted">いつまで</span>
          <input className="input" type="date" style={{ maxWidth: 170 }} value={value.until ?? ''} onChange={(e) => onChange({ ...value, until: e.target.value || undefined })} />
          <span className="small faint">空欄ならずっと</span>
        </div>
      )}
    </div>
  )
}
