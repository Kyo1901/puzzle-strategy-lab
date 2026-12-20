/**
 * 가쿠로 GameModule 구현. 문제는 오프라인으로 만든 세트(src/data/kakuro/*.json)에서 꺼낸다 (plan.md 14.4).
 */
import type { Difficulty, GameModule, Hint, ValidationResult } from '../types'
import { findConflicts, parseBoard, solutionValues, type Board, type KakuroPuzzle } from './board'
import { getKakuroHint, type KakuroState } from './hint'

/** 난이도별 세트 로더 (필요할 때만 불러와 첫 화면 번들을 가볍게 유지) */
const SETS: Record<Difficulty, () => Promise<{ default: unknown }>> = {
  easy: () => import('../../data/kakuro/easy.json'),
  medium: () => import('../../data/kakuro/medium.json'),
  hard: () => import('../../data/kakuro/hard.json'),
  expert: () => import('../../data/kakuro/expert.json'),
}

/** 난이도 세트 전체 */
export async function loadKakuroSet(difficulty: Difficulty): Promise<KakuroPuzzle[]> {
  return (await SETS[difficulty]()).default as KakuroPuzzle[]
}

/** 파싱 결과 캐시 (같은 문제를 여러 번 검사·힌트할 때) */
const boards = new WeakMap<KakuroPuzzle, { board: Board; solution: number[] }>()

/** 문제 → 판 + 정답 값 배열 */
export function boardOf(puzzle: KakuroPuzzle): { board: Board; solution: number[] } {
  let hit = boards.get(puzzle)
  if (!hit) {
    const board = parseBoard(puzzle.grid)
    hit = { board, solution: solutionValues(board, puzzle.solution) }
    boards.set(puzzle, hit)
  }
  return hit
}

/** 빈 초기 상태 */
export function initialKakuroState(puzzle: KakuroPuzzle): KakuroState {
  const n = puzzle.size[0] * puzzle.size[1]
  return { values: new Array<number>(n).fill(0), candidates: new Array<number>(n).fill(0) }
}

export const kakuroModule: GameModule<KakuroPuzzle, KakuroState> = {
  id: 'kakuro',

  async getPuzzle(difficulty) {
    const set = await loadKakuroSet(difficulty)
    // 순서대로 푸는 진행 관리는 화면(5b)이 맡고, 여기서는 무작위 한 판
    return set[Math.floor(Math.random() * set.length)]
  },

  validate(puzzle, state): ValidationResult {
    const { board, solution } = boardOf(puzzle)
    const conflicts = findConflicts(board, state.values)
    const solved = board.cells.every((c) => state.values[c] === solution[c])
    return { ok: conflicts.length === 0, solved, conflicts }
  },

  hint(puzzle, state): Hint | null {
    const { board, solution } = boardOf(puzzle)
    const h = getKakuroHint(board, solution, state)
    if (h.kind === 'solved') return null
    return { technique: h.technique ?? h.kind, message: h.stages[2], targets: h.focusCells }
  },
}
