import { describe, expect, it } from 'vitest'
import pool from '../../src/data/sudoku-pool.json'
import { gradePuzzle } from '../../src/core/sudoku/generator'
import { parseValues } from '../../src/core/sudoku/grid'
import { DIFFICULTIES } from '../../src/core/types'

describe('사전 생성 퍼즐 풀', () => {
  it.each(DIFFICULTIES)('%s: 200개, 표본 20개가 유일해·난이도 일치', (difficulty) => {
    const list = pool[difficulty]
    expect(list).toHaveLength(200)
    for (const puzzle of list.filter((_, i) => i % 10 === 0)) {
      expect(gradePuzzle(parseValues(puzzle.givens))).toBe(difficulty)
    }
  })
})
