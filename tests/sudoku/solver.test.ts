import { describe, expect, it } from 'vitest'
import { countSolutions } from '../../src/core/sudoku/bruteSolver'
import { carvePuzzle, generatePuzzle, generateSolution, gradePuzzle } from '../../src/core/sudoku/generator'
import { findConflicts, parseValues } from '../../src/core/sudoku/grid'
import { solveLogically } from '../../src/core/sudoku/logicalSolver'
import { createRandom } from '../../src/core/sudoku/random'
import type { TechniqueId } from '../../src/core/sudoku/techniques'
import { DIFFICULTIES } from '../../src/core/types'

/** 위키백과의 대표 예제 퍼즐 (싱글만으로 풀림) */
const CLASSIC = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79'

describe('브루트 솔버', () => {
  it('유일해를 찾는다', () => {
    const { count, solution } = countSolutions(parseValues(CLASSIC))
    expect(count).toBe(1)
    expect(findConflicts(solution!)).toEqual([])
  })

  it('빈 판은 해가 여러 개', () => {
    expect(countSolutions(new Array(81).fill(0), 2).count).toBe(2)
  })
})

describe('논리 솔버', () => {
  it('대표 예제를 싱글만으로 푼다', () => {
    const r = solveLogically(parseValues(CLASSIC))
    expect(r.solved).toBe(true)
    expect(r.difficulty).toBe('easy')
    expect(gradePuzzle(parseValues(CLASSIC))).toBe('easy')
  })

  it('모든 기법 단계가 정답과 모순되지 않는다 (생성 퍼즐 240개)', () => {
    const random = createRandom(2026)
    const used = new Set<TechniqueId>()
    for (let k = 0; k < 240; k++) {
      const solution = generateSolution(random)
      const puzzle = carvePuzzle(solution, DIFFICULTIES[k % 4], random)
      const result = solveLogically(puzzle)
      expect(result.solved).toBe(true)
      for (const step of result.steps) {
        used.add(step.technique)
        // 확정은 정답과 같고, 제거는 정답 숫자를 지우지 않아야 한다
        for (const p of step.placements) expect(p.digit, step.description).toBe(solution[p.cell])
        for (const e of step.eliminations) expect(e.digit, step.description).not.toBe(solution[e.cell])
      }
      expect(result.grid.values).toEqual(solution)
    }
    // 실제 퍼즐에서 주요 기법이 쓰이는지 확인
    for (const id of ['hiddenSingle', 'nakedSingle', 'pointing', 'claiming', 'nakedPair'] as const) {
      expect(used.has(id), id).toBe(true)
    }
  })
})

describe('생성기', () => {
  it.each(DIFFICULTIES)('%s 난이도 퍼즐을 만든다 (유일해·난이도 일치)', (difficulty) => {
    const puzzle = generatePuzzle(difficulty, { seed: 42, maxAttempts: 3000 })
    expect(puzzle).not.toBeNull()
    const values = parseValues(puzzle!.givens)
    expect(countSolutions(values, 2).count).toBe(1)
    expect(puzzle!.difficulty).toBe(difficulty)
    expect(gradePuzzle(values)).toBe(difficulty)
    // 같은 시드는 같은 퍼즐
    expect(generatePuzzle(difficulty, { seed: 42, maxAttempts: 3000 })!.givens).toBe(puzzle!.givens)
  })
})
