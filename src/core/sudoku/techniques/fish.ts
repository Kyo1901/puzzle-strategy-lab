import { combinations } from '../combinations'
import { cellName, colOf, positionsInUnit, rowOf, type Grid } from '../grid'
import { has } from './singles'
import type { CellDigit, Step, Technique, TechniqueId } from './types'

/**
 * 피시(X-윙·소드피시) 공통 탐색.
 * 기준 줄(행) N개에서 숫자 d 의 후보 위치(열)를 합치면 정확히 N개 열일 때,
 * 그 열들의 기준 줄 밖 칸에서 d 를 지운다. 행·열을 바꿔서도 같은 방법으로 찾는다.
 */
function findFish(grid: Grid, size: 2 | 3, id: TechniqueId, label: string): Step | null {
  for (const baseIsRow of [true, false]) {
    for (let d = 1; d <= 9; d++) {
      // 기준 줄별 후보 위치(교차 줄 번호 0~8)
      const lines: { line: number; cross: number[]; cells: number[] }[] = []
      for (let k = 0; k < 9; k++) {
        const unit = baseIsRow ? k : 9 + k
        const cells = positionsInUnit(grid, unit, d)
        if (cells.length >= 2 && cells.length <= size) {
          lines.push({ line: k, cross: cells.map((c) => (baseIsRow ? colOf(c) : rowOf(c))), cells })
        }
      }
      for (const combo of combinations(lines, size)) {
        const cover = [...new Set(combo.flatMap((l) => l.cross))].sort((a, b) => a - b)
        if (cover.length !== size) continue
        const baseSet = new Set(combo.map((l) => l.line))
        const elims: CellDigit[] = []
        for (const x of cover) {
          for (let k = 0; k < 9; k++) {
            if (baseSet.has(k)) continue
            const cell = baseIsRow ? k * 9 + x : x * 9 + k
            if (grid.values[cell] === 0 && has(grid.cands[cell], d)) elims.push({ cell, digit: d })
          }
        }
        if (elims.length === 0) continue
        const baseName = baseIsRow ? '행' : '열'
        const crossName = baseIsRow ? '열' : '행'
        return {
          technique: id,
          placements: [],
          eliminations: elims,
          evidence: combo.flatMap((l) => l.cells.map((cell) => ({ cell, digits: [d] }))),
          units: [
            ...combo.map((l) => (baseIsRow ? l.line : 9 + l.line)),
            ...cover.map((x) => (baseIsRow ? 9 + x : x)),
          ],
          links: [],
          description: `${label}: ${combo.map((l) => l.line + 1).join('·')}${baseName}에서 ${d}의 후보가 ${cover.map((x) => x + 1).join('·')}${crossName} 안에만 있으므로, 그 ${crossName}의 다른 칸(${elims.map((e) => cellName(e.cell)).join(', ')})에서 ${d}를 지웁니다.`,
        }
      }
    }
  }
  return null
}

/** X-윙: 두 줄, 두 교차 줄 */
export const xWing: Technique = {
  id: 'xWing',
  name: 'X-윙',
  ladder: 4,
  difficulty: 'hard',
  find: (grid) => findFish(grid, 2, 'xWing', 'X-윙'),
}

/** 소드피시: 세 줄, 세 교차 줄 */
export const swordfish: Technique = {
  id: 'swordfish',
  name: '소드피시',
  ladder: 5,
  difficulty: 'expert',
  find: (grid) => findFish(grid, 3, 'swordfish', '소드피시'),
}
