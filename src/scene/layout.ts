// 背景の配置（画面の大きさから、テント・焚き火・木などの位置を決める）
// 操作パネルは画面の右側に出るので、キャンプは左寄りに置いている。

export interface Layout {
  W: number
  H: number
  /** 大きさの基準（画面の高さ 400px で 1） */
  s: number
  horizon: number
  tent: { x: number; y: number; w: number; h: number }
  fire: { x: number; y: number }
  treeL: { x: number; y: number; h: number }
  treeR: { x: number; y: number; h: number }
  moon: { x: number; y: number; r: number }
  stream: { x0: number; y0: number; x1: number; y1: number; w: number }
}

export function computeLayout(W: number, H: number): Layout {
  const s = Math.max(0.6, Math.min(H / 400, W / 700))
  const horizon = H * 0.66
  const groundY = H * 0.84
  return {
    W,
    H,
    s,
    horizon,
    tent: { x: W * 0.2, y: groundY - 4 * s, w: 150 * s, h: 105 * s },
    fire: { x: W * 0.355, y: groundY + 10 * s },
    treeL: { x: W * 0.06, y: groundY - 10 * s, h: 230 * s },
    treeR: { x: W * 0.47, y: groundY - 18 * s, h: 190 * s },
    moon: { x: W * 0.43, y: H * 0.24, r: 14 * s },
    stream: { x0: W * 0.56, y0: H, x1: W * 1.02, y1: horizon + 20 * s, w: 46 * s },
  }
}

/** キャンプ道具の、最初に置かれる場所（x, y は画面の幅・高さに対する割合） */
export const DEFAULT_SLOTS: Record<string, { x: number; y: number }> = {
  woodpile: { x: 0.43, y: 0.9 },
  chair: { x: 0.29, y: 0.93 },
  lantern: { x: 0.31, y: 0.83 },
  mug: { x: 0.33, y: 0.95 },
  backpack: { x: 0.12, y: 0.86 },
  cooler: { x: 0.08, y: 0.92 },
  table: { x: 0.4, y: 0.97 },
  books: { x: 0.4, y: 0.95 },
  logbench: { x: 0.36, y: 0.99 },
  radio: { x: 0.44, y: 0.96 },
  telescope: { x: 0.5, y: 0.85 },
  guitar: { x: 0.25, y: 0.95 },
  mushrooms: { x: 0.03, y: 0.88 },
  signpost: { x: 0.53, y: 0.92 },
  polelantern: { x: 0.12, y: 0.95 },
  fishingrod: { x: 0.6, y: 0.9 },
  flowers: { x: 0.17, y: 0.98 },
  rug: { x: 0.22, y: 0.88 },
  bicycle: { x: 0.0, y: 0.82 },
  cat: { x: 0.27, y: 0.98 },
}
