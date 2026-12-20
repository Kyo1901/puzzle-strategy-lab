import type { WDL } from '../aggregate'
import styles from '../Stats.module.css'
import { Tooltip } from './Tooltip'
import { useTooltip } from './useTooltip'

/** 결과별 표시 이름 (표시 순서 = 승 → 무 → 패) */
const WDL_PARTS = [
  { key: 'win', label: '승' },
  { key: 'draw', label: '무' },
  { key: 'loss', label: '패' },
] as const

/**
 * 승·무·패 누적 막대 목록. 색은 승(인디고)·무(중립 회색)·패(주황) — 범례와 숫자를 함께 둬 색에만 의존하지 않는다.
 * 조각에 마우스를 올리면 그 결과의 수와 비율을 툴팁으로 보여 준다.
 * @param props.label 목록 설명
 * @param props.rows 행 이름과 승무패
 */
export function WdlList({ label, rows }: { label: string; rows: { key: string; label: string; wdl: WDL }[] }) {
  const { tip, showAt, hide } = useTooltip()
  return (
    <div className={styles.tipHost} data-tip-host onPointerLeave={hide}>
      <ul className={styles.bars} aria-label={label}>
        {rows.map(({ key, label: name, wdl }) => {
          const total = wdl.win + wdl.draw + wdl.loss
          const text = `${wdl.win}승 ${wdl.draw}무 ${wdl.loss}패`
          return (
            <li key={key} className={styles.wdlRow}>
              <span className={styles.barLabel}>{name}</span>
              <span className={styles.wdlTrack} role="img" aria-label={`${name} ${text}`}>
                {total > 0 &&
                  WDL_PARTS.filter((p) => wdl[p.key] > 0).map((p) => (
                    <span
                      key={p.key}
                      className={styles[`wdl_${p.key}`]}
                      style={{ flexGrow: wdl[p.key] }}
                      onPointerEnter={(e) =>
                        showAt(
                          e.currentTarget,
                          <>
                            <strong>
                              {wdl[p.key]}
                              {p.label} ({Math.round((wdl[p.key] / total) * 100)}%)
                            </strong>{' '}
                            <span>{name}</span>
                          </>,
                        )
                      }
                    />
                  ))}
              </span>
              <span className={styles.barValue}>{total ? text : '대국 없음'}</span>
            </li>
          )
        })}
      </ul>
      <Tooltip tip={tip} />
    </div>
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
