import type { Difficulty, GameModule, Hint, ValidationResult } from '../types'
import { findConflicts, parseValues } from './grid'
import { generatePuzzle, type SudokuPuzzle } from './generator'
import { getHint, type SudokuState } from './hint'

/** 퍼즐 문자열 → 초기 상태 */
export function initialState(puzzle: SudokuPuzzle): SudokuState {
  return { values: parseValues(puzzle.givens), candidates: new Array<number>(81).fill(0) }
}

/**
 * 스도쿠 GameModule 구현.
 * 생성은 무거울 수 있으므로 화면에서는 Web Worker 로 감싸 호출한다(Phase 2b).
 */
export const sudokuModule: GameModule<SudokuPuzzle, SudokuState> = {
  id: 'sudoku',

  async getPuzzle(difficulty: Difficulty) {
    const puzzle = generatePuzzle(difficulty, { maxAttempts: 5000, timeLimitMs: 5000 })
    if (!puzzle) throw new Error(`${difficulty} 난이도 퍼즐을 제한 시간 안에 만들지 못했습니다.`)
    return puzzle
  },

  validate(puzzle, state): ValidationResult {
    const solution = parseValues(puzzle.solution)
    const conflicts = findConflicts(state.values)
    const solved = state.values.every((v, i) => v === solution[i])
    return { ok: conflicts.length === 0, solved, conflicts }
  },

  hint(puzzle, state): Hint | null {
    const h = getHint(parseValues(puzzle.solution), state)
    if (h.kind === 'solved') return null
    return { technique: h.technique ?? h.kind, message: h.stages[2], targets: h.focusCells }
  },
}
