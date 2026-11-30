// 開いたときに出る案内：期限切れのタスク・寝る前モード・バックアップのお知らせ・使い方ガイド
import { FirstOnePicker } from '../fun/FirstOne'
import { useEffect, useState } from 'react'
import type { EnergyLevel } from '../../types'
import { useStore } from '../../store/store'
import { Modal, Seg } from '../../components/ui'
import { EnergyIcon, ENERGY_LABEL, Icon } from '../../components/Icon'
import { deleteTasks, moveTasks, setEnergy, setUi } from '../../store/actions'
import { formatMD, todayKey } from '../../lib/date'
import { exportBackup } from '../../lib/backup'
import { MemoForm } from '../memo/MemoForm'
import { ReadingList } from '../memo/ReadingList'

/** 期限を過ぎて終わっていないタスク：今日に持ち越す／日付を変える／削除 */
export function OverdueDialog({ onClose }: { onClose: () => void }) {
  const tasks = useStore((s) => s.tasks)
  const today = todayKey()
  const overdue = tasks.filter((t) => !t.done && t.date < today).sort((a, b) => a.date.localeCompare(b.date))
  const [dates, setDates] = useState<Record<string, string>>({})
  useEffect(() => {
    if (overdue.length === 0) onClose()
  }, [overdue.length, onClose])
  if (overdue.length === 0) return null
  return (
    <Modal
      title={`期限をすぎたタスクが${overdue.length}件あります`}
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            あとで
          </button>
          <div className="grow" />
          <button className="btn primary" onClick={() => moveTasks(overdue.map((t) => t.id), today)}>
            全部 今日に持ち越す
          </button>
        </>
      }
    >
      <p className="small muted" style={{ marginTop: 0 }}>
        責めるためのものじゃないよ。今日やるか、日にちを変えるか、いらなければ消そう。
      </p>
      <div className="list">
        {overdue.map((t) => (
          <div key={t.id} className="item" style={{ flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 140 }}>
              <div className="title">{t.title}</div>
              <div className="small faint">{formatMD(t.date)}</div>
            </div>
            <button className="btn small" onClick={() => moveTasks([t.id], today)}>
              今日へ
            </button>
            <input className="input" type="date" style={{ width: 150, minHeight: 30, padding: '3px 8px' }} min={today} value={dates[t.id] ?? ''} onChange={(e) => setDates({ ...dates, [t.id]: e.target.value })} />
            <button className="btn small" disabled={!dates[t.id]} onClick={() => moveTasks([t.id], dates[t.id])}>
              この日へ
            </button>
            <button className="btn small danger" onClick={() => deleteTasks([t.id])} aria-label="削除">
              <Icon name="trash" size={14} />
            </button>
          </div>
        ))}
      </div>
    </Modal>
  )
}

/** 寝る前：今日の元気度（上書きできる）と、メモ、寝る前に読むリスト */
export function BedtimeDialog({ onClose }: { onClose: () => void }) {
  const today = todayKey()
  const energy = useStore((s) => s.energy[today])
  const [memo, setMemo] = useState(false)
  const close = () => {
    setUi({ lastBedtimeDate: today })
    onClose()
  }
  return (
    <>
      <Modal
        title="寝る前"
        onClose={close}
        footer={
          <button className="btn primary" onClick={close}>
            おやすみ
          </button>
        }
      >
        <p className="small muted" style={{ marginTop: 0 }}>
          今日の元気度とメモを残して、1日を終える画面です。ここで残したものはカレンダーに記録されます。
        </p>
        <div className="cols" style={{ gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <div className="section-title" style={{ marginTop: 0 }}>
              今日の元気はどうだった？
            </div>
            <Seg
              value={energy ?? 0}
              onChange={(v) => setEnergy(today, v as EnergyLevel)}
              options={([1, 2, 3] as EnergyLevel[]).map((l) => ({ value: l, label: <><EnergyIcon level={l} size={18} />{ENERGY_LABEL[l]}</> }))}
            />
            <div style={{ marginTop: 12 }}>
              <button className="btn small" onClick={() => setMemo(true)}>
                <Icon name="memo" size={15} />
                今日やったことを書く
              </button>
            </div>
          </div>
          <div>
            <div className="section-title" style={{ marginTop: 0 }}>
              寝る前に読む
            </div>
            <ReadingList compact />
          </div>
        </div>
        <div className="section-title">明日の最初の1つ</div>
        <FirstOnePicker />
      </Modal>
      {memo && <MemoForm onClose={() => setMemo(false)} placeholder="今日やったこと（1行でも）" />}
    </>
  )
}

export function BackupReminder({ onClose }: { onClose: () => void }) {
  return (
    <div className="toasts" style={{ pointerEvents: 'auto' }}>
      <div className="toast row" style={{ borderRadius: 14, padding: '8px 10px 8px 14px' }}>
        <span className="small">しばらくバックアップしていないよ</span>
        <button
          className="btn small primary"
          onClick={() => {
            void exportBackup()
            onClose()
          }}
        >
          書き出す
        </button>
        <button
          className="btn small ghost"
          onClick={() => {
            setUi({ backupReminderDismissedAt: new Date().toISOString() })
            onClose()
          }}
        >
          あとで
        </button>
      </div>
    </div>
  )
}

const GUIDE = [
  { title: 'Takibi Note へようこそ', body: '星空と焚き火を眺めながら使う手帳です。iPhoneを横にして、立てかけて使うのがおすすめ。データはこの端末の中にだけ保存されます。' },
  { title: '今日の1つ', body: '「今日」で元気度と場所（家・図書館など）を選ぶと、合ったタスクが1つだけ出てきます。元気が低い日は、軽いタスクだけ。' },
  { title: 'カレンダーにぜんぶ残る', body: '予定・ToDo・メモ・元気度・ポモドーロが、カレンダーにまとめて残ります。「表示」で出すものを切り替えられます。' },
  { title: '景色が育つ', body: 'ポモドーロやタスクでXPがたまると、テントのまわりに道具やライト、星が少しずつ増えていきます。休んでも減ることはありません。' },
  { title: '景色にさわる', body: '焚き火・テント・空・月・川などにさわると、ちょっとした反応があります。流れ星が流れているあいだにタップすると、お願いごとができます。' },
  { title: '画面の切り替え', body: '左のメニューで画面を切り替えます。いちばん下の「景色」でパネルを全部隠して、景色だけを眺められます。' },
  { title: '空と天気', body: '空は時間で変わります（朝焼け・昼・夕焼け・夜）。ときどき雨も降ります。天気は「キャンプ」か「設定」で選べます。' },
]

export function Onboarding() {
  const [i, setI] = useState(0)
  const g = GUIDE[i]
  const done = () => setUi({ onboarded: true })
  return (
    <Modal
      title={g.title}
      onClose={done}
      footer={
        <>
          <span className="small faint">
            {i + 1} / {GUIDE.length}
          </span>
          <div className="grow" />
          {i > 0 && (
            <button className="btn ghost" onClick={() => setI(i - 1)}>
              もどる
            </button>
          )}
          {i < GUIDE.length - 1 ? (
            <button className="btn primary" onClick={() => setI(i + 1)}>
              つぎへ
            </button>
          ) : (
            <button className="btn primary" onClick={done}>
              はじめる
            </button>
          )}
        </>
      }
    >
      <p style={{ margin: '4px 0 8px' }}>{g.body}</p>
    </Modal>
  )
}
