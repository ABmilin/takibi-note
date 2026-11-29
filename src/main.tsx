import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { App } from './App'
import { audio } from './audio/AudioEngine'
import { requestPersistentStorage } from './store/store'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// iPhone は画面をタップしないと音を出せないので、最初のタップで準備する
window.addEventListener(
  'pointerdown',
  () => {
    audio.unlock()
    void requestPersistentStorage()
  },
  { once: true },
)

// 本番（GitHub Pages）のときだけ、オフラインで使えるようにする
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}
