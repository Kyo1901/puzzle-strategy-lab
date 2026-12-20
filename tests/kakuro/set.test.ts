/**
 * 문제 세트 전수 검증 (plan.md 14.4): 파싱 → 유일해 → 논리 풀이 등급 = 파일 난이도 → 정답 일치,
 * 그리고 논리 풀이의 모든 단계가 정답과 어긋나지 않는지(기법의 건전성) 확인한다.
 */
import { describe, expect, it } from 'vitest'
import { formatSolution, parseBoard, solutionValues, type KakuroPuzzle } from '../../src/core/kakuro/board'
import { bit } from '../../src/core/kakuro/combos'
import { countSolutions } from '../../src/core/kakuro/bruteSolver'
import { solveLogically } from '../../src/core/kakuro/logicalSolver'
import { K_TECHNIQUES } from '../../src/core/kakuro/techniques'
import { DIFFICULTIES } from '../../src/core/types'
import easy from '../../src/data/kakuro/easy.json'
import medium from '../../src/data/kakuro/medium.json'
import hard from '../../src/data/kakuro/hard.json'
import expert from '../../src/data/kakuro/expert.json'

const SETS = { easy, medium, hard, expert } as unknown as Record<(typeof DIFFICULTIES)[number], KakuroPuzzle[]>

describe('가쿠로 문제 세트', () => {
  const used = new Set<string>()
  for (const difficulty of DIFFICULTIES) {
    it(`${difficulty}: 40판, 유일해·등급·정답·단계 건전성`, () => {
      const set = SETS[difficulty]
      expect(set).toHaveLength(40)
      expect(new Set(set.map((p) => p.id)).size).toBe(40)
      expect(new Set(set.map((p) => p.grid.flat().join(' '))).size).toBe(40)
      for (const p of set) {
        const board = parseBoard(p.grid)
        expect(p.difficulty).toBe(difficulty)
        const brute = countSolutions(board, undefined, 2)
        expect(brute.count, p.id).toBe(1)
        expect(formatSolution(board, brute.solution!)).toBe(p.solution)
        const logical = solveLogically(board)
        expect(logical.solved, p.id).toBe(true)
        expect(logical.difficulty, p.id).toBe(difficulty)
        expect(logical.techniques).toEqual(p.techniques)
        const solution = solutionValues(board, p.solution)
        for (const step of logical.steps) {
          for (const { cell, digit } of step.placements) expect(digit, `${p.id} ${step.technique}`).toBe(solution[cell])
          for (const { cell, digit } of step.eliminations) expect(bit(digit) & bit(solution[cell]), `${p.id} ${step.technique}`).toBe(0)
          used.add(step.technique)
        }
      }
    }, 120_000)
  }

  it('8개 기법이 모두 세트 어딘가에 쓰인다', () => {
    expect([...used].sort()).toEqual(K_TECHNIQUES.map((t) => t.id).sort())
  })
})
