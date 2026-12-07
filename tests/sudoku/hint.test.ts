import { describe, expect, it } from 'vitest'
import { bit, parseValues } from '../../src/core/sudoku/grid'
import { generatePuzzle } from '../../src/core/sudoku/generator'
import { getHint } from '../../src/core/sudoku/hint'
import { initialState, sudokuModule } from '../../src/core/sudoku/module'

const puzzle = generatePuzzle('medium', { seed: 7, maxAttempts: 3000 })!
const solution = parseValues(puzzle.solution)

describe('힌트', () => {
  it('3단계 문구와 적용 가능한 단계를 준다', () => {
    const hint = getHint(solution, initialState(puzzle))
    expect(hint.kind).toBe('step')
    expect(hint.stages).toHaveLength(3)
    expect(hint.stages[0]).toMatch(/찾아보세요/)
    expect(hint.step!.placements.length + hint.step!.eliminations.length).toBeGreaterThan(0)
  })

  it('틀린 값을 먼저 알려 준다', () => {
    const state = initialState(puzzle)
    const empty = state.values.indexOf(0)
    state.values[empty] = (solution[empty] % 9) + 1 // 정답이 아닌 숫자
    const hint = getHint(solution, state)
    expect(hint.kind).toBe('mistake')
    expect(hint.mistakes).toEqual([empty])
  })

  it('정답 후보를 지운 메모를 알려 준다', () => {
    const state = initialState(puzzle)
    const empty = state.values.indexOf(0)
    state.candidates[empty] = 0x1ff & ~bit(solution[empty])
    expect(getHint(solution, state).kind).toBe('mistake')
  })

  it('모듈: 검증과 완료 판정', () => {
    const state = initialState(puzzle)
    expect(sudokuModule.validate(puzzle, state)).toMatchObject({ ok: true, solved: false })
    const solved = { ...state, values: [...solution] }
    expect(sudokuModule.validate(puzzle, solved).solved).toBe(true)
    expect(sudokuModule.hint(puzzle, solved)).toBeNull()
  })
})
