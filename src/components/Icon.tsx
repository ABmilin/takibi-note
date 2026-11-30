// アイコン（シンプルな線のアイコン。絵文字は使わない）
import type { EnergyLevel } from '../types'

const PATHS: Record<string, string> = {
  today: 'M12 3c3 4 5 6.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2.5 2 3 0-3 .5-5.5 1-8.5z',
  todo: 'M4 5h16v14H4zM8 12l3 3 5-6',
  calendar: 'M4 6h16v14H4zM4 10h16M9 3v5M15 3v5',
  memo: 'M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h5',
  goal: 'M6 21V4M6 4h11l-2.5 4L17 12H6',
  camp: 'M3 20L12 4l9 16zM12 4v16M9 20l3-6 3 6',
  review: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  plus: 'M12 5v14M5 12h14',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  stop: 'M6 6h12v12H6z',
  skip: 'M6 5l9 7-9 7zM18 5v14',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  close: 'M6 6l12 12M18 6L6 18',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  home: 'M3 11l9-7 9 7M5 9.5V20h14V9.5',
  library: 'M4 19V5h5v14M9 19V7h5v12M15 19l2-14 4 .6-2 14z',
  cafe: 'M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 3c-.8 1.2.8 2 0 3.5M12 3c-.8 1.2.8 2 0 3.5',
  lab: 'M10 3h4M11 3v6l-5.5 9.5A1.7 1.7 0 0 0 7 21h10a1.7 1.7 0 0 0 1.5-2.5L13 9V3M8 15h8',
  school: 'M3 21h18M5 21V10l7-5 7 5v11M10 21v-5h4v5M12 9v2',
  park: 'M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5',
  train: 'M7 4h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM5 11h14M9 15h.01M15 15h.01M8 21l2-3M16 21l-2-3',
  pin: 'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  up: 'M5 15l7-7 7 7',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  check: 'M5 12l5 5 9-10',
  sound: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11',
  mute: 'M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6',
  walk: 'M13 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM11 21l2-6 3 3v3M13 15l-1-5 4 2 2 3M12 10l-4 2-1 4',
  book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
  star: 'M12 3l2.6 5.8 6.4.7-4.8 4.3 1.4 6.2L12 17l-5.6 3 1.4-6.2L3 9.5l6.4-.7z',
  move: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  upload: 'M12 20V9M7 14l5-5 5 5M5 4h14',
  timer: 'M12 8v5l3 2M12 4a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 2h6',
  expand: 'M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7',
  shrink: 'M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7',
  flag: 'M6 21V4M6 4h11l-2.5 4L17 12H6',
  wish: 'M12 3l2 5 5 .5-4 3.5 1.2 5L12 14.5 7.8 17l1.2-5-4-3.5 5-.5z',
  burn: 'M7 3h7l4 4v6M14 3v4h4M7 3v8M12 21c-3 0-5-2-5-4.5 0-2 1.5-3 2.5-4 .2 1.2.8 2 1.6 2.4-.1-2.3.5-4 1.9-5.4.3 2.4 2 3.4 2.8 4.6.6.9 1.2 1.7 1.2 2.9 0 2.4-2 4-5 4z',
  omikuji: 'M8 3h8v18H8zM8 8h8M12 11v7M10 11h4',
  gift: 'M4 10h16v4H4zM6 14h12v7H6zM12 10v11M12 10c-2-4-6-4-6-1.5S10 10 12 10zM12 10c2-4 6-4 6-1.5S14 10 12 10z',
}

export function Icon({ name, size = 20, stroke = 1.7 }: { name: keyof typeof PATHS | string; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] ?? ''} />
    </svg>
  )
}

/** 元気度のアイコン：炎の大きさで表す（1=小さな火種, 2=ふつうの炎, 3=大きな炎） */
export function EnergyIcon({ level, size = 22 }: { level: EnergyLevel; size?: number }) {
  const scale = level === 1 ? 0.55 : level === 2 ? 0.78 : 1
  const color = level === 1 ? '#b98a6a' : level === 2 ? '#e8955a' : '#f0b860'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <g transform={`translate(12 21) scale(${scale}) translate(-12 -21)`}>
        <path d="M12 3c3.5 4.5 6 7.5 6 11.5a6 6 0 0 1-12 0c0-2.4 1.2-4.2 2.4-5.4.4 1.8 1.2 3 2.4 3.6 0-3.6.6-6.6 1.2-9.7z" fill={color} />
        <path d="M12 12c1.5 2 2.5 3.3 2.5 5a2.5 2.5 0 0 1-5 0c0-1.7 1-3 2.5-5z" fill="#fff1d0" opacity="0.7" />
      </g>
    </svg>
  )
}

export const ENERGY_LABEL: Record<EnergyLevel, string> = { 1: '低い', 2: 'ふつう', 3: '高い' }
