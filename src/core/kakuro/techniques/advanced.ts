/**
 * 사다리 4단계: 런 안의 쌍·세 쌍(nakedSubset), 합의 범위(sumBounds).
 */
import { cellName, runName } from '../board'
import { digitsOf, popcount } from '../combos'
import { runState } from '../grid'
import type { KTechnique } from './types'

/** 배열에서 k 개를 고르는 모든 조합 */
function* choose<T>(items: readonly T[], k: number, start = 0, acc: T[] = []): Generator<T[]> {
  if (acc.length === k) {
    yield [...acc]
    return
  }
  for (let i = start; i < items.length; i++) {
    acc.push(items[i])
    yield* choose(items, k, i + 1, acc)
    acc.pop()
  }
}

const NAME = { 2: '쌍', 3: '세 쌍', 4: '네 쌍' } as Record<number, string>

export const nakedSubset: KTechnique = {
  id: 'nakedSubset',
  name: '런 안의 쌍',
  ladder: 4,
  difficulty: 'hard',
  summary: '런의 칸 N개가 숫자 N개를 나눠 가지면, 같은 런의 다른 칸에서 그 숫자를 지움',
  find(board, grid) {
    for (const run of board.runs) {
      const { empty } = runState(grid, run)
      for (let size = 2; size <= Math.min(4, empty.length - 1); size++) {
        for (const group of choose(empty, size)) {
          const union = group.reduce((m, c) => m | grid.cands[c], 0)
          if (popcount(union) !== size) continue
          const elims = empty
            .filter((c) => !group.includes(c))
            .flatMap((cell) => digitsOf(grid.cands[cell] & union).map((digit) => ({ cell, digit })))
          if (!elims.length) continue
          return {
            technique: 'nakedSubset',
            placements: [],
            eliminations: elims,
            evidence: group.map((cell) => ({ cell, digits: digitsOf(grid.cands[cell]) })),
            runs: [run.id],
            region: [],
            description: `${runName(board, run)}: ${group.map((c) => cellName(board, c)).join(', ')} ${size}칸이 숫자 {${digitsOf(union).join(', ')}}를 나눠 가집니다(${NAME[size]}). 같은 런의 다른 칸에서 지웁니다.`,
          }
        }
      }
    }
    return null
  },
}

/** 마스크의 가장 작은·큰 숫자 */
const lowest = (m: number) => digitsOf(m)[0] ?? 0
const highest = (m: number) => digitsOf(m).at(-1) ?? 0

export const sumBounds: KTechnique = {
  id: 'sumBounds',
  name: '합의 범위',
  ladder: 4,
  difficulty: 'hard',
  summary: '다른 칸들의 최소·최대 합으로 한 칸에 올 수 있는 값의 범위를 좁힘',
  find(board, grid) {
    for (const run of board.runs) {
      const { empty, remain } = runState(grid, run)
      if (empty.length < 2) continue
      for (const cell of empty) {
        const others = empty.filter((c) => c !== cell)
        const maxOthers = others.reduce((s, c) => s + highest(grid.cands[c]), 0)
        const minOthers = others.reduce((s, c) => s + lowest(grid.cands[c]), 0)
        const lo = remain - maxOthers
        const hi = remain - minOthers
        const elims = digitsOf(grid.cands[cell])
          .filter((d) => d < lo || d > hi)
          .map((digit) => ({ cell, digit }))
        if (!elims.length) continue
        return {
          technique: 'sumBounds',
          placements: [],
          eliminations: elims,
          evidence: others.map((c) => ({ cell: c, digits: digitsOf(grid.cands[c]) })),
          runs: [run.id],
          region: [],
          description: `${runName(board, run)}: 남은 합 ${remain}. 다른 칸 합은 ${minOthers}~${maxOthers}이므로 ${cellName(board, cell)}은(는) ${Math.max(1, lo)}~${Math.min(9, hi)} 사이입니다.`,
        }
      }
    }
    return null
  },
}
