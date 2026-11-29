// 予定の追加・編集
import { useState } from 'react'
import type { DateKey, EventItem, ID, RepeatRule } from '../../types'
import { CategorySelect, Confirm, Field, Modal, Seg } from '../../components/ui'
import { RepeatEditor } from '../../components/RepeatEditor'
import { addEvent, deleteEvent, updateEvent } from '../../store/actions'
import { addDays, diffDays, fromKey, todayKey } from '../../lib/date'

export function EventForm({ event, occurrence, defaultDate, onClose }: { event?: EventItem; occurrence?: DateKey; defaultDate?: DateKey; onClose: () => void }) {
  const len = event ? diffDays(event.startDate, event.endDate) : 0
  const occStart = occurrence ?? event?.startDate
  const [title, setTitle] = useState(event?.title ?? '')
  const [startDate, setStartDate] = useState<DateKey>(occStart ?? defaultDate ?? todayKey())
  const [endDate, setEndDate] = useState<DateKey>(occStart ? addDays(occStart, len) : defaultDate ?? todayKey())
  const [allDay, setAllDay] = useState(event?.allDay ?? true)
  const [startTime, setStartTime] = useState(event?.startTime ?? '10:00')
  const [endTime, setEndTime] = useState(event?.endTime ?? '11:00')
  const [categoryId, setCategoryId] = useState<ID | null>(event?.categoryId ?? null)
  const [note, setNote] = useState(event?.note ?? '')
  const [repeat, setRepeat] = useState<RepeatRule | undefined>(event?.repeat)
  const [ask, setAsk] = useState<null | 'save' | 'delete'>(null)
  const recurring = !!event?.repeat

  const valid = title.trim().length > 0 && !!startDate && endDate >= startDate
  const input = () => ({
    title: title.trim(),
    startDate,
    endDate,
    allDay,
    startTime: allDay ? undefined : startTime,
    endTime: allDay ? undefined : endTime,
    categoryId,
    note,
    repeat,
  })

  const doSave = (scope: 'all' | 'one') => {
    if (!event) addEvent(input())
    else if (scope === 'all' && recurring) {
      // 繰り返し全体の変更：日付は「最初の回」を基準に、ずらした分だけ動かす
      const shift = diffDays(occStart!, startDate)
      const i = input()
      updateEvent(event.id, { ...i, startDate: addDays(event.startDate, shift), endDate: addDays(event.startDate, shift + diffDays(startDate, endDate)) }, 'all')
    } else updateEvent(event.id, input(), scope, occurrence)
    onClose()
  }

  return (
    <>
      <Modal
        title={event ? '予定を編集' : '予定を追加'}
        onClose={onClose}
        footer={
          <>
            {event && (
              <button className="btn danger" onClick={() => (recurring ? setAsk('delete') : setAsk('delete'))}>
                削除
              </button>
            )}
            <div className="grow" />
            <button className="btn ghost" onClick={onClose}>
              やめる
            </button>
            <button className="btn primary" disabled={!valid} onClick={() => (recurring ? setAsk('save') : doSave('all'))}>
              保存
            </button>
          </>
        }
      >
        <Field label="タイトル">
          <input className="input" value={title} autoFocus={!event} onChange={(e) => setTitle(e.target.value)} placeholder="例：打ち合わせ" />
        </Field>
        <div className="cols">
          <Field label="はじまり">
            <input
              className="input"
              type="date"
              value={startDate}
              onChange={(e) => {
                if (!e.target.value) return
                const d = diffDays(startDate, endDate)
                setStartDate(e.target.value)
                setEndDate(addDays(e.target.value, Math.max(0, d)))
              }}
            />
          </Field>
          <Field label="おわり">
            <input className="input" type="date" min={startDate} value={endDate} onChange={(e) => e.target.value && setEndDate(e.target.value)} />
          </Field>
        </div>
        <div className="field">
          <label>時間</label>
          <div className="row wrap">
            <Seg value={allDay ? 'all' : 'time'} onChange={(v) => setAllDay(v === 'all')} options={[{ value: 'all', label: '終日' }, { value: 'time', label: '時間を決める' }]} />
            {!allDay && (
              <>
                <input className="input" type="time" style={{ maxWidth: 120 }} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                <span className="muted">〜</span>
                <input className="input" type="time" style={{ maxWidth: 120 }} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </>
            )}
          </div>
        </div>
        <Field label="種類（バーの色になります）">
          <CategorySelect value={categoryId} onChange={setCategoryId} />
        </Field>
        <Field label="繰り返し">
          <RepeatEditor value={repeat} onChange={setRepeat} baseWeekday={fromKey(startDate).getDay()} />
        </Field>
        <Field label="メモ">
          <textarea className="textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </Modal>
      {ask === 'save' && (
        <Modal
          title="繰り返しの予定"
          onClose={() => setAsk(null)}
          footer={
            <>
              <button className="btn ghost" onClick={() => setAsk(null)}>
                やめる
              </button>
              <button className="btn" onClick={() => doSave('one')}>
                この日だけ
              </button>
              <button className="btn primary" onClick={() => doSave('all')}>
                すべての回
              </button>
            </>
          }
        >
          <p>どの回を変更しますか？</p>
        </Modal>
      )}
      {ask === 'delete' && event && (
        <Confirm
          message={recurring ? 'どの回を削除しますか？' : `「${event.title}」を削除しますか？`}
          okLabel={recurring ? 'すべての回を削除' : '削除する'}
          onCancel={() => setAsk(null)}
          onOk={() => {
            deleteEvent(event.id, 'all')
            onClose()
          }}
          extra={
            recurring ? (
              <button
                className="btn danger"
                onClick={() => {
                  deleteEvent(event.id, 'one', occurrence)
                  onClose()
                }}
              >
                この日だけ削除
              </button>
            ) : undefined
          }
        />
      )}
    </>
  )
}
