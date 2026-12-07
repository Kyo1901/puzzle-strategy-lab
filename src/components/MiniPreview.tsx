import type { GameId } from '../core/types'
import styles from './MiniPreview.module.css'

/** 스도쿠 미리보기에 표시할 고정 숫자 (index → 숫자) */
const SUDOKU_GIVENS: Record<number, number> = {
  0: 5, 1: 3, 4: 7, 9: 6, 12: 1, 13: 9, 14: 5, 19: 9, 20: 8, 25: 6,
  27: 8, 31: 6, 35: 3, 36: 4, 39: 8, 41: 3, 44: 1, 45: 7, 49: 2, 53: 6,
  55: 6, 60: 2, 61: 8, 66: 4, 67: 1, 68: 9, 71: 5, 76: 8, 79: 7, 80: 9,
}

/**
 * 체스 미리보기 기물 (index → [기물, 진영]) — 이탈리안 게임 초반 형태.
 * 양 진영 모두 채워진 글리프(♟♞♝♜♛♚)를 쓰고 색은 CSS 로 구분한다.
 */
const CHESS_PIECES: Record<number, [string, 'w' | 'b']> = {
  0: ['♜', 'b'], 2: ['♝', 'b'], 3: ['♛', 'b'], 4: ['♚', 'b'], 7: ['♜', 'b'],
  8: ['♟', 'b'], 9: ['♟', 'b'], 10: ['♟', 'b'], 11: ['♟', 'b'], 13: ['♟', 'b'], 14: ['♟', 'b'], 15: ['♟', 'b'],
  18: ['♞', 'b'], 21: ['♞', 'b'], 26: ['♝', 'b'], 28: ['♟', 'b'],
  34: ['♝', 'w'], 36: ['♟', 'w'], 45: ['♞', 'w'],
  48: ['♟', 'w'], 49: ['♟', 'w'], 50: ['♟', 'w'], 51: ['♟', 'w'], 53: ['♟', 'w'], 54: ['♟', 'w'], 55: ['♟', 'w'],
  56: ['♜', 'w'], 57: ['♞', 'w'], 58: ['♝', 'w'], 59: ['♛', 'w'], 60: ['♚', 'w'], 63: ['♜', 'w'],
}

/**
 * 홈 카드용 정적 보드 미리보기.
 * Phase 2·3 에서 실제 보드 컴포넌트가 생기면 그 축소 렌더로 교체한다.
 * @param props.game 게임 id
 */
export function MiniPreview({ game }: { game: GameId }) {
  if (game === 'sudoku') {
    return (
      <div className={styles.sudoku} aria-hidden="true">
        {Array.from({ length: 81 }, (_, i) => (
          <span
            key={i}
            className={styles.cell}
            // 3×3 박스 경계: 오른쪽(열 2,5), 아래(행 2,5)에 굵은 선
            data-edge-right={i % 9 === 2 || i % 9 === 5 || undefined}
            data-edge-bottom={Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5 || undefined}
          >
            {SUDOKU_GIVENS[i] ?? ''}
          </span>
        ))}
      </div>
    )
  }

  if (game === 'chess') {
    return (
      <div className={styles.chess} aria-hidden="true">
        {Array.from({ length: 64 }, (_, i) => {
          // 행+열이 짝수면 밝은 칸
          const light = (Math.floor(i / 8) + (i % 8)) % 2 === 0
          const piece = CHESS_PIECES[i]
          return (
            <span key={i} className={light ? styles.light : styles.dark}>
              {piece && (
                <span className={piece[1] === 'w' ? styles.white : styles.black}>
                  {/* U+FE0E: 이모지가 아닌 텍스트 글리프로 표시 */}
                  {piece[0]}{'\uFE0E'}
                </span>
              )}
            </span>
          )
        })}
      </div>
    )
  }

  // 가쿠로: 흑칸(단서)과 백칸 패턴
  const BLACK = new Set([0, 1, 4, 5, 6, 12, 18, 24, 30, 31, 35])
  return (
    <div className={styles.kakuro} aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} className={BLACK.has(i) ? styles.clue : styles.cell} />
      ))}
    </div>
  )
}

