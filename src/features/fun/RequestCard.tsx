// お客さんのおねがい（「今日」の画面に出す）
import { useStore } from '../../store/store'
import { answerRequest } from '../../store/actions'
import { Icon } from '../../components/Icon'
import { todayKey } from '../../lib/date'
import { requestOn, requestProgress } from '../../lib/requests'
import { REQUEST_UNIT, REQUEST_XP, requestText, TIER_LABEL } from '../../config/requests'
import { FINDS, VISITORS } from '../../config/fun'

export function RequestCard() {
  const d = useStore((s) => s)
  const r = requestOn(d, todayKey())
  if (!r || r.status === 'declined') return null
  const name = VISITORS.find((v) => v.key === r.visitor)?.name ?? 'お客さん'
  const n = Math.min(r.target, requestProgress(d, r))
  const reward = r.reward ? FINDS.find((f) => f.key === r.reward)?.name : null
  const gift = r.tier === 3 ? '仲良しのおみやげ' : r.tier === 2 ? `${name}の落とし物` : null
  return (
    <>
      <div className="section-title">{name}のおねがい</div>
      <div className={`request-card ${r.status}`}>
        <div className="row" style={{ gap: 6, alignItems: 'baseline' }}>
          <span className="title" style={{ flex: 1, whiteSpace: 'normal' }}>
            {name}「{requestText(r.kind, r.target)}」
          </span>
          <span className="chip">{TIER_LABEL[r.tier]}</span>
        </div>
        {r.status === 'offered' && (
          <>
            <div className="small faint" style={{ margin: '4px 0 8px' }}>
              今日のうちにできたら：+{REQUEST_XP[r.tier]} XP{gift ? `・${gift}` : ''}。できなくても何も減らないよ。
            </div>
            <div className="row wrap">
              <button className="btn small primary" onClick={() => answerRequest(r.id, true)}>
                <Icon name="check" size={14} />
                受ける
              </button>
              <button className="btn small ghost" onClick={() => answerRequest(r.id, false)}>
                今日はやめておく
              </button>
            </div>
          </>
        )}
        {r.status === 'accepted' && (
          <>
            <div className="progress" style={{ margin: '6px 0 3px' }}>
              <div style={{ width: `${(n / r.target) * 100}%` }} />
            </div>
            <div className="small muted">
              {n} / {r.target}
              {REQUEST_UNIT[r.kind]}（今日のうちに）
            </div>
          </>
        )}
        {r.status === 'done' && (
          <div className="small" style={{ color: 'var(--lantern)', marginTop: 4 }}>
            <Icon name="gift" size={14} /> かなえた！ +{REQUEST_XP[r.tier]} XP{reward ? `・おみやげ：${reward}` : ''}
          </div>
        )}
      </div>
    </>
  )
}
