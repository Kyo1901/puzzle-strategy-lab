/**
 * 스도쿠 화면 공용 함수 (컴포넌트 파일과 분리해 Fast Refresh 유지).
 */
import type { TechniqueId } from '../../core/sudoku/techniques'
import type { Difficulty } from '../../core/types'
import { loadProgress } from '../../lib/storage'
import { examplePuzzle, puzzleForTechnique, requestPuzzle } from './puzzleSource'
import { useSudokuGame, type SudokuProgress } from './useSudokuGame'

/** 밀리초 → "mm:ss" */
export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/** 퍼즐 출처 지정 (학습 문서에서 넘어온 경우) */
export interface PuzzleSource {
  /** 이 기법이 필요한 퍼즐 */
  technique?: TechniqueId
  /** 이름이 붙은 예제 퍼즐 id (src/data/sudoku-examples.ts) */
  example?: string
}

/**
 * 새 게임을 시작한다. 같은 난이도의 저장된 진행이 있으면 이어서 푼다.
 * 출처(기법·예제)를 지정하면 저장된 진행 대신 항상 해당 퍼즐로 새로 시작한다.
 * @param forceNew true 면 저장된 진행을 무시
 * @param source 퍼즐 출처
 */
export async function startGame(difficulty: Difficulty, forceNew = false, source: PuzzleSource = {}): Promise<void> {
  const game = useSudokuGame.getState()
  game.setLoading()
  if (source.example) {
    const puzzle = examplePuzzle(source.example)
    if (puzzle) {
      game.start(puzzle)
      return
    }
  }
  if (source.technique) {
    game.start(await puzzleForTechnique(source.technique))
    return
  }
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

