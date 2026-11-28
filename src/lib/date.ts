/** 端末の日付で YYYY-MM-DD */
export function today(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}

/** 2026-11-25 → 11/25（今年でなければ 2025/11/25） */
export function shortDate(ymd: string, now = new Date()): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return y === now.getFullYear() ? `${m}/${d}` : `${y}/${m}/${d}`
}
