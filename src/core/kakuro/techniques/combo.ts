/**
 * 사다리 3단계: 조합 제거(comboElimination), 필수 숫자(requiredDigit).
 */
import { cellName, runName } from '../board'
import { bit, digitsOf, intersectionOf, unionOf } from '../combos'
import { comboFits, runState, type KGrid, type RunState } from '../grid'
import type { Run } from '../board'
import type { KTechnique } from './types'

const set = (mask: number) => `{${digitsOf(mask).join(', ')}}`

/** 칸 후보에 실제로 배정 가능한 조합만 */
export function fittingCombos(grid: KGrid, s: RunState): number[] {
  const cands = s.empty.map((c) => grid.cands[c])
  return s.combos.filter((m) => comboFits(cands, m))
}

/** 조합 제거 대상 런을 찾는 공통 뼈대 */
function eachRun(board: { runs: Run[] }, grid: KGrid, fn: (run: Run, s: RunState, fit: number[]) => ReturnType<KTechnique['find']>) {
  for (const run of board.runs) {
    const s = runState(grid, run)
    if (s.empty.length < 2) continue
    const step = fn(run, s, fittingCombos(grid, s))
    if (step) return step
  }
  return null
}

export const comboElimination: KTechnique = {
  id: 'comboElimination',
  name: '조합 제거',
  ladder: 3,
  difficulty: 'medium',
  summary: '칸 후보로는 채울 수 없는 조합을 지우고, 남은 조합에 없는 숫자를 런에서 지움',
  find(board, grid) {
    return eachRun(board, grid, (run, s, fit) => {
      if (fit.length === s.combos.length || !fit.length) return null
      const union = unionOf(fit)
      const elims = s.empty.flatMap((cell) => digitsOf(grid.cands[cell] & ~union).map((digit) => ({ cell, digit })))
      if (!elims.length) return null
      const dropped = s.combos.filter((m) => !fit.includes(m))
      return {
        technique: 'comboElimination',
        placements: [],
        eliminations: elims,
        evidence: s.empty.map((cell) => ({ cell, digits: digitsOf(grid.cands[cell] & union) })),
        runs: [run.id],
        region: [],
        description: `${runName(board, run)}: 조합 ${dropped.map(set).join(' ')}은(는) 지금 칸 후보로 채울 수 없습니다. 남은 조합 ${fit.map(set).join(' ')}에 없는 숫자를 지웁니다.`,
      }
    })
  },
}

export const requiredDigit: KTechnique = {
  id: 'requiredDigit',
  name: '필수 숫자',
  ladder: 3,
  difficulty: 'medium',
  summary: '가능한 모든 조합에 든 숫자가 런에서 들어갈 칸이 하나뿐이면 그 칸에 확정',
  find(board, grid) {
    return eachRun(board, grid, (run, s, fit) => {
      const must = intersectionOf(fit)
      for (const digit of digitsOf(must)) {
        const spots = s.empty.filter((c) => grid.cands[c] & bit(digit))
        if (spots.length !== 1) continue
        const cell = spots[0]
        return {
          technique: 'requiredDigit',
          placements: [{ cell, digit }],
          eliminations: [],
          evidence: [{ cell, digits: [digit] }],
          runs: [run.id],
          region: [],
          description: `${runName(board, run)}: 가능한 조합 ${fit.map(set).join(' ')}에 모두 ${digit}이(가) 들어 있는데, ${digit}을(를) 놓을 수 있는 칸은 ${cellName(board, cell)}뿐입니다.`,
        }
      }
      return null
    })
  },
}
