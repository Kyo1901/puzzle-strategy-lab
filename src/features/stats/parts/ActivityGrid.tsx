import type { DayCount } from '../aggregate'
import { activityLevel } from '../format'
import styles from '../Stats.module.css'

const LEVEL_TEXT = ['없음', '1~2회', '3~5회', '6~9회', '10회 이상'] as const
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

/**
 * 날짜별 활동 칸 그림. 열 = 주, 행 = 요일(일~토). 한 가지 색(인디고)의 농도로 활동량을 표시한다.
 * @param props.days 날짜별 활동 (오래된 날부터, 마지막이 오늘)
 */
export function ActivityGrid({ days }: { days: DayCount[] }) {
  // 첫 날의 요일만큼 앞을 비워 행이 요일에 맞도록 한다
  const first = days[0] ? new Date(`${days[0].date}T12:00:00`).getDay() : 0
  const cells: (DayCount | null)[] = [...Array<null>(first).fill(null), ...days]
  const total = days.reduce((a, d) => a + d.count, 0)
  const active = days.filter((d) => d.count > 0).length

  return (
    <figure className={styles.activity}>
      <div className={styles.activityBody}>
        <ol className={styles.weekdays} aria-hidden="true">
          {WEEKDAYS.map((w, i) => (
            <li key={w}>{i % 2 ? w : ''}</li>
          ))}
        </ol>
        <div className={styles.activityGrid} role="img" aria-label={`최근 ${days.length}일 동안 ${active}일, 모두 ${total}회 활동`}>
          {cells.map((d, i) =>
            d ? (
              <span key={d.date} className={styles.cell} data-level={activityLevel(d.count)} data-date={d.date} title={`${d.date}: ${d.count}회`} />
            ) : (
              <span key={`pad-${i}`} className={styles.cellPad} />
            ),
          )}
        </div>
      </div>
      <figcaption className={styles.activityCaption}>
        <span>
          최근 {Math.round(days.length / 7)}주 · {active}일 · {total}회
        </span>
        <span className={styles.scale} aria-hidden="true">
          적음
          {LEVEL_TEXT.map((t, lv) => (
            <span key={t} className={styles.cell} data-level={lv} title={t} />
          ))}
          많음
        </span>
      </figcaption>
    </figure>
  )
}
