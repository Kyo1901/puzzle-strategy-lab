import { difficultyLabel } from '../../../core/difficulty'
import { DIFFICULTIES, type Difficulty } from '../../../core/types'
import type { DifficultySummary } from '../aggregate'
import { formatDecimal, formatDuration } from '../format'
import styles from '../Stats.module.css'

/**
 * 풀이 게임(스도쿠·가쿠로)의 난이도별 기록 표
 * @param props.rows {@link solveByDifficulty} 결과
 */
export function DifficultyTable({ rows }: { rows: Record<Difficulty, DifficultySummary> }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption>난이도별 기록</caption>
        <thead>
          <tr>
            <th scope="col">난이도</th>
            <th scope="col">완료</th>
            <th scope="col">최고 기록</th>
            <th scope="col">중앙값</th>
            <th scope="col">평균 힌트</th>
          </tr>
        </thead>
        <tbody>
          {DIFFICULTIES.map((d) => {
            const s = rows[d]
            return (
              <tr key={d}>
                <th scope="row">{difficultyLabel(d)}</th>
                <td>{s.count}</td>
                <td>{formatDuration(s.bestMs)}</td>
                <td>{formatDuration(s.medianMs)}</td>
                <td>{formatDecimal(s.avgHints)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
