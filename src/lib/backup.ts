// バックアップ（JSONファイルの書き出し・読み込み）
import type { AppData } from '../types'
import { getState, replaceAll, update } from '../store/store'
import { normalize } from '../store/store'
import { todayKey } from './date'

export async function exportBackup(): Promise<void> {
  const data = getState()
  const text = JSON.stringify(data, null, 2)
  const name = `takibi-note-backup-${todayKey()}.json`
  const file = new File([text], name, { type: 'application/json' })

  // iPhone では共有シートから「ファイルに保存」できる
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
      markBackedUp()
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
  markBackedUp()
}

function markBackedUp() {
  update((d) => {
    d.ui.lastBackupAt = new Date().toISOString()
  })
}

/** 中身をチェックしてから読み込む。おかしければエラーにする */
export async function readBackupFile(file: File): Promise<AppData> {
  if (file.size > 20 * 1024 * 1024) throw new Error('ファイルが大きすぎます')
  const text = await file.text()
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('JSONとして読めませんでした')
  }
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 1) {
    throw new Error('Takibi Note のバックアップではないようです')
  }
  const r = raw as Record<string, unknown>
  for (const k of ['tasks', 'events', 'memos', 'categories']) {
    if (!Array.isArray(r[k])) throw new Error(`「${k}」の形式が正しくありません`)
  }
  return normalize(raw)
}

export function applyBackup(data: AppData) {
  replaceAll(data)
}
