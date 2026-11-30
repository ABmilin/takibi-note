// 画面全体の組み立て
// 左のメニューで画面を切り替える。各画面の「広げる」で大きく表示、「景色を見る」でパネルを全部隠す。
import { useEffect, useState } from 'react'
import type { PanelId, ViewMode } from './types'
import { getState, useStore } from './store/store'
import { refreshSeries, setMode, setPanel } from './store/actions'
import { Icon } from './components/Icon'
import { Rail } from './components/Rail'
import { SceneCanvas, type EditState } from './components/SceneCanvas'
import { useRealWeather, useSound, useTimerTick, useToasts, useWakeLock } from './hooks'
import { freshReal } from './lib/realWeather'
import { prefectureOf } from './config/prefectures'
import { TodayPanel } from './features/today/TodayPanel'
import { TodoPanel } from './features/todo/TodoPanel'
import { CalendarPanel } from './features/calendar/CalendarPanel'
import { MemoPanel } from './features/memo/MemoPanel'
import { GoalPanel } from './features/goal/GoalPanel'
import { CampPanel } from './features/camp/CampPanel'
import { ReviewPanel } from './features/review/ReviewPanel'
import { SettingsPanel } from './features/settings/SettingsPanel'
import { MiniTimer, TimerPanel } from './features/timer/Timer'
import { BackupReminder, BedtimeDialog, Onboarding, OverdueDialog } from './features/dialogs/Dialogs'
import { SearchModal } from './features/dialogs/SearchModal'
import { WishDialog } from './features/camp/WishDialog'
import { OmikujiDialog } from './features/fun/Omikuji'
import { BurnDialog } from './features/fun/BurnDialog'
import { YearSummary } from './features/fun/YearSummary'
import { summaryYear } from './lib/yearSummary'
import { isOmikujiTime, markMorning } from './store/actions'
import { emit } from './lib/bus'
import { todayKey } from './lib/date'
import { meteorShowerToday, moonPhaseName } from './lib/sky'

const PANELS: { id: PanelId; label: string; icon: string }[] = [
  { id: 'today', label: '今日', icon: 'today' },
  { id: 'timer', label: 'タイマー', icon: 'timer' },
  { id: 'todo', label: 'ToDo', icon: 'todo' },
  { id: 'calendar', label: 'カレンダー', icon: 'calendar' },
  { id: 'memo', label: 'メモ', icon: 'memo' },
  { id: 'goal', label: 'ゴール', icon: 'goal' },
  { id: 'camp', label: 'キャンプ', icon: 'camp' },
  { id: 'review', label: '振り返り', icon: 'review' },
  { id: 'settings', label: '設定', icon: 'settings' },
]

/** 開いたときの表示 */
function initial(): { mode: ViewMode; panel: PanelId } {
  const s = getState()
  const sm = s.settings.startMode
  if (sm === 'last') return { mode: s.ui.lastMode, panel: s.ui.lastPanel }
  if (sm === 'scene') return { mode: 'scene', panel: s.ui.lastPanel }
  return { mode: 'all', panel: sm }
}

function isBedtime(hour: number) {
  if (hour < 0) return false
  const h = new Date().getHours()
  return hour === 0 ? h < 4 : h >= hour || h < 4
}

export function App() {
  const ui = useStore((s) => s.ui)
  const settings = useStore((s) => s.settings)
  const [mode, setModeState] = useState<ViewMode>(() => initial().mode)
  const [edit, setEdit] = useState<EditState>(null)
  const [search, setSearch] = useState(false)
  const [wish, setWish] = useState(false)
  const [overdue, setOverdue] = useState(() => getState().tasks.some((t) => !t.done && t.date < todayKey()))
  const [bedtime, setBedtime] = useState(() => isBedtime(getState().settings.bedtimeHour) && getState().ui.lastBedtimeDate !== todayKey())
  const [backupNote, setBackupNote] = useState(() => {
    const s = getState()
    const week = 7 * 86400000
    const hasData = s.tasks.length + s.memos.length + s.events.length > 0
    const last = s.ui.lastBackupAt ? Date.parse(s.ui.lastBackupAt) : 0
    const dismissed = s.ui.backupReminderDismissedAt ? Date.parse(s.ui.backupReminderDismissedAt) : 0
    return hasData && Date.now() - last > week && Date.now() - dismissed > week
  })
  const [burn, setBurn] = useState(false)
  // 朝のおみくじ：朝の時間に開いて、まだ引いていなければ出す（「あとで」を押したら、この起動中はもう出さない）
  const omikujiDue = () => isOmikujiTime() && !getState().game.omikuji[todayKey()]
  // おはようの演出：朝（4時〜11時）に、その日はじめて開いたとき。おみくじはそのあとに出す
  const greetDue = () => {
    const s = getState()
    const h = new Date().getHours()
    return s.ui.onboarded && h >= 4 && h < 11 && s.ui.lastMorningDate !== todayKey()
  }
  const [omikuji, setOmikuji] = useState<boolean>(() => !greetDue() && omikujiDue())
  // おはようの演出中（約3.5秒）は、ほかの画面（期限切れ・おみくじなど）を出さずに焚き火を見せる
  const [greeting, setGreeting] = useState<boolean>(greetDue)
  const [omikujiLater, setOmikujiLater] = useState(false)
  // 1年のまとめ：12月25日〜1月7日に、まだ見ていなければ出す
  const [summary, setSummary] = useState<string | null>(() => {
    const y = summaryYear()
    return y && getState().ui.yearSummarySeen !== y && getState().xp.length > 0 ? y : null
  })
  const toasts = useToasts()

  useTimerTick()
  useWakeLock(settings.keepAwake)
  useSound()
  useRealWeather()
  const real = useStore((s) => freshReal(s))
  // 気温の表示を、古くなったら消すために、ときどき描き直す
  const [, setTick] = useState(0)
  useEffect(() => {
    const iv = window.setInterval(() => setTick((t) => t + 1), 5 * 60 * 1000)
    return () => window.clearInterval(iv)
  }, [])

  useEffect(() => {
    refreshSeries()
    const p = initial().panel
    if (p !== getState().ui.lastPanel) setPanel(p)
  }, [])

  useEffect(() => {
    document.documentElement.className = `fs-${settings.fontSize}`
  }, [settings.fontSize])

  // 開いたまま朝になったときや、朝にアプリへ戻ってきたときにも、おみくじを出す
  useEffect(() => {
    const check = () => {
      if (document.hidden) return
      if (greetDue()) {
        markMorning(todayKey())
        setGreeting(true)
        window.setTimeout(() => emit({ type: 'morning' }), 700)
        window.setTimeout(() => {
          setGreeting(false)
          if (!omikujiLater && omikujiDue()) setOmikuji(true)
        }, 3600)
        return
      }
      if (!omikujiLater && omikujiDue()) setOmikuji(true)
    }
    check()
    const iv = window.setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(iv)
      document.removeEventListener('visibilitychange', check)
    }
  }, [omikujiLater])

  const changeMode = (m: ViewMode) => {
    setModeState(m)
    setMode(m)
  }
  const open = (p: PanelId) => {
    setPanel(p)
    if (mode === 'scene') changeMode('all')
  }

  const panel = ui.lastPanel
  const renderPanel = () => {
    switch (panel) {
      case 'today':
        return <TodayPanel onOpenTimer={() => setPanel('timer')} onBurn={() => setBurn(true)} onOmikuji={() => setOmikuji(true)} />
      case 'timer':
        return <TimerPanel />
      case 'todo':
        return <TodoPanel />
      case 'calendar':
        return <CalendarPanel />
      case 'memo':
        return <MemoPanel />
      case 'goal':
        return <GoalPanel />
      case 'camp':
        return <CampPanel onPlaceItems={() => setEdit({ kind: 'items' })} onConstellation={(id) => setEdit({ kind: 'constellation', id })} />
      case 'review':
        return <ReviewPanel onYearSummary={(y) => setSummary(y)} />
      case 'settings':
        return <SettingsPanel />
    }
  }

  const now = new Date()
  const shower = meteorShowerToday(now)
  const bed = isBedtime(settings.bedtimeHour)

  return (
    <>
      <SceneCanvas edit={edit} onEditDone={() => setEdit(null)} onWish={() => setWish(true)} />
      {!edit && mode === 'scene' && (
        <button className="back-btn" onClick={() => changeMode('all')}>
          <Icon name="left" size={16} />
          もどる
        </button>
      )}
      {!edit && mode === 'all' && (
        <div className={`app ${bed ? 'bedtime' : ''}`}>
          <Rail active={panel}>
            {PANELS.map((p) => (
              <button key={p.id} className={panel === p.id ? 'on' : ''} onClick={() => open(p.id)}>
                <Icon name={p.icon} size={18} />
                <span>{p.label}</span>
              </button>
            ))}
            <div className="sep" />
            <button onClick={() => setSearch(true)}>
              <Icon name="search" size={18} />
              <span>さがす</span>
            </button>
            <button onClick={() => setBurn(true)}>
              <Icon name="burn" size={18} />
              <span>燃やす</span>
            </button>
            <button onClick={() => setBedtime(true)}>
              <Icon name="moon" size={18} />
              <span>寝る前</span>
            </button>
            <button onClick={() => changeMode('scene')}>
              <Icon name="star" size={18} />
              <span>景色</span>
            </button>
          </Rail>
          <div className="stage">
            <div className="stage-top">{panel !== 'timer' && <MiniTimer onOpen={() => setPanel('timer')} />}</div>
            <div className="sky-info">
              {moonPhaseName(now)}
              {shower ? ` ・ ${shower.name}` : ''}
              {real ? ` ・ ${prefectureOf(real.region)?.short ?? ''} ${Math.round(real.temp)}℃（${Math.round(real.max)}℃／${Math.round(real.min)}℃）` : ''}
            </div>
          </div>
          <div className={`side ${ui.expanded && panel === 'calendar' ? 'wide' : ''}`}>{renderPanel()}</div>
        </div>
      )}
      {search && <SearchModal onClose={() => setSearch(false)} />}
      {wish && <WishDialog onClose={() => setWish(false)} />}
      {burn && <BurnDialog onClose={() => setBurn(false)} />}
      {!ui.onboarded && <Onboarding />}
      {ui.onboarded && !greeting && overdue && <OverdueDialog onClose={() => setOverdue(false)} />}
      {ui.onboarded && !greeting && !overdue && omikuji && (
        <OmikujiDialog
          onClose={() => {
            setOmikuji(false)
            setOmikujiLater(true)
          }}
        />
      )}
      {ui.onboarded && !greeting && !overdue && !omikuji && summary && <YearSummary year={summary} onClose={() => setSummary(null)} />}
      {ui.onboarded && !greeting && !overdue && !omikuji && !summary && bedtime && <BedtimeDialog onClose={() => setBedtime(false)} />}
      {ui.onboarded && !greeting && !overdue && !omikuji && !summary && !bedtime && backupNote && <BackupReminder onClose={() => setBackupNote(false)} />}
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.text}
          </div>
        ))}
      </div>
      <div className="rotate-hint">
        <Icon name="camp" size={40} />
        <div>iPhoneを横にしてね</div>
        <div className="small muted">横向きにして、立てかけて使うアプリです</div>
      </div>
    </>
  )
}
