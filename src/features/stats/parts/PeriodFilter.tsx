import { Check } from 'lucide-react'
import type { Period } from '../aggregate'
import styles from '../Stats.module.css'

const OPTIONS: { value: Period; label: string }[] = [
  { value: 'w4', label: '최근 4주' },
  { value: 'w12', label: '최근 12주' },
  { value: 'all', label: '전체' },
]

/**
 * 기간 선택 (차트 위 한 줄). 아래 모든 영역이 같은 기간을 따른다.
 * @param props.value 현재 기간
 * @param props.onChange 기간 변경
 */
export function PeriodFilter({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <div className={styles.filterRow} role="group" aria-label="기간">
      {OPTIONS.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.value === value && <Check size={14} strokeWidth={3} aria-hidden="true" />}
          {o.label}
        </button>
      ))}
    </div>
  )
}
