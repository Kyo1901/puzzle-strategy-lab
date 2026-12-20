/**
 * 사다리 5단계: 영역 합 (이너 innie).
 * 연속한 행(또는 열) 띠의 백칸 합 = 띠 안 가로(세로) 런 합의 합.
 * 이 합에서 띠 안에 완전히 든 세로(가로) 런의 합을 빼면, 띠 경계를 넘는 런의 띠 안쪽 칸들의 합이 나온다.
 * 그 칸 중 빈칸이 하나뿐이면 값이 정해진다.
 */
import { cellName } from '../board'
import { bit } from '../combos'
import type { Board } from '../board'
import type { KGrid, KStep } from '../grid'
import type { KTechnique } from './types'

/**
 * 띠 하나를 검사한다.
 * @param byRow true 면 행 띠(가로 런 합으로 전체, 세로 런으로 나눔), false 면 열 띠
 */
function band(board: Board, grid: KGrid, from: number, to: number, byRow: boolean): KStep | null {
  const { cols } = board
  const lineOf = (c: number) => (byRow ? Math.floor(c / cols) : c % cols)
  const inBand = (c: number) => lineOf(c) >= from && lineOf(c) <= to
  const region = board.cells.filter(inBand)
  if (!region.length) return null
  // 띠 전체 합: 띠와 같은 방향 런(행 띠면 가로 런)은 통째로 띠 안에 있다
  const along = board.runs.filter((r) => r.dir === (byRow ? 'across' : 'down') && inBand(r.cells[0]))
  const total = along.reduce((s, r) => s + r.sum, 0)
  // 가로지르는 방향 런: 완전히 안 / 일부만 안
  const crossRuns = board.runs.filter((r) => r.dir === (byRow ? 'down' : 'across') && r.cells.some(inBand))
  const inside = crossRuns.filter((r) => r.cells.every(inBand))
  const partial = crossRuns.filter((r) => !r.cells.every(inBand))
  if (!partial.length) return null
  const innies = partial.flatMap((r) => r.cells.filter(inBand))
  const unknown = innies.filter((c) => !grid.values[c])
  if (unknown.length !== 1) return null
  const cell = unknown[0]
  const insideSum = inside.reduce((s, r) => s + r.sum, 0)
  const known = innies.reduce((s, c) => s + grid.values[c], 0)
  const digit = total - insideSum - known
  if (digit < 1 || digit > 9 || !(grid.cands[cell] & bit(digit))) return null
  const name = byRow ? `${from + 1}~${to + 1}행` : `${from + 1}~${to + 1}열`
  return {
    technique: 'regionSum',
    placements: [{ cell, digit }],
    eliminations: [],
    evidence: innies.filter((c) => grid.values[c]).map((c) => ({ cell: c, digits: [grid.values[c]] })),
    runs: [...along, ...inside].map((r) => r.id),
    region,
    description:
      `${name} 영역: ${byRow ? '가로' : '세로'} 런 합 ${total}` +
      (insideSum ? ` − 영역 안에 다 든 ${byRow ? '세로' : '가로'} 런 합 ${insideSum}` : '') +
      (known ? ` − 경계 칸에 이미 놓인 ${known}` : '') +
      ` = ${digit}. 경계를 넘는 런의 영역 안 칸 중 빈칸은 ${cellName(board, cell)}뿐이므로 ${digit}입니다.`,
  }
}

export const regionSum: KTechnique = {
  id: 'regionSum',
  name: '영역 합',
  ladder: 5,
  difficulty: 'expert',
  summary: '여러 행(열)을 묶은 영역의 합에서 안쪽 런의 합을 빼 경계 칸 값을 계산',
  find(board, grid) {
    for (const byRow of [true, false]) {
      const lines = byRow ? board.rows : board.cols
      // 좁은 띠부터 (설명이 짧고 사람이 찾기 쉬움)
      for (let width = 1; width <= lines; width++)
        for (let from = 0; from + width - 1 < lines; from++) {
          const step = band(board, grid, from, from + width - 1, byRow)
          if (step) return step
        }
    }
    return null
  },
}
