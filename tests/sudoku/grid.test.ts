import { describe, expect, it } from 'vitest'
import {
  cellName,
  createGrid,
  digitsOf,
  findConflicts,
  formatValues,
  parseValues,
  PEERS,
  sees,
  UNITS,
  unitName,
} from '../../src/core/sudoku/grid'
import { combinations } from '../../src/core/sudoku/combinations'

describe('grid', () => {
  it('유닛 27개, 칸마다 피어 20개', () => {
    expect(UNITS).toHaveLength(27)
    expect(PEERS.every((p) => p.length === 20)).toBe(true)
  })

  it('가이드 표기: R3C7, 박스 번호', () => {
    expect(cellName(2 * 9 + 6)).toBe('R3C7')
    expect(unitName(0)).toBe('1행')
    expect(unitName(9)).toBe('1열')
    expect(unitName(26)).toBe('박스 9')
    expect(sees(0, 80)).toBe(false)
    expect(sees(0, 20)).toBe(true) // 같은 박스
  })

  it('문자열 변환과 후보 계산', () => {
    const text = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79'
    const values = parseValues(text)
    expect(formatValues(values)).toBe(text)
    const grid = createGrid(values)
    // R1C3: 1행(5,3,7), 3열(8), 박스1(5,3,6,9,8) 제외 → {1,2,4}
    expect(digitsOf(grid.cands[2])).toEqual([1, 2, 4])
    expect(() => parseValues('123')).toThrow()
  })

  it('충돌 칸을 찾는다', () => {
    const values = new Array<number>(81).fill(0)
    values[0] = 5
    values[8] = 5 // 같은 행
    expect(findConflicts(values)).toEqual([0, 8])
  })

  it('조합 생성', () => {
    expect([...combinations([1, 2, 3, 4], 2)]).toHaveLength(6)
    expect([...combinations([1, 2], 3)]).toHaveLength(0)
  })
})
