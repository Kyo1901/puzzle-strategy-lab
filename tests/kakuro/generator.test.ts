import { describe, expect, it } from 'vitest'
import { generateKakuro, makeShape } from '../../src/core/kakuro/generator'
import { parseBoard } from '../../src/core/kakuro/board'
import { countSolutions } from '../../src/core/kakuro/bruteSolver'
import { solveLogically } from '../../src/core/kakuro/logicalSolver'
import { createRandom } from '../../src/core/sudoku/random'
import { boardOf, initialKakuroState, kakuroModule, loadKakuroSet } from '../../src/core/kakuro/module'

describe('가쿠로 생성기', () => {
  it('모양: 첫 행·열은 흑칸, 180° 대칭', () => {
    const random = createRandom(5)
    let black: boolean[] | null = null
    while (!black) black = makeShape({ rows: 8, cols: 8, blackRatio: 0.25 }, random)
    for (let i = 0; i < 8; i++) expect(black[i] && black[i * 8]).toBe(true)
    for (let r = 1; r < 8; r++) for (let c = 1; c < 8; c++) expect(black[r * 8 + c]).toBe(black[(8 - r) * 8 + (8 - c)])
  })

  it('같은 시드 → 같은 문제, 유일해이며 등급이 맞다', () => {
    const shape = { rows: 6, cols: 6, blackRatio: 0.25 }
    const a = generateKakuro('easy', shape, 3)
    const b = generateKakuro('easy', shape, 3)
    expect(a.puzzle).not.toBeNull()
    expect(a.puzzle).toEqual(b.puzzle)
    const board = parseBoard(a.puzzle!.grid)
    expect(countSolutions(board).count).toBe(1)
    expect(solveLogically(board).difficulty).toBe('easy')
  })

  it('보통: 2단계 기법만으로는 풀리지 않는다', () => {
    const p = generateKakuro('medium', { rows: 8, cols: 8, blackRatio: 0.25 }, 1).puzzle!
    const board = parseBoard(p.grid)
    expect(solveLogically(board, undefined, 2).solved).toBe(false)
    expect(solveLogically(board, undefined, 3).solved).toBe(true)
  })
})

describe('가쿠로 GameModule', () => {
  it('세트에서 문제를 꺼내고, 검사·힌트가 동작한다', async () => {
    const p = await kakuroModule.getPuzzle('easy')
    expect((await loadKakuroSet('easy')).some((q) => q.id === p.id)).toBe(true)
    const state = initialKakuroState(p)
    expect(kakuroModule.validate(p, state)).toEqual({ ok: true, solved: false, conflicts: [] })
    expect(kakuroModule.hint(p, state)?.technique).toBeTruthy()
    const { board, solution } = boardOf(p)
    for (const c of board.cells) state.values[c] = solution[c]
    expect(kakuroModule.validate(p, state).solved).toBe(true)
    expect(kakuroModule.hint(p, state)).toBeNull()
  })
})
