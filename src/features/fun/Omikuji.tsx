// 朝のおみくじ：朝5時〜10時だけ、1日1回引ける
import { useState } from 'react'
import { Modal } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { drawOmikuji, isOmikujiTime } from '../../store/actions'
import { useStore } from '../../store/store'
import { todayKey } from '../../lib/date'
import { OMIKUJI_HOURS, OMIKUJI_RANKS } from '../../config/omikuji'
import type { OmikujiResult } from '../../types'

export function rankColor(rank: string) {
  return OMIKUJI_RANKS.find((r) => r.name === rank)?.color ?? 'var(--lantern)'
}

/** 結果のカード */
export function OmikujiCard({ r, compact }: { r: OmikujiResult; compact?: boolean }) {
  return (
    <div className={`omikuji-card ${compact ? 'compact' : ''}`} style={{ borderColor: rankColor(r.rank) }}>
      <div className="omikuji-rank" style={{ color: rankColor(r.rank) }}>
        {r.rank}
      </div>
      <div className="omikuji-body">
        <div className="omikuji-msg">{r.message}</div>
        <div className="omikuji-lucky">
          <span>
            <b>ラッキーキャンプ飯</b>
            {r.meal}
          </span>
          <span>
            <b>ラッキーアイテム</b>
            {r.item}
          </span>
          <span>
            <b>今日のひとこと</b>
            {r.advice}
          </span>
        </div>
      </div>
    </div>
  )
}

export function OmikujiDialog({ onClose }: { onClose: () => void }) {
  const today = todayKey()
  const result = useStore((s) => s.game.omikuji[today])
  const [shaking, setShaking] = useState(false)
  const draw = () => {
    if (shaking) return
    setShaking(true)
    window.setTimeout(() => {
      drawOmikuji()
      setShaking(false)
    }, 900)
  }
  const can = isOmikujiTime()
  return (
    <Modal
      title="朝のおみくじ"
      onClose={onClose}
      footer={
        result ? (
          <button className="btn primary" onClick={onClose}>
            今日もやってみる
          </button>
        ) : (
          <>
            <button className="btn ghost" onClick={onClose}>
              あとで
            </button>
            <button className="btn primary" disabled={!can || shaking} onClick={draw}>
              <Icon name="omikuji" size={16} />
              引く
            </button>
          </>
        )
      }
    >
      {result ? (
        <OmikujiCard r={result} />
      ) : (
        <div className="omikuji-start">
          <div className={`omikuji-box ${shaking ? 'shake' : ''}`} aria-hidden="true">
            <span>御神籤</span>
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            早起きした人だけが引けるおみくじ。
            <br />
            朝{OMIKUJI_HOURS.from}時〜{OMIKUJI_HOURS.to}時のあいだ、1日1回引けます。
          </p>
          {!can && <p className="small" style={{ color: 'var(--ember)' }}>今日のおみくじの時間は終わりました。また明日の朝に。</p>}
        </div>
      )}
    </Modal>
  )
}
