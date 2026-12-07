import { bit, cellName, digitsOf, popcount, positionsInUnit, UNITS, unitName, type Grid } from '../grid'
import type { Step, Technique } from './types'

/**
 * 히든 싱글: 유닛 안에서 숫자 d 가 들어갈 수 있는 칸이 한 곳뿐이면 확정.
 * 가이드 3-1 "숫자 스캔". 박스 → 행 → 열 순서로 찾는다(사람이 박스부터 훑는 습관 반영).
 */
export const hiddenSingle: Technique = {
  id: 'hiddenSingle',
  name: '히든 싱글',
  ladder: 1,
  difficulty: 'easy',
  find(grid: Grid): Step | null {
    const order = [...UNITS.keys()].sort((a, b) => (b >= 18 ? 1 : 0) - (a >= 18 ? 1 : 0) || a - b)
    for (const unit of order) {
      for (let d = 1; d <= 9; d++) {
        const pos = positionsInUnit(grid, unit, d)
        if (pos.length !== 1) continue
        const cell = pos[0]
        // 후보가 하나뿐인 칸은 네이키드 싱글로도 보이지만, 유닛 기준으로 찾았으므로 히든 싱글로 기록
        return {
          technique: 'hiddenSingle',
          placements: [{ cell, digit: d }],
          eliminations: [],
          evidence: [{ cell, digits: [d] }],
          units: [unit],
          links: [],
          description: `${unitName(unit)}에서 ${d}이(가) 들어갈 수 있는 칸은 ${cellName(cell)}뿐입니다.`,
        }
      }
    }
    return null
  },
}

/** 네이키드 싱글: 후보가 1개뿐인 칸을 확정. */
export const nakedSingle: Technique = {
  id: 'nakedSingle',
  name: '네이키드 싱글',
  ladder: 1,
  difficulty: 'easy',
  find(grid: Grid): Step | null {
    for (let cell = 0; cell < 81; cell++) {
      const mask = grid.cands[cell]
      if (grid.values[cell] !== 0 || popcount(mask) !== 1) continue
      const [d] = digitsOf(mask)
      return {
        technique: 'nakedSingle',
        placements: [{ cell, digit: d }],
        eliminations: [],
        evidence: [{ cell, digits: [d] }],
        units: [],
        links: [],
        description: `${cellName(cell)}의 후보는 ${d} 하나뿐입니다.`,
      }
    }
    return null
  },
}

/** 마스크에 숫자 d 가 있는지 */
export const has = (mask: number, d: number): boolean => (mask & bit(d)) !== 0
