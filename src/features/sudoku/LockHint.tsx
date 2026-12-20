import styles from './Sudoku.module.css'

/**
 * 숫자판 아래 한 줄 안내: 길게 누르기 사용법, 고정 중이면 지금 상태와 해제 방법.
 * 스도쿠·가쿠로 숫자판이 함께 쓴다.
 * @param props.locked 고정한 숫자 (없으면 null)
 * @param props.noteMode 메모 모드 여부
 */
export function LockHint({ locked, noteMode }: { locked: number | null; noteMode: boolean }) {
  return (
    <p className={styles.padHint} aria-live="polite">
      {locked === null
        ? '숫자를 길게 누르면 고정되어, 누르는 칸마다 바로 들어갑니다.'
        : `${locked} 고정 중: 누르는 칸마다 ${noteMode ? '메모' : '입력'}됩니다. 숫자를 다시 누르거나 Esc로 해제합니다.`}
    </p>
  )
}
