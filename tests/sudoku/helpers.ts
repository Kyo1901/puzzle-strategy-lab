import { ALL_CANDIDATES, bit, type Grid } from '../../src/core/sudoku/grid'

/** 모든 칸이 빈칸이고 후보가 1~9 전부인 그리드 (기법 단위 테스트용) */
export function openGrid(): Grid {
  return { values: new Array<number>(81).fill(0), cands: new Array<number>(81).fill(ALL_CANDIDATES) }
}

/** 칸 후보를 지정한 숫자들로 설정 */
export function setCands(grid: Grid, cell: number, digits: number[]): void {
  grid.cands[cell] = digits.reduce((m, d) => m | bit(d), 0)
}

/** 칸 목록에서 숫자 d 를 지운다 */
export function removeDigit(grid: Grid, cells: number[], d: number): void {
  for (const c of cells) grid.cands[c] &= ~bit(d)
}

/** 행 r 의 칸 index 목록 */
export const rowCells = (r: number) => Array.from({ length: 9 }, (_, c) => r * 9 + c)

/** 제거 목록을 "cell:digit" 정렬 문자열로 */
export const elimKeys = (elims: { cell: number; digit: number }[]) =>
  elims.map((e) => `${e.cell}:${e.digit}`).sort()
