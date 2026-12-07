import {
  BOX_UNITS,
  boxOf,
  cellName,
  colOf,
  COL_UNITS,
  positionsInUnit,
  rowOf,
  ROW_UNITS,
  UNITS,
  unitName,
  type Grid,
} from '../grid'
import { has } from './singles'
import type { CellDigit, Step, Technique } from './types'

/**
 * 포인팅: 박스 안에서 숫자 d 의 후보가 한 줄(행 또는 열)에만 있으면,
 * 그 줄의 박스 밖 칸에서 d 를 지운다.
 */
export const pointing: Technique = {
  id: 'pointing',
  name: '포인팅',
  ladder: 2,
  difficulty: 'medium',
  find(grid: Grid): Step | null {
    for (const box of BOX_UNITS) {
      for (let d = 1; d <= 9; d++) {
        const pos = positionsInUnit(grid, box, d)
        if (pos.length < 2) continue
        // 같은 행 또는 같은 열에 모두 있는지 확인
        const line = pos.every((c) => rowOf(c) === rowOf(pos[0]))
          ? rowOf(pos[0])
          : pos.every((c) => colOf(c) === colOf(pos[0]))
            ? 9 + colOf(pos[0])
            : -1
        if (line < 0) continue
        const elims: CellDigit[] = UNITS[line]
          .filter((c) => 18 + boxOf(c) !== box && has(grid.cands[c], d))
          .map((cell) => ({ cell, digit: d }))
        if (elims.length === 0) continue
        return {
          technique: 'pointing',
          placements: [],
          eliminations: elims,
          evidence: pos.map((cell) => ({ cell, digits: [d] })),
          units: [box, line],
          links: [],
          description: `${unitName(box)}에서 ${d}의 후보가 ${unitName(line)}에만 있으므로, ${unitName(line)}의 박스 밖 칸(${elims.map((e) => cellName(e.cell)).join(', ')})에서 ${d}를 지웁니다.`,
        }
      }
    }
    return null
  },
}

/**
 * 클레이밍: 행·열에서 숫자 d 의 후보가 모두 한 박스 안에 있으면,
 * 그 박스의 줄 밖 칸에서 d 를 지운다.
 */
export const claiming: Technique = {
  id: 'claiming',
  name: '클레이밍',
  ladder: 2,
  difficulty: 'medium',
  find(grid: Grid): Step | null {
    for (const line of [...ROW_UNITS, ...COL_UNITS]) {
      for (let d = 1; d <= 9; d++) {
        const pos = positionsInUnit(grid, line, d)
        if (pos.length < 2) continue
        const box = 18 + boxOf(pos[0])
        if (!pos.every((c) => 18 + boxOf(c) === box)) continue
        const lineCells = new Set(UNITS[line])
        const elims: CellDigit[] = UNITS[box]
          .filter((c) => !lineCells.has(c) && has(grid.cands[c], d))
          .map((cell) => ({ cell, digit: d }))
        if (elims.length === 0) continue
        return {
          technique: 'claiming',
          placements: [],
          eliminations: elims,
          evidence: pos.map((cell) => ({ cell, digits: [d] })),
          units: [line, box],
          links: [],
          description: `${unitName(line)}에서 ${d}의 후보가 모두 ${unitName(box)} 안에 있으므로, ${unitName(box)}의 나머지 칸(${elims.map((e) => cellName(e.cell)).join(', ')})에서 ${d}를 지웁니다.`,
        }
      }
    }
    return null
  },
}
