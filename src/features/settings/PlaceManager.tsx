// 設定 → 場所：追加・名前の変更・アイコン・外の場所（XP 1.5倍）・並べかえ・削除
// 家と図書館は消せない（今までの記録がこの2つを使っているため）。名前とアイコンは変えられる。
import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Confirm, Modal } from '../../components/ui'
import { useStore } from '../../store/store'
import { addPlace, deletePlace, movePlace, updatePlace } from '../../store/actions'
import { MAX_PLACES, PLACE_ICONS } from '../../lib/places'
import type { PlaceDef } from '../../types'

function IconChoices({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="icon-choices" role="radiogroup" aria-label="アイコン">
      {PLACE_ICONS.map((k) => (
        <button key={k} className={k === value ? 'on' : ''} onClick={() => onChange(k)} role="radio" aria-checked={k === value} aria-label={k}>
          <Icon name={k} size={18} />
        </button>
      ))}
    </div>
  )
}

function PlaceForm({ place, onClose }: { place?: PlaceDef; onClose: () => void }) {
  const [name, setName] = useState(place?.name ?? '')
  const [icon, setIcon] = useState(place?.icon ?? 'pin')
  const [outside, setOutside] = useState(place?.outside ?? true)
  const ok = name.trim().length > 0
  const save = () => {
    if (!ok) return
    if (place) updatePlace(place.id, { name: name.trim(), icon, outside })
    else addPlace(name.trim(), icon, outside)
    onClose()
  }
  return (
    <Modal
      title={place ? '場所を編集' : '場所を追加'}
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            やめる
          </button>
          <button className="btn primary" disabled={!ok} onClick={save}>
            保存
          </button>
        </>
      }
    >
      <div className="field">
        <label>名前</label>
        <input className="input" maxLength={10} autoFocus={!place} value={name} onChange={(e) => setName(e.target.value)} placeholder="例：カフェ、研究室、実家" onKeyDown={(e) => e.key === 'Enter' && save()} />
      </div>
      <div className="field">
        <label>アイコン</label>
        <IconChoices value={icon} onChange={setIcon} />
      </div>
      <label className="row small" style={{ marginTop: 4 }}>
        <input type="checkbox" checked={outside} onChange={(e) => setOutside(e.target.checked)} />
        外の場所（ここでのポモドーロとタスクの XP が 1.5倍）
      </label>
    </Modal>
  )
}

export function PlaceManager() {
  const places = useStore((s) => s.places)
  const tasks = useStore((s) => s.tasks)
  const [edit, setEdit] = useState<PlaceDef | 'new' | null>(null)
  const [del, setDel] = useState<PlaceDef | null>(null)
  return (
    <>
      <div className="list">
        {places.map((p, i) => {
          const fixed = p.id === 'home' || p.id === 'library'
          return (
            <div key={p.id} className="item" style={{ borderLeftColor: p.outside ? 'var(--ember)' : 'var(--moon)' }}>
              <Icon name={p.icon} size={18} />
              <span className="title">
                {p.name}
                {p.outside && <span className="chip" style={{ marginLeft: 6 }}>外 ・ XP ×1.5</span>}
              </span>
              <button className="btn icon ghost" disabled={i === 0} onClick={() => movePlace(p.id, -1)} aria-label="上へ">
                <Icon name="up" size={16} />
              </button>
              <button className="btn icon ghost" disabled={i === places.length - 1} onClick={() => movePlace(p.id, 1)} aria-label="下へ">
                <Icon name="down" size={16} />
              </button>
              <button className="btn icon ghost" onClick={() => setEdit(p)} aria-label="編集">
                <Icon name="edit" size={16} />
              </button>
              <button className="btn icon ghost" disabled={fixed} onClick={() => setDel(p)} aria-label={fixed ? 'この場所は消せません' : '削除'}>
                <Icon name="trash" size={16} />
              </button>
            </div>
          )
        })}
      </div>
      <div className="row wrap" style={{ marginTop: 6 }}>
        <button className="btn small" disabled={places.length >= MAX_PLACES} onClick={() => setEdit('new')}>
          <Icon name="plus" size={14} />
          場所を追加（{places.length}/{MAX_PLACES}）
        </button>
      </div>
      <div className="small faint" style={{ marginTop: 4 }}>
        「今日」の画面には、上から3つまで（4つ以上あるときは2つと「ほか」）がそのままの大きさで出ます。家と図書館は消せません（名前とアイコンは変えられます）。
      </div>
      {edit && <PlaceForm place={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {del && (
        <Confirm
          message={`「${del.name}」を消しますか？この場所のToDo（${tasks.filter((t) => t.place === del.id).length}件）は「どこでも」になります。これまでのポモドーロの記録は残ります。`}
          onCancel={() => setDel(null)}
          onOk={() => {
            deletePlace(del.id)
            setDel(null)
          }}
        />
      )}
    </>
  )
}
