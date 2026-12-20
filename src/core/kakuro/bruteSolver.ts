/**
 * 가쿠로 브루트 솔버: 런 조합으로 칸 후보를 좁히며 백트래킹(MRV). 해를 limit 개 찾으면 멈춘다 → 유일해 검사.
 */
import type { Board } from './board'
import { bit, combosFor, popcount, unionOf } from './combos'

/** 결과 */
export interface BruteResult {
  /** 찾은 해 수 (limit 에서 멈춤) */
  count: number
  /** 첫 번째 해 (전체 격자 값) */
  solution?: number[]
  /** 두 번째 해 — 유일하지 않을 때 생성기가 차이 나는 칸을 고치는 데 쓴다 */
  other?: number[]
}

/**
 * 해를 센다.
 * @param board 판
 * @param values 시작 값 (없으면 빈 판)
 * @param limit 이만큼 찾으면 중단 (유일해 검사는 2)
 * @param order 숫자 시도 순서 (생성기에서 무작위 채우기용)
 */
export function countSolutions(board: Board, values?: readonly number[], limit = 2, order: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9]): BruteResult {
  const v = values ? [...values] : new Array<number>(board.rows * board.cols).fill(0)
  let count = 0
  let solution: number[] | undefined
  let other: number[] | undefined

  /** 런에서 남은 칸이 가질 수 있는 숫자 (놓인 숫자 제외, 남은 합·칸 수로 가능한 조합의 합집합) */
  const runDomain = (id: number): number => {
    const run = board.runs[id]
    let placed = 0
    let sum = 0
    let empty = 0
    for (const c of run.cells) {
      if (v[c]) {
        placed |= bit(v[c])
        sum += v[c]
      } else empty++
    }
    if (!empty) return sum === run.sum ? -1 : 0 // -1: 다 찼고 맞음
    return unionOf(combosFor(empty, run.sum - sum).filter((m) => !(m & placed)))
  }

  const search = (): void => {
    // MRV: 후보가 가장 적은 빈칸
    let best = -1
    let bestMask = 0
    let bestCount = 10
    for (const cell of board.cells) {
      if (v[cell]) continue
      const [a, d] = board.runOf[cell]
      const mask = runDomain(a) & runDomain(d)
      const n = popcount(mask)
      if (n === 0) return // 막힘
      if (n < bestCount) {
        best = cell
        bestMask = mask
        bestCount = n
        if (n === 1) break
      }
    }
    if (best < 0) {
      // 모든 칸이 참: 런 합 최종 확인
      if (board.runs.every((r) => r.cells.reduce((s, c) => s + v[c], 0) === r.sum)) {
        count++
        if (!solution) solution = [...v]
        else other ??= [...v]
      }
      return
    }
    for (const d of order) {
      if (!(bestMask & bit(d))) continue
      v[best] = d
      search()
      v[best] = 0
      if (count >= limit) return
    }
  }
  search()
  return { count, solution, other }
}
