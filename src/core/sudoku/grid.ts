/**
 * 스도쿠 그리드 기본 자료구조.
 *
 * - 칸 index: 0~80, `index = row * 9 + col` (row·col 은 0부터)
 * - 후보: 칸마다 9비트 마스크. bit(d-1) 이 1 이면 숫자 d 가 후보
 * - 유닛: 행 9개(0~8), 열 9개(9~17), 박스 9개(18~26)
 * - 표기: 사용자 가이드와 같은 `R3C7`(행·열 1부터)
 */

/** 모든 후보(1~9)가 켜진 마스크 */
export const ALL_CANDIDATES = 0x1ff

/** 칸의 행 번호(0~8) */
export const rowOf = (cell: number): number => Math.floor(cell / 9)
/** 칸의 열 번호(0~8) */
export const colOf = (cell: number): number => cell % 9
/** 칸의 박스 번호(0~8, 왼쪽 위부터 오른쪽으로) */
export const boxOf = (cell: number): number => Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3)

/** 27개 유닛의 칸 목록 (행 → 열 → 박스 순) */
export const UNITS: readonly (readonly number[])[] = (() => {
  const units: number[][] = []
  for (let r = 0; r < 9; r++) units.push(Array.from({ length: 9 }, (_, c) => r * 9 + c))
  for (let c = 0; c < 9; c++) units.push(Array.from({ length: 9 }, (_, r) => r * 9 + c))
  for (let b = 0; b < 9; b++) {
    const r0 = Math.floor(b / 3) * 3
    const c0 = (b % 3) * 3
    units.push(Array.from({ length: 9 }, (_, k) => (r0 + Math.floor(k / 3)) * 9 + c0 + (k % 3)))
  }
  return units
})()

/** 유닛 종류별 index 범위 */
export const ROW_UNITS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const
export const COL_UNITS = [9, 10, 11, 12, 13, 14, 15, 16, 17] as const
export const BOX_UNITS = [18, 19, 20, 21, 22, 23, 24, 25, 26] as const

/** 칸이 속한 유닛 3개 [행, 열, 박스] */
export const CELL_UNITS: readonly (readonly [number, number, number])[] = Array.from(
  { length: 81 },
  (_, i) => [rowOf(i), 9 + colOf(i), 18 + boxOf(i)] as const,
)

/** 칸마다 피어(같은 행·열·박스의 다른 칸) 20개 */
export const PEERS: readonly (readonly number[])[] = Array.from({ length: 81 }, (_, i) => {
  const set = new Set<number>()
  for (const u of CELL_UNITS[i]) for (const c of UNITS[u]) if (c !== i) set.add(c)
  return [...set].sort((a, b) => a - b)
})

/** 두 칸이 서로 피어인지(같은 유닛을 공유하는지) */
export function sees(a: number, b: number): boolean {
  return a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b))
}

/** 숫자 d 의 비트 */
export const bit = (d: number): number => 1 << (d - 1)

/** 마스크의 켜진 비트 수 */
export function popcount(mask: number): number {
  let n = 0
  while (mask) {
    mask &= mask - 1
    n++
  }
  return n
}

/** 마스크에 포함된 숫자 목록 (오름차순) */
export function digitsOf(mask: number): number[] {
  const out: number[] = []
  for (let d = 1; d <= 9; d++) if (mask & bit(d)) out.push(d)
  return out
}

/** 칸 이름. 예: 20 → "R3C3" */
export function cellName(cell: number): string {
  return `R${rowOf(cell) + 1}C${colOf(cell) + 1}`
}

/** 유닛 이름. 예: 0 → "1행", 9 → "1열", 18 → "박스 1" */
export function unitName(unit: number): string {
  if (unit < 9) return `${unit + 1}행`
  if (unit < 18) return `${unit - 8}열`
  return `박스 ${unit - 17}`
}

/** 값과 후보를 함께 가진 풀이 중 상태 */
export interface Grid {
  /** 칸 값. 0 은 빈칸 */
  values: number[]
  /** 칸 후보 마스크. 값이 있는 칸은 0 */
  cands: number[]
}

/**
 * 81자 문자열을 값 배열로 바꾼다. 빈칸은 '.' 또는 '0'.
 * @throws 길이·문자가 잘못된 경우
 */
export function parseValues(text: string): number[] {
  const clean = text.replace(/\s/g, '')
  if (clean.length !== 81) throw new Error(`스도쿠 문자열은 81자여야 합니다 (현재 ${clean.length}자)`)
  return [...clean].map((ch) => {
    if (ch === '.' || ch === '0') return 0
    const d = Number(ch)
    if (!Number.isInteger(d) || d < 1 || d > 9) throw new Error(`잘못된 문자: ${ch}`)
    return d
  })
}

/** 값 배열을 81자 문자열로 바꾼다(빈칸 '.') */
export function formatValues(values: readonly number[]): string {
  return values.map((v) => (v === 0 ? '.' : String(v))).join('')
}

/**
 * 값 배열에서 그리드를 만들고 후보를 계산한다.
 * 같은 유닛에 같은 숫자가 있으면 후보 계산은 하되 결과가 모순일 수 있다(검사는 {@link findConflicts}).
 */
export function createGrid(values: readonly number[]): Grid {
  const grid: Grid = { values: [...values], cands: new Array<number>(81).fill(0) }
  for (let i = 0; i < 81; i++) {
    if (grid.values[i] !== 0) continue
    let mask = ALL_CANDIDATES
    for (const p of PEERS[i]) if (grid.values[p]) mask &= ~bit(grid.values[p])
    grid.cands[i] = mask
  }
  return grid
}

/** 그리드 깊은 복사 */
export function cloneGrid(grid: Grid): Grid {
  return { values: [...grid.values], cands: [...grid.cands] }
}

/** 칸에 숫자를 확정하고 피어 후보에서 그 숫자를 지운다. */
export function place(grid: Grid, cell: number, digit: number): void {
  grid.values[cell] = digit
  grid.cands[cell] = 0
  const b = bit(digit)
  for (const p of PEERS[cell]) grid.cands[p] &= ~b
}

/** 칸 후보에서 숫자를 지운다. */
export function eliminate(grid: Grid, cell: number, digit: number): void {
  grid.cands[cell] &= ~bit(digit)
}

/** 모든 칸이 채워졌는지 */
export function isFilled(grid: Grid): boolean {
  return grid.values.every((v) => v !== 0)
}

/**
 * 같은 유닛에 같은 숫자가 두 번 이상 있는 칸 목록.
 * @returns 충돌하는 칸 index (오름차순, 중복 없음)
 */
export function findConflicts(values: readonly number[]): number[] {
  const out = new Set<number>()
  for (const unit of UNITS) {
    const seen = new Map<number, number>()
    for (const c of unit) {
      const v = values[c]
      if (!v) continue
      const prev = seen.get(v)
      if (prev !== undefined) {
        out.add(prev)
        out.add(c)
      } else seen.set(v, c)
    }
  }
  return [...out].sort((a, b) => a - b)
}

/**
 * 유닛 안에서 숫자 d 가 후보로 남은 칸 목록.
 */
export function positionsInUnit(grid: Grid, unit: number, digit: number): number[] {
  const b = bit(digit)
  return UNITS[unit].filter((c) => grid.cands[c] & b)
}

/** 유닛에 숫자 d 가 이미 확정되어 있는지 */
export function unitHasValue(grid: Grid, unit: number, digit: number): boolean {
  return UNITS[unit].some((c) => grid.values[c] === digit)
}
