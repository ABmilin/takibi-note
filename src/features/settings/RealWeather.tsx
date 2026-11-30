// 本物の天気の設定：オンにする前に、何が送られるかを説明して、都道府県を選んでもらう
import { useState } from 'react'
import { Field, Modal } from '../../components/ui'
import { useStore } from '../../store/store'
import { setWeatherCache, updateSettings } from '../../store/actions'
import { PREFECTURES, prefectureOf } from '../../config/prefectures'
import { codeLabel, freshReal } from '../../lib/realWeather'

function PrefSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">えらんでください</option>
      {PREFECTURES.map((p) => (
        <option key={p.key} value={p.key}>
          {p.name}
        </option>
      ))}
    </select>
  )
}

/** 何が送られるかの説明（オンにするときと、設定画面の両方で使う） */
export function RealWeatherNote() {
  return (
    <ul className="small muted" style={{ margin: '0 0 8px', paddingLeft: '1.2em' }}>
      <li>
        天気は <b style={{ color: 'var(--text)' }}>Open-Meteo</b>（無料の天気サービス）から、1時間に1回取ってきます。
      </li>
      <li>送るのは、選んだ都道府県の位置（県庁所在地のあたり）だけです。GPS は使いません。</li>
      <li>ToDo・メモ・予定などの記録は、今までどおり一切送りません。</li>
      <li>インターネットのしくみ上、通信するときはこの端末の IP アドレスが相手に届きます。</li>
      <li>電波がないときは、最後に取った天気を3時間まで使い、それより古くなったら「天気まかせ」に戻ります。</li>
    </ul>
  )
}

/** オンにするときの確認 */
export function RealWeatherSetup({ onClose }: { onClose: () => void }) {
  const current = useStore((s) => s.settings.region)
  const [region, setRegion] = useState(current ?? '')
  return (
    <Modal
      title="本物の天気をつかう"
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            やめる
          </button>
          <button
            className="btn primary"
            disabled={!region}
            onClick={() => {
              updateSettings((s) => {
                s.region = region
                s.weather = 'real'
              })
              onClose()
            }}
          >
            オンにする
          </button>
        </>
      }
    >
      <p className="small" style={{ marginTop: 0 }}>
        住んでいるところの天気と気温に合わせて、景色が変わるようになります。
      </p>
      <RealWeatherNote />
      <Field label="都道府県">
        <PrefSelect value={region} onChange={setRegion} />
      </Field>
    </Modal>
  )
}

/** 設定画面：オンのときに出す、場所の変更と状態 */
export function RealWeatherStatus() {
  const d = useStore((s) => s)
  const region = d.settings.region
  const real = freshReal(d)
  const cache = d.ui.weatherCache
  const at = cache && cache.region === region ? new Date(cache.at) : null
  return (
    <div className="item" style={{ flexDirection: 'column', alignItems: 'stretch', borderLeftColor: 'var(--moon)', gap: 6 }}>
      <Field label="都道府県">
        <PrefSelect
          value={region ?? ''}
          onChange={(v) => {
            if (!v) return
            updateSettings((s) => (s.region = v))
          }}
        />
      </Field>
      <div className="small">
        {real ? (
          <>
            今：{prefectureOf(real.region)?.short} {codeLabel(real.code)} {Math.round(real.temp)}℃（最高 {Math.round(real.max)}℃／最低 {Math.round(real.min)}℃）
            <span className="faint">
              {' '}
              ・ {at ? `${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')} に取得` : ''}
            </span>
          </>
        ) : (
          <span className="faint">まだ天気を取れていません（電波がないときは、天気まかせで表示しています）</span>
        )}
      </div>
      <RealWeatherNote />
      <div className="row wrap" style={{ gap: 6 }}>
        <button
          className="btn small ghost"
          onClick={() => {
            updateSettings((s) => (s.weather = 'auto'))
            setWeatherCache(null)
          }}
        >
          本物の天気をやめる
        </button>
        <span className="small faint">
          天気データ：
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
            Open-Meteo.com
          </a>
          （CC BY 4.0）
        </span>
      </div>
    </div>
  )
}
