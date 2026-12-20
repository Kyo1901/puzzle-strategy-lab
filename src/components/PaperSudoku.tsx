import styles from './PaperSudoku.module.css'

/** PaperSudoku props */
export interface PaperSudokuProps {
  /** 문제 81자 (빈칸 '.' 또는 '0') */
  givens: string
  /** 사용자가 쓴 숫자 81개 (0 = 빈칸). 주어진 칸 값은 무시한다. */
  values?: readonly number[]
  /** 스크린 리더용 설명 */
  label: string
}

/**
 * 종이 위에 그린 스도쿠 판 (보기 전용, plan.md 15.4 홈 히어로).
 * 주어진 숫자는 명조 검정, 사용자가 쓴 숫자는 잉크 파랑으로 구분한다.
 */
export function PaperSudoku({ givens, values, label }: PaperSudokuProps) {
  return (
    <div className={styles.board} role="img" aria-label={label}>
      {Array.from({ length: 81 }, (_, i) => {
        const given = givens[i]
        const isGiven = given !== undefined && given !== '.' && given !== '0'
        const written = !isGiven && values?.[i] ? values[i] : null
        return (
          <span
            key={i}
            className={isGiven ? styles.given : written ? styles.ink : undefined}
            // 3×3 박스 경계: 열 2·5 오른쪽, 행 2·5 아래 굵은 선
            data-edge-right={i % 9 === 2 || i % 9 === 5 || undefined}
            data-edge-bottom={Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5 || undefined}
          >
            {isGiven ? given : (written ?? '')}
          </span>
        )
      })}
    </div>
  )
}
