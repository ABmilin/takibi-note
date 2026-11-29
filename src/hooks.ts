// アプリ全体で動かしておく処理
import { useEffect, useRef, useState } from 'react'
import { getState, useStore } from './store/store'
import { countInterruption, refreshSeries, tickTimer } from './store/actions'
import { audio } from './audio/AudioEngine'
import { on } from './lib/bus'
import { todayKey } from './lib/date'

/** タイマーの時間切れを見張る。別のアプリに移ったら「中断」を数える */
export function useTimerTick() {
  useEffect(() => {
    tickTimer()
    const iv = window.setInterval(tickTimer, 500)
    let day = todayKey()
    const dayIv = window.setInterval(() => {
      if (todayKey() !== day) {
        day = todayKey()
        refreshSeries()
      }
    }, 60000)
    const onVis = () => {
      if (document.hidden) {
        countInterruption()
        audio.suspend()
      } else {
        tickTimer()
        audio.resume()
      }
    }
    // タブを閉じるときにも、音を小さくしてから止める
    const onHide = () => audio.suspend()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', onHide)
    return () => {
      window.clearInterval(iv)
      window.clearInterval(dayIv)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pagehide', onHide)
    }
  }, [])
}

/** 画面を消さないようにする（Screen Wake Lock API） */
export function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let alive = true
    const request = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen')
      } catch {
        /* 電池が少ないときなどは断られることがある */
      }
    }
    void request()
    const onVis = () => {
      if (alive && document.visibilityState === 'visible') void request()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVis)
      void lock?.release()
    }
  }, [enabled])
}

/** 音の設定を反映し、タイマーが終わったら終了音を鳴らす */
export function useSound() {
  const sound = useStore((s) => s.settings.sound)
  useEffect(() => {
    audio.apply(sound)
  }, [sound])
  useEffect(
    () =>
      on((e) => {
        if (e.type === 'timer-end') audio.endSound(getState().settings.sound.endSound)
      }),
    [],
  )
}

/** XP・解放・バッジなどのお知らせ */
export function useToasts() {
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([])
  const n = useRef(0)
  useEffect(
    () =>
      on((e) => {
        let text = ''
        if (e.type === 'xp') text = `+${e.amount} XP`
        if (e.type === 'unlock') text = `景色が増えた：${e.name}`
        if (e.type === 'badge') text = `バッジ：${e.name}`
        if (e.type === 'toast') text = e.text
        if (e.type === 'timer-end') text = e.phase === 'work' ? 'ひと区切り。薪をくべたよ' : '休憩おわり'
        if (!text) return
        const id = ++n.current
        setToasts((t) => [...t.slice(-2), { id, text }])
        window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800)
      }),
    [],
  )
  return toasts
}
