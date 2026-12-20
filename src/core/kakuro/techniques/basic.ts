/**
 * 사다리 1~2단계: 단일(single), 고유 조합(uniqueCombo), 교차(crossing).
 */
import { cellName, runName } from '../board'
import { digitsOf, popcount, unionOf } from '../combos'
import { runState, type CellDigit } from '../grid'
import type { KTechnique } from './types'

/** 마스크 → "{1, 2}" */
const set = (mask: number) => `{${digitsOf(mask).join(', ')}}`

/** 런 빈칸에서 mask 밖 후보를 지우는 목록 */
function outside(cells: readonly number[], cands: readonly number[], mask: number): CellDigit[] {
  return cells.flatMap((cell) => digitsOf(cands[cell] & ~mask).map((digit) => ({ cell, digit })))
}

export const single: KTechnique = {
  id: 'single',
  name: '단일 후보',
  ladder: 1,
  difficulty: 'easy',
  summary: '후보가 하나 남은 칸, 또는 런에 남은 마지막 한 칸(합에서 나머지를 뺀 값)을 확정',
  find(board, grid) {
    // ① 후보가 하나뿐인 칸
    for (const cell of board.cells) {
      if (grid.values[cell] || popcount(grid.cands[cell]) !== 1) continue
      const digit = digitsOf(grid.cands[cell])[0]
      return {
        technique: 'single',
        placements: [{ cell, digit }],
        eliminations: [],
        evidence: [{ cell, digits: [digit] }],
        runs: [...board.runOf[cell]],
        region: [],
        description: `${cellName(board, cell)}에 남은 후보는 ${digit}뿐이므로 ${digit}을(를) 놓습니다.`,
      }
    }
    // ② 런의 마지막 빈칸 = 남은 합
    for (const run of board.runs) {
      const s = runState(grid, run)
      if (s.empty.length !== 1) continue
      const cell = s.empty[0]
      const digit = s.remain
      if (digit < 1 || digit > 9 || !(grid.cands[cell] & (1 << (digit - 1)))) continue
      return {
        technique: 'single',
        placements: [{ cell, digit }],
        eliminations: [],
        evidence: run.cells.filter((c) => grid.values[c]).map((c) => ({ cell: c, digits: [grid.values[c]] })),
        runs: [run.id],
        region: [],
        description: `${runName(board, run)} (합 ${run.sum})에 빈칸이 ${cellName(board, cell)} 하나 남았습니다. ${run.sum} − ${run.sum - digit} = ${digit}.`,
      }
    }
    return null
  },
}

export const uniqueCombo: KTechnique = {
  id: 'uniqueCombo',
  name: '고유 조합',
  ladder: 1,
  difficulty: 'easy',
  summary: '칸 수와 합으로 가능한 숫자 집합이 하나뿐인 런(예: 2칸 합 3 = {1, 2})',
  find(board, grid) {
    for (const run of board.runs) {
      const s = runState(grid, run)
      if (s.combos.length !== 1) continue
      const elims = outside(s.empty, grid.cands, s.combos[0])
      if (!elims.length) continue
      return {
        technique: 'uniqueCombo',
        placements: [],
        eliminations: elims,
        evidence: [],
        runs: [run.id],
        region: [],
        description: `${runName(board, run)}: 빈칸 ${s.empty.length}칸의 합 ${s.remain}은(는) ${set(s.combos[0])} 한 가지 조합뿐입니다. 다른 숫자를 지웁니다.`,
      }
    }
    return null
  },
}

export const crossing: KTechnique = {
  id: 'crossing',
  name: '조합 교차',
  ladder: 2,
  difficulty: 'easy',
  summary: '런의 가능한 조합들에 한 번도 나오지 않는 숫자를 지움 — 가로·세로 두 런의 조합이 겹치는 숫자만 남음',
  find(board, grid) {
    for (const run of board.runs) {
      const s = runState(grid, run)
      if (s.combos.length < 2) continue
      const union = unionOf(s.combos)
      const elims = outside(s.empty, grid.cands, union)
      if (!elims.length) continue
      return {
        technique: 'crossing',
        placements: [],
        eliminations: elims,
        evidence: [],
        runs: [run.id],
        region: [],
        description: `${runName(board, run)}: 빈칸 ${s.empty.length}칸 합 ${s.remain}의 조합(${s.combos.map(set).join(' ')})에 쓰이는 숫자는 ${set(union)}뿐입니다. 나머지를 지웁니다.`,
      }
    }
    return null
  },
}
