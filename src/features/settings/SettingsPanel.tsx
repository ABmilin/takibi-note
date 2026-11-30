// 設定
import { useRef, useState } from 'react'
import type { AppData, Category, Settings, SoundMix } from '../../types'
import { useStore } from '../../store/store'
import { Confirm, Field, Seg } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { setUi, updateSettings } from '../../store/actions'
import { CategoryForm } from '../../components/CategoryManager'
import { audio } from '../../audio/AudioEngine'
import { applyBackup, exportBackup, readBackupFile } from '../../lib/backup'
import { newId } from '../../lib/date'
import { OutingModal } from '../today/OutingModal'
import { FIRE_COLORS } from '../../config/fireColors'
import { progress } from '../../lib/game'
import { RealWeatherSetup, RealWeatherStatus } from './RealWeather'
import { PlaceManager } from './PlaceManager'

const MIX_LABELS: { key: keyof SoundMix; label: string }[] = [
  { key: 'fire', label: '薪の音' },
  { key: 'meteor', label: '流れ星の音' },
  { key: 'wind', label: '風' },
  { key: 'trees', label: '木々' },
  { key: 'water', label: '水の流れ' },
  { key: 'rain', label: '雨（降っているとき）' },
]

export function SettingsPanel() {
  const d = useStore((s) => s)
  const st = d.settings
  const [cat, setCat] = useState<Category | 'new' | null>(null)
  const [realSetup, setRealSetup] = useState(false)
  const [outing, setOuting] = useState(false)
  const [presetName, setPresetName] = useState('')
  const [importing, setImporting] = useState<AppData | null>(null)
  const [importError, setImportError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const prog = progress(d)

  const num = (v: number, opts: number[], set: (n: number) => void, unit = '分') => (
    <select className="select" style={{ maxWidth: 110 }} value={v} onChange={(e) => set(Number(e.target.value))}>
      {opts.map((o) => (
        <option key={o} value={o}>
          {o}
          {unit}
        </option>
      ))}
    </select>
  )

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>設定</h2>
        <div className="grow" />
      </div>
      <div className="panel-body">
        <div className="section-title">種類（ToDo・予定・メモ・ゴールで共通。予定のバーの色になります）</div>
        <div className="row wrap" style={{ gap: 5 }}>
          {d.categories.map((c) => (
            <button key={c.id} className="chip" style={{ padding: '4px 10px' }} onClick={() => setCat(c)}>
              <span className="dot" style={{ background: c.color }} />
              {c.name}
            </button>
          ))}
          <button className="btn small" onClick={() => setCat('new')}>
            <Icon name="plus" size={14} />
            追加
          </button>
        </div>

        <div className="section-title">ポモドーロ</div>
        <div className="cols">
          <Field label="作業">{num(st.timer.work, [15, 20, 25, 30, 40, 45, 50, 60], (n) => updateSettings((s) => (s.timer.work = n)))}</Field>
          <Field label="休憩">{num(st.timer.shortBreak, [3, 5, 10, 15], (n) => updateSettings((s) => (s.timer.shortBreak = n)))}</Field>
          <Field label="長めの休憩">{num(st.timer.longBreak, [10, 15, 20, 30], (n) => updateSettings((s) => (s.timer.longBreak = n)))}</Field>
          <Field label="長めの休憩の間隔">{num(st.timer.longEvery, [2, 3, 4, 5, 6], (n) => updateSettings((s) => (s.timer.longEvery = n)), '回ごと')}</Field>
        </div>
        <Field label="時計の見た目">
          <Seg value={st.clockStyle} onChange={(v) => updateSettings((s) => (s.clockStyle = v))} options={[{ value: 'digital', label: 'デジタル' }, { value: 'analog', label: 'アナログ' }]} />
        </Field>

        <div className="section-title">音</div>
        <div className="small muted" style={{ marginBottom: 6 }}>
          音はすべてプログラムで作っています。ブラウザは画面をタップするまで音を出せないので、まず「音を確認する」を押してみてね。
        </div>
        <div className="row wrap" style={{ marginBottom: 8 }}>
          <button className="btn small primary" onClick={() => audio.test(st.sound.endSound)}>
            <Icon name="sound" size={15} />
            音を確認する
          </button>
          <Seg
            value={st.sound.enabled ? 'on' : 'off'}
            onChange={(v) => {
              audio.unlock()
              updateSettings((s) => (s.sound.enabled = v === 'on'))
            }}
            options={[{ value: 'on', label: '環境音 オン' }, { value: 'off', label: 'オフ' }]}
          />
        </div>
        <div className="slider-row">
          <span>全体の音量</span>
          <input type="range" min={0} max={100} value={st.sound.master} onChange={(e) => updateSettings((s) => (s.sound.master = Number(e.target.value)))} />
          <span className="small muted">{st.sound.master}</span>
        </div>
        <div className="small faint" style={{ margin: '6px 0 4px' }}>
          音の割合（全体の音量を変えても、バランスはそのまま）
        </div>
        {MIX_LABELS.map(({ key, label }) => (
          <div key={key} className="slider-row">
            <span>{label}</span>
            <input type="range" min={0} max={100} value={st.sound.mix[key]} onChange={(e) => updateSettings((s) => (s.sound.mix[key] = Number(e.target.value)))} />
            <span className="small muted">{st.sound.mix[key]}</span>
          </div>
        ))}
        <div className="row wrap" style={{ gap: 5, marginTop: 6 }}>
          {st.sound.presets.map((p) => (
            <span key={p.id} className="chip" style={{ padding: '3px 4px 3px 10px' }}>
              <button className="btn small ghost" style={{ padding: 0, minHeight: 0 }} onClick={() => updateSettings((s) => (s.sound.mix = { ...p.mix }))}>
                {p.name}
              </button>
              <button className="btn small ghost" style={{ padding: '0 4px', minHeight: 0 }} aria-label="削除" onClick={() => updateSettings((s) => (s.sound.presets = s.sound.presets.filter((x) => x.id !== p.id)))}>
                <Icon name="close" size={12} />
              </button>
            </span>
          ))}
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <input className="input grow" placeholder="今の割合に名前をつけて保存（例：焚き火メイン）" value={presetName} onChange={(e) => setPresetName(e.target.value)} />
          <button
            className="btn small"
            disabled={!presetName.trim()}
            onClick={() => {
              updateSettings((s) => s.sound.presets.push({ id: newId(), name: presetName.trim(), mix: { ...s.sound.mix } }))
              setPresetName('')
            }}
          >
            保存
          </button>
        </div>
        <div className="row wrap" style={{ marginTop: 10 }}>
          <span className="small muted">タイマー終了音</span>
          <Seg
            value={st.sound.endSound}
            onChange={(v) => {
              updateSettings((s) => (s.sound.endSound = v))
              audio.unlock()
              audio.endSound(v)
            }}
            options={[
              { value: 'bell', label: '鈴' },
              { value: 'chime', label: 'チャイム' },
              { value: 'wood', label: '木の音' },
              { value: 'glass', label: 'ガラス' },
            ]}
          />
        </div>
        <label className="row small" style={{ marginTop: 8 }}>
          <input type="checkbox" checked={st.sound.ignoreSilentSwitch} onChange={(e) => updateSettings((s) => (s.sound.ignoreSilentSwitch = e.target.checked))} />
          マナーモードでも音を鳴らす（対応しているiOSのみ）
        </label>
        <label className="row small" style={{ marginTop: 4 }}>
          <input type="checkbox" checked={st.sound.thunder} onChange={(e) => updateSettings((s) => (s.sound.thunder = e.target.checked))} />
          雨の日に、遠くの雷の音を鳴らす（ときどき・急に鳴ることがあります）
        </label>

        <div className="section-title">場所</div>
        <PlaceManager />

        <div className="section-title">景色</div>
        <Field label="天気">
          <Seg
            value={st.weather}
            onChange={(v) => {
              // 本物の天気は、説明を読んで都道府県を選んでからオンにする
              if (v === 'real' && !st.region) setRealSetup(true)
              else updateSettings((s) => (s.weather = v))
            }}
            options={[
              { value: 'auto', label: '天気まかせ' },
              { value: 'clear', label: 'いつも晴れ' },
              { value: 'rain', label: '雨' },
              { value: 'snow', label: '雪' },
              { value: 'real', label: '本物の天気' },
            ]}
          />
        </Field>
        {st.weather === 'real' ? (
          <RealWeatherStatus />
        ) : (
          <div className="small faint" style={{ marginTop: -4, marginBottom: 8 }}>
            「本物の天気」にすると、選んだ都道府県の天気と気温に合わせて景色が変わります（インターネットにつながります。使う人だけオンにしてください）。
          </div>
        )}
        <div className="cols">
          <Field label="焚き火の名前（なくてもOK）">
            <input className="input" maxLength={12} value={st.names.fire} onChange={(e) => updateSettings((s) => (s.names.fire = e.target.value))} placeholder="例：ほむら" />
          </Field>
          <Field label="ねこの名前（なくてもOK）">
            <input className="input" maxLength={12} value={st.names.cat} onChange={(e) => updateSettings((s) => (s.names.cat = e.target.value))} placeholder="例：もち" />
          </Field>
        </div>
        <Field label="炎の色（条件を満たすと使えるようになります）">
          <div className="row wrap" style={{ gap: 5 }}>
            {FIRE_COLORS.map((f) => {
              const ok = f.unlocked(d, prog)
              const on = st.fireColor === f.key
              return (
                <button
                  key={f.key}
                  className="chip"
                  disabled={!ok}
                  title={ok ? f.name : `条件：${f.how}`}
                  style={{ padding: '4px 10px', border: on ? '1px solid var(--ember)' : '1px solid transparent', opacity: ok ? 1 : 0.45, color: on ? 'var(--text)' : undefined }}
                  onClick={() => updateSettings((s) => (s.fireColor = f.key))}
                >
                  <span className="dot" style={{ background: `rgb(${f.mid})` }} />
                  {ok ? f.name : `？？？（${f.how}）`}
                </button>
              )
            })}
          </div>
        </Field>
        <Field label="誕生日（その日だけ特別な景色になります）">
          <div className="row">
            <select className="select" style={{ maxWidth: 100 }} value={st.birthday?.slice(0, 2) ?? ''} onChange={(e) => updateSettings((s) => (s.birthday = e.target.value ? `${e.target.value}-${s.birthday?.slice(3) ?? '01'}` : null))}>
              <option value="">なし</option>
              {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => (
                <option key={m} value={m}>
                  {Number(m)}月
                </option>
              ))}
            </select>
            {st.birthday && (
              <select className="select" style={{ maxWidth: 100 }} value={st.birthday.slice(3)} onChange={(e) => updateSettings((s) => (s.birthday = `${s.birthday!.slice(0, 2)}-${e.target.value}`))}>
                {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')).map((d) => (
                  <option key={d} value={d}>
                    {Number(d)}日
                  </option>
                ))}
              </select>
            )}
          </div>
        </Field>

        <div className="section-title">見た目・動き</div>
        <Field label="文字の大きさ">
          <Seg value={st.fontSize} onChange={(v) => updateSettings((s) => (s.fontSize = v))} options={[{ value: 'small', label: '小' }, { value: 'medium', label: '中' }, { value: 'large', label: '大' }]} />
        </Field>
        <Field label="アニメーション">
          <Seg value={st.motion} onChange={(v) => updateSettings((s) => (s.motion = v))} options={[{ value: 'normal', label: 'ふつう' }, { value: 'low', label: 'ひかえめ（電池にやさしい）' }]} />
        </Field>
        <label className="row small" style={{ marginBottom: 10 }}>
          <input type="checkbox" checked={st.keepAwake} onChange={(e) => updateSettings((s) => (s.keepAwake = e.target.checked))} />
          開いているあいだ、画面を消さない
        </label>
        <div className="cols">
          <Field label="開いたときの表示">
            <select className="select" value={st.startMode} onChange={(e) => updateSettings((s) => (s.startMode = e.target.value as Settings['startMode']))}>
              <option value="last">前回のまま</option>
              <option value="today">今日</option>
              <option value="timer">タイマー</option>
              <option value="calendar">カレンダー</option>
              <option value="todo">ToDo</option>
              <option value="scene">景色だけ</option>
            </select>
          </Field>
          <Field label="「寝る前」が出る時刻">
            <select className="select" value={st.bedtimeHour} onChange={(e) => updateSettings((s) => (s.bedtimeHour = Number(e.target.value)))}>
              {[-1, 20, 21, 22, 23, 0].map((h) => (
                <option key={h} value={h}>
                  {h === -1 ? '使わない' : `${h}時から`}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <button className="btn small" onClick={() => setOuting(true)}>
          <Icon name="walk" size={15} />
          出かけるまでのステップを編集
        </button>

        <div className="section-title">データ</div>
        <div className="small muted" style={{ marginBottom: 6 }}>
          データはこのiPhoneの中にだけ保存されていて、どこにも送られません。そのぶん、故障や機種変更に備えて、ときどきバックアップしておいてね。
          <br />
          最後のバックアップ：{d.ui.lastBackupAt ? new Date(d.ui.lastBackupAt).toLocaleString('ja-JP') : 'まだありません'}
        </div>
        <div className="row wrap">
          <button className="btn small" onClick={() => void exportBackup()}>
            <Icon name="download" size={15} />
            バックアップを書き出す
          </button>
          <button className="btn small" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={15} />
            バックアップから戻す
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try {
                setImporting(await readBackupFile(f))
                setImportError('')
              } catch (err) {
                setImportError((err as Error).message)
              }
            }}
          />
        </div>
        {importError && <div className="small" style={{ color: 'var(--danger)', marginTop: 4 }}>{importError}</div>}

        <div className="section-title">そのほか</div>
        <button className="btn small" onClick={() => setUi({ onboarded: false })}>
          使い方ガイドをもう一度見る
        </button>
        <div className="small faint" style={{ marginTop: 12 }}>
          Takibi Note v0.4.0 ・{' '}
          <a href="./licenses.md" target="_blank" rel="noopener" style={{ color: 'inherit' }}>
            使っている部品のライセンス
          </a>
        </div>
      </div>

      {realSetup && <RealWeatherSetup onClose={() => setRealSetup(false)} />}
      {cat && <CategoryForm cat={cat === 'new' ? undefined : cat} onClose={() => setCat(null)} />}
      {outing && <OutingModal onClose={() => setOuting(false)} />}
      {importing && (
        <Confirm
          message={`バックアップの内容で、今のデータをすべて置きかえます（ToDo ${importing.tasks.length}件、メモ ${importing.memos.length}件）。よろしいですか？`}
          okLabel="置きかえる"
          onCancel={() => setImporting(null)}
          onOk={() => {
            applyBackup(importing)
            setImporting(null)
          }}
        />
      )}
    </div>
  )
}
