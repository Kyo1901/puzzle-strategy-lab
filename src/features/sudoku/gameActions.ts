/**
 * 스도쿠 화면 공용 함수 (컴포넌트 파일과 분리해 Fast Refresh 유지).
 */
import type { Difficulty } from '../../core/types'
import { loadProgress } from '../../lib/storage'
import { requestPuzzle } from './puzzleSource'
import { useSudokuGame, type SudokuProgress } from './useSudokuGame'

/** 밀리초 → "mm:ss" */
export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/**
 * 새 게임을 시작한다. 같은 난이도의 저장된 진행이 있으면 이어서 푼다.
 * @param forceNew true 면 저장된 진행을 무시
 */
export async function startGame(difficulty: Difficulty, forceNew = false): Promise<void> {
  const game = useSudokuGame.getState()
  game.setLoading()
  if (!forceNew) {
    const saved = await loadProgress<SudokuProgress>('sudoku')
    if (saved && saved.puzzle.difficulty === difficulty) {
      game.resume(saved)
      return
    }
  }
  game.start(await requestPuzzle(difficulty))
}

/** 남은 개수 계산 (숫자 패드용) */
export function remainingCounts(values: readonly number[]): number[] {
  const counts = new Array<number>(10).fill(9)
  for (const v of values) if (v) counts[v]--
  return counts
}

