import { cellName, colOf, positionsInUnit, rowOf, sees, type Grid } from '../grid'
import { has } from './singles'
import type { CellDigit, Technique } from './types'

/**
 * 스카이스크래퍼: 숫자 d 의 후보가 정확히 2칸인 두 행(열)이 한쪽 끝의 열(행)을 공유하면,
 * 공유하지 않는 두 끝 중 하나는 반드시 d 이다. 두 끝을 모두 보는 칸에서 d 를 지운다.
 * (나머지 끝도 같은 열이면 X-윙이므로 제외)
 */
export const skyscraper: Technique = {
  id: 'skyscraper',
  name: '스카이스크래퍼',
  ladder: 5,
  difficulty: 'expert',
  find(grid: Grid) {
    for (const baseIsRow of [true, false]) {
      const cross = baseIsRow ? colOf : rowOf
      for (let d = 1; d <= 9; d++) {
        const pairs: number[][] = []
        for (let k = 0; k < 9; k++) {
          const cells = positionsInUnit(grid, baseIsRow ? k : 9 + k, d)
          if (cells.length === 2) pairs.push(cells)
        }
        for (let i = 0; i < pairs.length; i++) {
          for (let j = i + 1; j < pairs.length; j++) {
            for (const [p, q] of [
              [0, 0],
              [0, 1],
              [1, 0],
              [1, 1],
            ]) {
              const baseA = pairs[i][p]
              const baseB = pairs[j][q]
              if (cross(baseA) !== cross(baseB)) continue
              const endA = pairs[i][1 - p]
              const endB = pairs[j][1 - q]
              if (cross(endA) === cross(endB)) continue // X-윙
              const elims: CellDigit[] = []
              for (let t = 0; t < 81; t++) {
                if (t === endA || t === endB || grid.values[t] !== 0 || !has(grid.cands[t], d)) continue
                if (sees(t, endA) && sees(t, endB)) elims.push({ cell: t, digit: d })
              }
              if (elims.length === 0) continue
              return {
                technique: 'skyscraper',
                placements: [],
                eliminations: elims,
                evidence: [baseA, baseB, endA, endB].map((cell) => ({ cell, digits: [d] })),
                units: [],
                links: [
                  [baseA, endA],
                  [baseB, endB],
                  [baseA, baseB],
                ],
                description: `숫자 ${d}: ${cellName(baseA)}–${cellName(endA)}, ${cellName(baseB)}–${cellName(endB)} 두 연결이 ${cellName(baseA)}·${cellName(baseB)}에서 만나므로 ${cellName(endA)}, ${cellName(endB)} 중 하나는 ${d}입니다. 두 칸을 모두 보는 ${elims.map((e) => cellName(e.cell)).join(', ')}에서 ${d}를 지웁니다.`,
              }
            }
          }
        }
      }
    }
    return null
  },
}
