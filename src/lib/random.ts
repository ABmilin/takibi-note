// 重みつきのランダム選択
export function pickWeighted<T>(items: T[], weight: (t: T) => number, rnd: () => number = Math.random): T {
  const total = items.reduce((s, t) => s + weight(t), 0)
  let r = rnd() * total
  for (const t of items) {
    r -= weight(t)
    if (r <= 0) return t
  }
  return items[items.length - 1]
}

export function pick<T>(items: readonly T[], rnd: () => number = Math.random): T {
  return items[Math.floor(rnd() * items.length)]
}
