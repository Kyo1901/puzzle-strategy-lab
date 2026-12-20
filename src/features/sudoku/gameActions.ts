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

/** 두 연습 출처가 같은지 (기법·예제 모두 비교) */
function sameSource(a: PuzzleSource | undefined, b: PuzzleSource): boolean {
  return !!a && (a.technique ?? null) === (b.technique ?? null) && (a.example ?? null) === (b.example ?? null)
}

/**
 * 새 게임을 시작한다 (plan.md 18.5: 난이도별 칸 + 연습 칸).
 * - 일반: 그 난이도 칸에 저장된 판이 있으면 이어서 푼다. 다른 난이도 칸은 건드리지 않는다.
 * - 연습(기법·예제): 연습 칸에 같은 출처의 판이 있으면 이어서, 아니면 새 판(연습 칸만 바뀐다).
 * @param forceNew true 면 저장된 진행을 무시하고 새 판
 * @param source 퍼즐 출처
 */
export async function startGame(difficulty: Difficulty, forceNew = false, source: PuzzleSource = {}): Promise<void> {
  const game = useSudokuGame.getState()
  game.setLoading()
  const practice = source.example || source.technique ? source : undefined

  if (!forceNew) {
    const saved = await loadProgress<SudokuProgress>('sudoku', practice ? 'practice' : difficulty)
    // 연습 칸은 같은 출처일 때만, 난이도 칸은 그 난이도 판일 때만 이어 푼다
    const usable = practice ? sameSource(saved?.source, practice) : saved?.puzzle.difficulty === difficulty
    if (saved && usable) {
      game.resume(saved)
      return
    }
  }
  if (source.example) {
    const puzzle = examplePuzzle(source.example)
    if (puzzle) {
      game.start(puzzle, { example: source.example })
      return
    }
  }
  if (source.technique) {
    game.start(await puzzleForTechnique(source.technique), { technique: source.technique })
    return
  }
  game.start(await requestPuzzle(difficulty))
}

/** 남은 개수 계산 (숫자 패드용) */
export function remainingCounts(values: readonly number[]): number[] {
  const counts = new Array<number>(10).fill(9)
  for (const v of values) if (v) counts[v]--
  return counts
}

