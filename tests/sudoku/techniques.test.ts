import { describe, expect, it } from 'vitest'
import { UNITS } from '../../src/core/sudoku/grid'
import { claiming, pointing } from '../../src/core/sudoku/techniques/intersections'
import { swordfish, xWing } from '../../src/core/sudoku/techniques/fish'
import { hiddenSingle, nakedSingle } from '../../src/core/sudoku/techniques/singles'
import { skyscraper } from '../../src/core/sudoku/techniques/skyscraper'
import {
  hiddenPair,
  hiddenQuad,
  hiddenTriple,
  nakedPair,
  nakedQuad,
  nakedTriple,
} from '../../src/core/sudoku/techniques/subsets'
import { xyWing } from '../../src/core/sudoku/techniques/xyWing'
import { elimKeys, openGrid, removeDigit, rowCells, setCands } from './helpers'

/** 예상 제거 목록 문자열 */
const expectElims = (cells: number[], d: number) => cells.map((c) => `${c}:${d}`).sort()

describe('기법별 고정 배치 테스트', () => {
  it('네이키드 싱글', () => {
    const g = openGrid()
    setCands(g, 40, [5])
    expect(nakedSingle.find(g)?.placements).toEqual([{ cell: 40, digit: 5 }])
  })

  it('히든 싱글: 박스 1에서 7이 R2C2에만', () => {
    const g = openGrid()
    removeDigit(g, UNITS[18].filter((c) => c !== 10), 7)
    const step = hiddenSingle.find(g)
    expect(step?.placements).toEqual([{ cell: 10, digit: 7 }])
    expect(step?.description).toContain('R2C2')
  })

  it('포인팅: 박스 1의 3이 1행에만 → 1행 박스 밖에서 제거', () => {
    const g = openGrid()
    removeDigit(g, [2, 9, 10, 11, 18, 19, 20], 3)
    expect(elimKeys(pointing.find(g)!.eliminations)).toEqual(expectElims([3, 4, 5, 6, 7, 8], 3))
  })

  it('클레이밍: 1행의 4가 박스 1 안에만 → 박스 1의 나머지에서 제거', () => {
    const g = openGrid()
    removeDigit(g, [2, 3, 4, 5, 6, 7, 8], 4)
    expect(elimKeys(claiming.find(g)!.eliminations)).toEqual(expectElims([9, 10, 11, 18, 19, 20], 4))
  })

  it('네이키드 페어', () => {
    const g = openGrid()
    setCands(g, 0, [1, 2])
    setCands(g, 1, [1, 2])
    const keys = elimKeys(nakedPair.find(g)!.eliminations)
    expect(keys).toEqual([...expectElims([2, 3, 4, 5, 6, 7, 8], 1), ...expectElims([2, 3, 4, 5, 6, 7, 8], 2)].sort())
  })

  it('히든 페어: 1행에서 8·9가 R1C4·R1C5에만', () => {
    const g = openGrid()
    for (const d of [8, 9]) removeDigit(g, rowCells(0).filter((c) => c !== 3 && c !== 4), d)
    const step = hiddenPair.find(g)!
    expect(step.eliminations).toHaveLength(14) // 두 칸에서 1~7 제거
    expect(step.eliminations.every((e) => (e.cell === 3 || e.cell === 4) && e.digit <= 7)).toBe(true)
  })

  it('네이키드 트리플 {12}{23}{13}', () => {
    const g = openGrid()
    setCands(g, 0, [1, 2])
    setCands(g, 1, [2, 3])
    setCands(g, 2, [1, 3])
    expect(nakedPair.find(g)).toBeNull()
    const step = nakedTriple.find(g)!
    expect(step.eliminations.every((e) => e.cell > 2 && e.digit <= 3)).toBe(true)
  })

  it('히든 트리플: 1행에서 7·8·9가 앞 세 칸에만', () => {
    const g = openGrid()
    for (const d of [7, 8, 9]) removeDigit(g, rowCells(0).slice(3), d)
    const step = hiddenTriple.find(g)!
    expect(new Set(step.eliminations.map((e) => e.cell))).toEqual(new Set([0, 1, 2]))
    expect(step.eliminations.every((e) => e.digit <= 6)).toBe(true)
  })

  it('네이키드 쿼드 {12}{23}{34}{14}', () => {
    const g = openGrid()
    setCands(g, 0, [1, 2])
    setCands(g, 1, [2, 3])
    setCands(g, 2, [3, 4])
    setCands(g, 3, [1, 4])
    const step = nakedQuad.find(g)!
    expect(step.eliminations.every((e) => e.cell > 3 && e.digit <= 4)).toBe(true)
  })

  it('히든 쿼드: 1행에서 6~9가 앞 네 칸에만', () => {
    const g = openGrid()
    for (const d of [6, 7, 8, 9]) removeDigit(g, rowCells(0).slice(4), d)
    const step = hiddenQuad.find(g)!
    expect(new Set(step.eliminations.map((e) => e.cell))).toEqual(new Set([0, 1, 2, 3]))
  })

  it('X-윙: 1행·5행의 5가 2열·7열에만', () => {
    const g = openGrid()
    for (const r of [0, 4]) removeDigit(g, rowCells(r).filter((c) => c % 9 !== 1 && c % 9 !== 6), 5)
    const expected = [1, 6].flatMap((col) => [1, 2, 3, 5, 6, 7, 8].map((r) => r * 9 + col))
    expect(elimKeys(xWing.find(g)!.eliminations)).toEqual(expectElims(expected, 5))
  })

  it('소드피시: 1·5·9행의 5가 2·7·9열 안에만', () => {
    const g = openGrid()
    const keep: Record<number, number[]> = { 0: [1, 6], 4: [6, 8], 8: [1, 8] }
    for (const [r, cols] of Object.entries(keep)) {
      removeDigit(g, rowCells(Number(r)).filter((c) => !cols.includes(c % 9)), 5)
    }
    expect(xWing.find(g)).toBeNull()
    const expected = [1, 6, 8].flatMap((col) => [1, 2, 3, 5, 6, 7].map((r) => r * 9 + col))
    expect(elimKeys(swordfish.find(g)!.eliminations)).toEqual(expectElims(expected, 5))
  })

  it('XY-윙: 피벗 R1C1{1,2}, 집게 R1C5{1,3}·R3C1{2,3}', () => {
    const g = openGrid()
    setCands(g, 0, [1, 2])
    setCands(g, 4, [1, 3])
    setCands(g, 18, [2, 3])
    expect(elimKeys(xyWing.find(g)!.eliminations)).toEqual(expectElims([1, 2, 21, 22, 23], 3))
  })

  it('스카이스크래퍼: 2행 {1,5열}, 5행 {1,6열}의 6', () => {
    const g = openGrid()
    removeDigit(g, rowCells(1).filter((c) => c !== 9 && c !== 13), 6)
    removeDigit(g, rowCells(4).filter((c) => c !== 36 && c !== 41), 6)
    expect(elimKeys(skyscraper.find(g)!.eliminations)).toEqual(expectElims([5, 23, 31, 49], 6))
  })
})
