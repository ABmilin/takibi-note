// 1年のまとめ：焚き火が、その年の記録を1枚ずつ発表する
import { useMemo, useState } from 'react'
import { Modal } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { useStore } from '../../store/store'
import { markYearSummarySeen } from '../../store/actions'
import { drawSummaryImage, hoursText, yearStats } from '../../lib/yearSummary'
import { formatMD } from '../../lib/date'
import { yearLine } from '../../config/fireTalk'

function Stat({ big, label }: { big: string; label: string }) {
  return (
    <div className="ys-stat">
      <div className="ys-big">{big}</div>
      <div className="small muted">{label}</div>
    </div>
  )
}

export function YearSummary({ year, onClose }: { year: string; onClose: () => void }) {
  const d = useStore((s) => s)
  const st = useMemo(() => yearStats(d, year), [d, year])
  const [i, setI] = useState(0)
  const [line] = useState(() => yearLine())
  const image = useMemo(() => drawSummaryImage(st).toDataURL('image/png'), [st])
  const close = () => {
    markYearSummarySeen(year)
    onClose()
  }

  const save = async () => {
    const blob = await new Promise<Blob | null>((ok) => drawSummaryImage(st).toBlob(ok, 'image/png'))
    if (!blob) return
    const name = `takibi-note-${year}.png`
    const file = new File([blob], name, { type: 'image/png' })
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
    if (nav.canShare && nav.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: name })
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const slides = [
    <div key="0" className="ys-slide">
      <div className="ys-title">{year}年、おつかれさま</div>
      <p>
        {st.firstDate ? `${formatMD(st.firstDate)}から、` : ''}
        <b>{st.activeDays}日</b>、焚き火に来てくれたね。
        <br />
        今年の記録を、ぼくから発表するね。
      </p>
    </div>,
    <div key="1" className="ys-slide">
      <div className="ys-head">集中した時間</div>
      <div className="ys-grid">
        <Stat big={`${st.pomos}回`} label="ポモドーロ" />
        <Stat big={hoursText(st.minutes)} label="集中した時間" />
        <Stat big={st.bestMonth ? `${st.bestMonth.month}月` : '—'} label="いちばんがんばった月" />
        <Stat big={st.bestDay ? `${st.bestDay.count}回` : '—'} label={st.bestDay ? `いちばんの日（${formatMD(st.bestDay.date)}）` : 'いちばんの日'} />
        <Stat big={`${st.library}回`} label={st.libraryLabel} />
      </div>
    </div>,
    <div key="2" className="ys-slide">
      <div className="ys-head">やったこと</div>
      <div className="ys-grid">
        <Stat big={`${st.tasksDone}こ`} label="終えたToDo" />
        <Stat big={`${st.heavyDone}こ`} label="そのうち重いもの" />
        <Stat big={`${st.allDoneDays}日`} label="ToDoを全部終えた日" />
        <Stat big={`${st.goals}こ`} label="達成したゴール" />
        <Stat big={`${st.memos}こ`} label="書いたメモ" />
        <Stat big={`${st.habitChecks}回`} label="習慣のチェック" />
      </div>
    </div>,
    <div key="3" className="ys-slide">
      <div className="ys-head">キャンプ</div>
      <div className="ys-grid">
        <Stat big={`Lv.${st.level}`} label={st.title} />
        <Stat big={`${st.unlocked}/${st.unlockTotal}`} label="増えた景色" />
        <Stat big={st.topVisitor ? st.topVisitor.name : '—'} label={st.topVisitor ? `よく来たお客さん（${st.topVisitor.count}回）` : 'よく来たお客さん'} />
        <Stat big={`${st.meals}回`} label="キャンプ飯" />
        <Stat big={st.rareMeal ?? '—'} label="いちばんめずらしいごはん" />
        <Stat big={st.bigFish ? `${st.bigFish.size}cm` : '—'} label={st.bigFish ? `これまでの大物（${st.bigFish.name}）` : 'これまでの大物'} />
      </div>
    </div>,
    <div key="4" className="ys-slide">
      <div className="ys-head">ちょっとした記録</div>
      <div className="ys-grid">
        <Stat big={`${st.wishes}こ`} label={`流れ星へのお願い（叶った ${st.wishesDone}）`} />
        <Stat big={`${st.omikuji}回`} label={st.topRank ? `朝のおみくじ（よく出た：${st.topRank}）` : '朝のおみくじ'} />
        <Stat big={`${st.requests}回`} label="かなえたおねがい" />
        <Stat big={`${st.burns}回`} label="燃やしたこと（これまで）" />
      </div>
    </div>,
    <div key="5" className="ys-slide">
      <img className="ys-image" src={image} alt={`${year}年のまとめの画像`} />
      <div className="small faint" style={{ marginTop: 6 }}>
        画像には数字だけが入っていて、ToDoやメモの中身は入っていません。
      </div>
    </div>,
  ]
  const last = i === slides.length - 1

  return (
    <Modal
      title={`${year}年のまとめ`}
      onClose={close}
      wide
      footer={
        <>
          <span className="small faint">
            {i + 1} / {slides.length}
          </span>
          <div className="grow" />
          {i > 0 && (
            <button className="btn ghost" onClick={() => setI(i - 1)}>
              <Icon name="left" size={15} />
              もどる
            </button>
          )}
          {last ? (
            <>
              <button className="btn" onClick={() => void save()}>
                <Icon name="download" size={15} />
                画像を保存
              </button>
              <button className="btn primary" onClick={close}>
                とじる
              </button>
            </>
          ) : (
            <button className="btn primary" onClick={() => setI(i + 1)}>
              つぎへ
              <Icon name="right" size={15} />
            </button>
          )}
        </>
      }
    >
      {slides[i]}
      {!last && <div className="ys-fire small">焚き火「{i === 0 ? line : i === slides.length - 2 ? 'いろいろあったね' : 'すごいね'}」</div>}
    </Modal>
  )
}
