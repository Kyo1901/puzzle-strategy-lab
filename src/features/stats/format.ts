/**
 * 대시보드 숫자 표시 도우미.
 */

/** ms → "m:ss" (1시간 이상이면 "h:mm:ss") */
export function formatDuration(ms: number | undefined): string {
  if (ms === undefined) return '–'
  const total = Math.round(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** 0~1 → "73%" (값이 없으면 "–") */
export function formatPercent(rate: number | undefined): string {
  return rate === undefined ? '–' : `${Math.round(rate * 100)}%`
}

/** 소수 첫째 자리 (값이 없으면 "–") */
export function formatDecimal(value: number | undefined): string {
  return value === undefined ? '–' : value.toFixed(1)
}

/** 하루 활동 수 → 농도 단계 (0~4). 고정 구간이라 기록이 늘어도 기준이 바뀌지 않는다 */
export function activityLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count === 0) return 0
  if (count <= 2) return 1
  if (count <= 5) return 2
  if (count <= 9) return 3
  return 4
}
