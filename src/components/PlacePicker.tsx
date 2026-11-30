// 場所を選ぶボタン
// ・ボタンの大きさは今までと同じ。場所が増えても小さくしない
// ・「今日」の画面：並んでいる順に3つまで出して、4つ目からは「ほか ▾」にまとめる（押すと大きなボタンの画面が開く）
// ・ToDo の編集：全部を同じ大きさのボタンで並べる（入りきらなければ折り返す）
import { useState } from 'react'
import { useStore } from '../store/store'
import { Icon } from './Icon'
import { Modal } from './ui'
import { ANY_PLACE } from '../types'

/** 「今日」の画面で、今いる場所を選ぶ */
export function PlacePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const places = useStore((s) => s.places)
  const [more, setMore] = useState(false)
  const shown = places.length <= 3 ? places : places.slice(0, 2)
  const rest = places.length <= 3 ? [] : places.slice(2)
  const restOn = rest.find((p) => p.id === value)
  return (
    <>
      <div className="seg" role="radiogroup" aria-label="いる場所">
        {shown.map((p) => (
          <button key={p.id} className={p.id === value ? 'on' : ''} onClick={() => onChange(p.id)} role="radio" aria-checked={p.id === value}>
            <Icon name={p.icon} size={15} />
            {p.name}
          </button>
        ))}
        {rest.length > 0 && (
          <button className={restOn ? 'on' : ''} onClick={() => setMore(true)} aria-haspopup="dialog">
            {restOn ? (
              <>
                <Icon name={restOn.icon} size={15} />
                {restOn.name}
              </>
            ) : (
              'ほか'
            )}
            <Icon name="down" size={12} />
          </button>
        )}
      </div>
      {more && (
        <Modal title="いる場所" onClose={() => setMore(false)}>
          <div className="place-sheet">
            {places.map((p) => (
              <button
                key={p.id}
                className={`btn ${p.id === value ? 'primary' : ''}`}
                onClick={() => {
                  onChange(p.id)
                  setMore(false)
                }}
              >
                <Icon name={p.icon} size={18} />
                {p.name}
                {p.outside && <span className="small" style={{ opacity: 0.75 }}>XP ×1.5</span>}
              </button>
            ))}
          </div>
          <div className="small faint" style={{ marginTop: 8 }}>
            場所は「設定 → 場所」で追加・並べかえできます。並んでいる順に、上の3つ（4つ以上あるときは2つ＋「ほか」）が「今日」の画面に出ます。
          </div>
        </Modal>
      )}
    </>
  )
}

/** ToDo の場所：どこでも ＋ すべての場所を、同じ大きさのボタンで並べる */
export function PlaceChoices({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const places = useStore((s) => s.places)
  const all = [{ id: ANY_PLACE, name: 'どこでも', icon: 'pin' }, ...places]
  return (
    <div className="seg wrap" role="radiogroup" aria-label="場所">
      {all.map((p) => (
        <button key={p.id} className={p.id === value ? 'on' : ''} onClick={() => onChange(p.id)} role="radio" aria-checked={p.id === value}>
          <Icon name={p.icon} size={14} />
          {p.name}
        </button>
      ))}
    </div>
  )
}
