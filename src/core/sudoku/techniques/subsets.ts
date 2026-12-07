import { combinations } from '../combinations'
import { bit, cellName, digitsOf, popcount, positionsInUnit, UNITS, unitName, type Grid } from '../grid'
import type { CellDigit, Step, Technique, TechniqueId } from './types'

const SIZE_NAME = { 2: '페어', 3: '트리플', 4: '쿼드' } as const

/**
 * 네이키드 서브셋: 한 유닛에서 빈칸 N개의 후보 합집합이 정확히 N개 숫자면,
 * 유닛의 다른 칸에서 그 숫자들을 지운다.
 */
function findNaked(grid: Grid, size: 2 | 3 | 4, id: TechniqueId): Step | null {
  for (let unit = 0; unit < 27; unit++) {
    // 후보 2~size 개인 빈칸만 조합 대상
    const cells = UNITS[unit].filter((c) => grid.values[c] === 0 && popcount(grid.cands[c]) >= 2 && popcount(grid.cands[c]) <= size)
    for (const combo of combinations(cells, size)) {
      const union = combo.reduce((m, c) => m | grid.cands[c], 0)
      if (popcount(union) !== size) continue
      const digits = digitsOf(union)
      const inCombo = new Set(combo)
      const elims: CellDigit[] = []
      for (const c of UNITS[unit]) {
        if (inCombo.has(c) || grid.values[c] !== 0) continue
        for (const d of digits) if (grid.cands[c] & bit(d)) elims.push({ cell: c, digit: d })
      }
      if (elims.length === 0) continue
      return {
        technique: id,
        placements: [],
        eliminations: elims,
        evidence: combo.map((cell) => ({ cell, digits: digitsOf(grid.cands[cell]) })),
        units: [unit],
        links: [],
        description: `${unitName(unit)}의 ${combo.map(cellName).join(', ')} ${size}칸이 숫자 {${digits.join(', ')}}를 독점하므로(네이키드 ${SIZE_NAME[size]}), 같은 유닛의 다른 칸에서 이 숫자들을 지웁니다.`,
      }
    }
  }
  return null
}

/**
 * 히든 서브셋: 한 유닛에서 숫자 N개가 같은 N칸에만 들어갈 수 있으면,
 * 그 N칸에서 다른 후보를 지운다.
 */
function findHidden(grid: Grid, size: 2 | 3 | 4, id: TechniqueId): Step | null {
  for (let unit = 0; unit < 27; unit++) {
    // 아직 확정되지 않았고 위치가 2~size 칸인 숫자만 조합 대상
    const digits: number[] = []
    const posOf = new Map<number, number[]>()
    for (let d = 1; d <= 9; d++) {
      const pos = positionsInUnit(grid, unit, d)
      if (pos.length >= 2 && pos.length <= size) {
        digits.push(d)
        posOf.set(d, pos)
      }
    }
    for (const combo of combinations(digits, size)) {
      const cells = [...new Set(combo.flatMap((d) => posOf.get(d)!))].sort((a, b) => a - b)
      if (cells.length !== size) continue
      const keep = combo.reduce((m, d) => m | bit(d), 0)
      const elims: CellDigit[] = []
      for (const c of cells) for (const d of digitsOf(grid.cands[c] & ~keep)) elims.push({ cell: c, digit: d })
      if (elims.length === 0) continue
      return {
        technique: id,
        placements: [],
        eliminations: elims,
        evidence: cells.map((cell) => ({ cell, digits: combo.filter((d) => grid.cands[cell] & bit(d)) })),
        units: [unit],
        links: [],
        description: `${unitName(unit)}에서 숫자 {${combo.join(', ')}}는 ${cells.map(cellName).join(', ')}에만 들어갈 수 있으므로(히든 ${SIZE_NAME[size]}), 이 칸들의 다른 후보를 지웁니다.`,
      }
    }
  }
  return null
}

/** 크기·종류별 서브셋 기법 생성 */
function subset(kind: 'naked' | 'hidden', size: 2 | 3 | 4): Technique {
  const id = `${kind}${size === 2 ? 'Pair' : size === 3 ? 'Triple' : 'Quad'}` as TechniqueId
  return {
    id,
    name: `${kind === 'naked' ? '네이키드' : '히든'} ${SIZE_NAME[size]}`,
    ladder: 3,
    difficulty: size === 2 ? 'medium' : 'hard',
    find: (grid) => (kind === 'naked' ? findNaked(grid, size, id) : findHidden(grid, size, id)),
  }
}

export const nakedPair = subset('naked', 2)
export const hiddenPair = subset('hidden', 2)
export const nakedTriple = subset('naked', 3)
export const hiddenTriple = subset('hidden', 3)
export const nakedQuad = subset('naked', 4)
export const hiddenQuad = subset('hidden', 4)
