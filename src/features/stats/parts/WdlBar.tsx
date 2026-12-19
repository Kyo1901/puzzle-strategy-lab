import type { WDL } from '../aggregate'
import styles from '../Stats.module.css'

/** 결과별 표시 이름 (표시 순서 = 승 → 무 → 패) */
const WDL_PARTS = [
  { key: 'win', label: '승' },
  { key: 'draw', label: '무' },
  { key: 'loss', label: '패' },
] as const

/**
 * 승·무·패 누적 막대. 색은 승(인디고)·무(중립 회색)·패(주황) — 범례와 숫자를 함께 둬 색에만 의존하지 않는다.
 * @param props.label 행 이름 (예: 난이도)
 * @param props.wdl 승무패 수
 */
export function WdlBar({ label, wdl }: { label: string; wdl: WDL }) {
  const total = wdl.win + wdl.draw + wdl.loss
  const text = `${wdl.win}승 ${wdl.draw}무 ${wdl.loss}패`
  return (
    <li className={styles.wdlRow}>
      <span className={styles.barLabel}>{label}</span>
      <span className={styles.wdlTrack} role="img" aria-label={`${label} ${text}`}>
        {total > 0 &&
          WDL_PARTS.filter((p) => wdl[p.key] > 0).map((p) => (
            <span
              key={p.key}
              className={styles[`wdl_${p.key}`]}
              style={{ flexGrow: wdl[p.key] }}
              title={`${label} ${p.label} ${wdl[p.key]} (${Math.round((wdl[p.key] / total) * 100)}%)`}
            />
          ))}
      </span>
      <span className={styles.barValue}>{total ? text : '대국 없음'}</span>
    </li>
  )
}

/** 승무패 범례 */
export function WdlLegend() {
  return (
    <ul className={styles.legend} aria-hidden="true">
      {WDL_PARTS.map((p) => (
        <li key={p.key}>
          <span className={`${styles.swatch} ${styles[`wdl_${p.key}`]}`} />
          {p.label}
        </li>
      ))}
    </ul>
  )
}
