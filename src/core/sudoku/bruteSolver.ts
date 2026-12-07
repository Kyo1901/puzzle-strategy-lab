/**
 * 백트래킹 솔버 (해 개수 확인용).
 * 행·열·박스 사용 마스크 + MRV(후보가 가장 적은 칸부터) 휴리스틱.
 */

/** 해 탐색 결과 */
export interface BruteResult {
  /** 찾은 해 개수 (limit 에서 멈춤) */
  count: number
  /** 첫 번째 해 */
  solution: number[] | null
}

/**
 * 해를 최대 limit 개까지 센다.
 * @param values 값 배열(빈칸 0)
 * @param limit 이 개수에 도달하면 중단 (유일해 검사는 2)
 * @param order 숫자 시도 순서(무작위 완성판 생성용). 기본 1~9
 */
export function countSolutions(values: readonly number[], limit = 2, order: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9]): BruteResult {
  const grid = [...values]
  const rows = new Array<number>(9).fill(0)
  const cols = new Array<number>(9).fill(0)
  const boxes = new Array<number>(9).fill(0)
  const boxIdx = (r: number, c: number) => Math.floor(r / 3) * 3 + Math.floor(c / 3)

  for (let i = 0; i < 81; i++) {
    const v = grid[i]
    if (!v) continue
    const r = Math.floor(i / 9), c = i % 9, b = 1 << (v - 1)
    // 초기 배치가 규칙을 어기면 해 없음
    if (rows[r] & b || cols[c] & b || boxes[boxIdx(r, c)] & b) return { count: 0, solution: null }
    rows[r] |= b
    cols[c] |= b
    boxes[boxIdx(r, c)] |= b
  }

  let count = 0
  let solution: number[] | null = null

  const search = (): boolean => {
    // MRV: 가능한 숫자가 가장 적은 빈칸 선택
    let best = -1, bestMask = 0, bestCount = 10
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue
      const r = Math.floor(i / 9), c = i % 9
      const mask = ~(rows[r] | cols[c] | boxes[boxIdx(r, c)]) & 0x1ff
      let n = 0
      for (let m = mask; m; m &= m - 1) n++
      if (n < bestCount) {
        best = i
        bestMask = mask
        bestCount = n
        if (n <= 1) break
      }
    }
    if (best < 0) {
      count++
      solution ??= [...grid]
      return count >= limit
    }
    if (bestCount === 0) return false
    const r = Math.floor(best / 9), c = best % 9, bx = boxIdx(r, c)
    for (const d of order) {
      const b = 1 << (d - 1)
      if (!(bestMask & b)) continue
      grid[best] = d
      rows[r] |= b
      cols[c] |= b
      boxes[bx] |= b
      const stop = search()
      grid[best] = 0
      rows[r] &= ~b
      cols[c] &= ~b
      boxes[bx] &= ~b
      if (stop) return true
    }
    return false
  }

  search()
  return { count, solution }
}

/** 해가 정확히 1개인지 */
export function hasUniqueSolution(values: readonly number[]): boolean {
  return countSolutions(values, 2).count === 1
}
