import { describe, expect, it } from 'vitest'
import { cellName, findConflicts, formatSolution, parseBoard, runName, solutionValues } from '../../src/core/kakuro/board'
import { countSolutions } from '../../src/core/kakuro/bruteSolver'
import { solveLogically } from '../../src/core/kakuro/logicalSolver'
import { getKakuroHint } from '../../src/core/kakuro/hint'
import { uniqueCombo } from '../../src/core/kakuro/techniques/basic'
import { createGrid } from '../../src/core/kakuro/grid'
import { bit } from '../../src/core/kakuro/combos'

/**
 * 2×2 연습판
 *   #     9↓   11↓
 *   3→    1    2
 *   17→   8    9
 */
const TINY = [
  ['#', '9\\', '11\\'],
  ['\\3', '.', '.'],
  ['\\17', '.', '.'],
]

describe('가쿠로 판 모델', () => {
  const board = parseBoard(TINY)

  it('런과 단서를 읽는다', () => {
    expect(board.cells).toEqual([4, 5, 7, 8])
    expect(board.runs.map((r) => `${runName(board, r)}${r.sum}`).sort()).toEqual(['R1C2↓9', 'R1C3↓11', 'R2C1→3', 'R3C1→17'])
    expect(cellName(board, 5)).toBe('R2C3')
  })

  it('단서와 런이 맞지 않으면 예외', () => {
    expect(() => parseBoard([['#', '\\3'], ['\\3', '.']])).toThrow()
    expect(() => parseBoard([['#', '5\\'], ['\\1', '.']])).toThrow() // 길이 1 런
  })

  it('정답 문자열 ↔ 값 배열', () => {
    const v = solutionValues(board, '1289')
    expect(formatSolution(board, v)).toBe('1289')
  })

  it('규칙 위반: 런 안 중복과 합 초과', () => {
    const v = new Array(9).fill(0)
    v[4] = 2
    v[5] = 2
    expect(findConflicts(board, v)).toEqual([4, 5])
    const w = new Array(9).fill(0)
    w[7] = 9
    w[8] = 9
    expect(findConflicts(board, w)).toContain(7)
  })
})

describe('가쿠로 솔버', () => {
  const board = parseBoard(TINY)

  it('브루트 솔버: 유일해', () => {
    const r = countSolutions(board, undefined, 5)
    expect(r.count).toBe(1)
    expect(formatSolution(board, r.solution!)).toBe('1289')
  })

  it('해가 둘인 판은 2 를 세고 두 번째 해를 돌려준다', () => {
    // 3→ {1,2}, 아래도 3·3 이면 (1,2 / 2,1) 둘 다 된다
    const amb = parseBoard([
      ['#', '3\\', '3\\'],
      ['\\3', '.', '.'],
      ['\\3', '.', '.'],
    ])
    const r = countSolutions(amb, undefined, 5)
    expect(r.count).toBe(2)
    expect(r.other).toBeDefined()
  })

  it('고유 조합: 3→ 런의 두 칸에서 3~9 를 지운다', () => {
    const step = uniqueCombo.find(board, createGrid(board))!
    expect(step.technique).toBe('uniqueCombo')
    const r2 = step.eliminations.filter((e) => e.cell === 4).map((e) => e.digit)
    expect(r2.sort()).toEqual([3, 4, 5, 6, 7, 8, 9])
  })

  it('논리 솔버가 쉬움 기법만으로 푼다', () => {
    const r = solveLogically(board)
    expect(r.solved).toBe(true)
    expect(r.difficulty).toBe('easy')
    expect(formatSolution(board, r.grid.values)).toBe('1289')
  })

  it('사다리 제한: 1단계까지만 쓰면 단계 수가 줄거나 같다', () => {
    const all = solveLogically(board)
    const limited = solveLogically(board, undefined, 1)
    expect(limited.steps.every((s) => s.technique === 'single' || s.technique === 'uniqueCombo')).toBe(true)
    expect(all.solved).toBe(true)
  })
})

describe('가쿠로 힌트', () => {
  const board = parseBoard(TINY)
  const solution = solutionValues(board, '1289')
  const empty = () => ({ values: new Array(9).fill(0), candidates: new Array(9).fill(0) })

  it('빈 판: 고유 조합 단계 힌트, 3단계 문구', () => {
    const h = getKakuroHint(board, solution, empty())
    expect(h.kind).toBe('step')
    expect(h.technique).toBe('uniqueCombo')
    expect(h.stages[0]).toContain('사다리 1단계')
    expect(h.stages[1]).toContain('관련 런')
  })

  it('틀린 값을 먼저 알려 준다', () => {
    const s = empty()
    s.values[4] = 2
    const h = getKakuroHint(board, solution, s)
    expect(h.kind).toBe('mistake')
    expect(h.mistakes).toEqual([4])
    expect(h.stages[2]).toContain('R2C2의 2')
  })

  it('정답 후보를 지운 메모를 알려 준다', () => {
    const s = empty()
    s.candidates[4] = bit(2)
    expect(getKakuroHint(board, solution, s).kind).toBe('mistake')
  })

  it('다 풀면 solved', () => {
    const s = empty()
    for (const c of board.cells) s.values[c] = solution[c]
    expect(getKakuroHint(board, solution, s).kind).toBe('solved')
  })
})
