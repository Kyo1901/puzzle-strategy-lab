import { BarChart3, Table2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import styles from '../Stats.module.css'

/**
 * 차트 카드: 제목 + 차트/표 전환. 표 보기는 툴팁 없이도 모든 값을 읽게 해 준다 (스크린리더·인쇄).
 * @param props.title 제목
 * @param props.chart 차트
 * @param props.table 같은 데이터의 표
 */
export function ChartCard({ title, chart, table }: { title: string; chart: ReactNode; table: ReactNode }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <figure className={styles.chartCard}>
      <figcaption className={styles.chartHead}>
        <span>{title}</span>
        <button type="button" onClick={() => setAsTable((t) => !t)} aria-pressed={asTable}>
          {asTable ? <BarChart3 size={14} aria-hidden="true" /> : <Table2 size={14} aria-hidden="true" />}
          {asTable ? '차트' : '표'}
        </button>
      </figcaption>
      {asTable ? <div className={styles.tableWrap}>{table}</div> : chart}
    </figure>
  )
}
