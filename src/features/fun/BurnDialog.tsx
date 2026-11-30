// 燃やしたいことを燃やす
// 書いた文字は、この画面の中だけにある。保存も送信もしない。燃やしたら消える。
import { useState } from 'react'
import { Modal } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { countBurn } from '../../store/actions'
import { useStore } from '../../store/store'

export function BurnDialog({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const burns = useStore((s) => s.game.counters.burns ?? 0)
  const burn = () => {
    if (!text.trim()) return
    setText('')
    countBurn()
    onClose()
  }
  return (
    <Modal
      title="燃やしたいことを燃やす"
      onClose={onClose}
      footer={
        <>
          <span className="small faint">これまでに {burns} 回</span>
          <div className="grow" />
          <button className="btn ghost" onClick={onClose}>
            やめる
          </button>
          <button className="btn primary" disabled={!text.trim()} onClick={burn}>
            <Icon name="burn" size={16} />
            燃やす
          </button>
        </>
      }
    >
      <p className="small muted" style={{ marginTop: 0 }}>
        不安なこと、イライラしたこと、やりたくないこと。紙に書いて、焚き火に投げ入れよう。
        <br />
        <b style={{ color: 'var(--text)' }}>書いたことはどこにも保存されません。</b>燃やしたら消えてなくなります。
      </p>
      <textarea
        className="textarea burn-paper"
        rows={5}
        maxLength={400}
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="ここに書いて、燃やす"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
    </Modal>
  )
}
