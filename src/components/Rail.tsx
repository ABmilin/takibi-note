// 左の縦メニューの入れ物
// 画面が低いとき（横向きのiPhoneなど）は、ボタンを押しやすい大きさのまま縦にスクロールできるようにする。
// ・続きがあるときは、上下の端を少しぼかして「⌃」「⌄」を出す
// ・開いているパネルのボタンが、いつも見えるところに来るようにする
import { useEffect, useRef, useState, type ReactNode } from 'react'

export function Rail({ active, children }: { active: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const [more, setMore] = useState({ up: false, down: false })

  const check = () => {
    const el = ref.current
    if (!el) return
    const up = el.scrollTop > 2
    const down = el.scrollTop + el.clientHeight < el.scrollHeight - 2
    setMore((m) => (m.up === up && m.down === down ? m : { up, down }))
  }

  // 画面の大きさが変わったら、続きがあるかを調べ直す
  useEffect(() => {
    const el = ref.current
    if (!el) return
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // 開いているパネルのボタンを、見えるところまでスクロールする
  useEffect(() => {
    const btn = ref.current?.querySelector<HTMLElement>('button.on')
    btn?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active])

  return (
    <div className={`rail-wrap ${more.up ? 'more-up' : ''} ${more.down ? 'more-down' : ''}`}>
      <nav ref={ref} className="rail" aria-label="メニュー" onScroll={check}>
        {children}
      </nav>
      <span className="rail-hint up" aria-hidden="true">
        ⌃
      </span>
      <span className="rail-hint down" aria-hidden="true">
        ⌄
      </span>
    </div>
  )
}
