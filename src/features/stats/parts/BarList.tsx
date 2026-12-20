import type { ReactNode } from 'react'
import styles from '../Stats.module.css'
import { Tooltip } from './Tooltip'
import { useTooltip } from './useTooltip'

/** 막대 한 줄 */
export interface BarRow {
  key: string
  label: string
  /** 0~1 비율 (없으면 빈 막대) */
  rate?: number
  /** 막대 오른쪽 숫자 (예: "73%") */
  valueText: string
  /** 보조 정보 (예: "시도 12") */
  meta?: string
  /** 강조 (예: 정답률 낮은 테마) */
  highlight?: boolean
  /** 줄 끝 링크 등 */
  action?: ReactNode
}

/**
 * 단일 지표 가로 막대 목록. 계열이 하나라 범례 없이 숫자를 직접 표기한다.
 * @param props.rows 막대 줄
 * @param props.label 목록 전체 설명 (스크린리더용)
 */
export function BarList({ rows, label }: { rows: BarRow[]; label: string }) {
  const { tip, showAt, hide } = useTooltip()
  return (
    <div className={styles.tipHost} data-tip-host onPointerLeave={hide}>
    <ul className={styles.bars} aria-label={label}>
      {rows.map((r) => (
        <li key={r.key} className={r.highlight ? styles.barHighlight : undefined}>
          <span className={styles.barLabel}>{r.label}</span>
          {/* 트랙(회색) 위에 값 막대(인디고). 폭은 비율, 0% 도 최소 두께로 보이지 않게 둔다 */}
          <span
            className={styles.barTrack}
            role="img"
            aria-label={`${r.label} ${r.valueText}`}
            onPointerEnter={(e) =>
              showAt(
                e.currentTarget,
                <>
                  <strong>{r.valueText}</strong> <span>{r.label}</span>
                  {r.meta && <span className={styles.tipMeta}>{r.meta}</span>}
                </>,
              )
            }
          >
            {r.rate !== undefined && r.rate > 0 && <span className={styles.barFill} style={{ width: `${r.rate * 100}%` }} />}
          </span>
          <span className={styles.barValue}>{r.valueText}</span>
          <span className={styles.barMeta}>{r.meta}</span>
          <span className={styles.barAction}>{r.action}</span>
        </li>
      ))}
    </ul>
    <Tooltip tip={tip} />
    </div>
  )
}
