/**
 * 가쿠로 풀이 상태 (값 + 후보 마스크)와 런 계산 도우미. 솔버·기법·힌트가 함께 쓴다.
 */
import type { Board, KakuroTechniqueId, Run } from './board'
import { ALL, bit, combosFor, popcount } from './combos'

/** 풀이 중 상태. 배열 길이 = 행 × 열 (흑칸은 0) */
export interface KGrid {
  values: number[]
  cands: number[]
}

/** 칸 + 숫자 */
export interface CellDigit {
  cell: number
  digit: number
}

/** 기법 한 번 적용 결과 */
export interface KStep {
  technique: KakuroTechniqueId
  placements: CellDigit[]
  eliminations: CellDigit[]
  /** 근거 칸·후보 */
  evidence: { cell: number; digits: number[] }[]
  /** 관련 런 id */
  runs: number[]
  /** 영역 합에서 칠할 칸 */
  region: number[]
  /** 사람이 읽는 설명 */
  description: string
}

/**
 * 값 배열로 풀이 상태를 만든다. 빈 백칸의 후보 = 1~9 에서 같은 런에 이미 놓인 숫자 제외.
 * @param board 판
 * @param values 칸 값 (없으면 모두 빈칸)
 */
export function createGrid(board: Board, values?: readonly number[]): KGrid {
  const grid: KGrid = { values: values ? [...values] : new Array<number>(board.rows * board.cols).fill(0), cands: new Array<number>(board.rows * board.cols).fill(0) }
  for (const cell of board.cells) {
    if (grid.values[cell]) continue
    let mask = ALL
    for (const id of board.runOf[cell]) for (const c of board.runs[id].cells) if (grid.values[c]) mask &= ~bit(grid.values[c])
    grid.cands[cell] = mask
  }
  return grid
}

/** 상태 복사 */
export function cloneGrid(grid: KGrid): KGrid {
  return { values: [...grid.values], cands: [...grid.cands] }
}

/** 칸에 숫자를 놓고, 두 런의 다른 칸 후보에서 그 숫자를 지운다 */
export function place(board: Board, grid: KGrid, cell: number, digit: number): void {
  grid.values[cell] = digit
  grid.cands[cell] = 0
  for (const id of board.runOf[cell]) for (const c of board.runs[id].cells) grid.cands[c] &= ~bit(digit)
}

/** 후보 하나 지우기 */
export function eliminate(grid: KGrid, cell: number, digit: number): void {
  grid.cands[cell] &= ~bit(digit)
}

/** 단계 적용 */
export function applyStep(board: Board, grid: KGrid, step: KStep): void {
  for (const { cell, digit } of step.placements) place(board, grid, cell, digit)
  for (const { cell, digit } of step.eliminations) eliminate(grid, cell, digit)
}

/** 모든 백칸이 찼는가 */
export function isFilled(board: Board, grid: KGrid): boolean {
  return board.cells.every((c) => grid.values[c] > 0)
}

/** 런의 현재 상태 */
export interface RunState {
  /** 빈칸 */
  empty: number[]
  /** 놓인 숫자 마스크 */
  placed: number
  /** 남은 합 (합 − 놓인 숫자 합) */
  remain: number
  /** 남은 칸에 들어갈 수 있는 조합 (놓인 숫자와 겹치지 않는 것) */
  combos: number[]
}

/** 런의 빈칸·놓인 숫자·남은 합·가능한 조합 */
export function runState(grid: KGrid, run: Run): RunState {
  const empty: number[] = []
  let placed = 0
  let sum = 0
  for (const c of run.cells) {
    if (grid.values[c]) {
      placed |= bit(grid.values[c])
      sum += grid.values[c]
    } else empty.push(c)
  }
  const remain = run.sum - sum
  const combos = empty.length ? combosFor(empty.length, remain).filter((m) => !(m & placed)) : []
  return { empty, placed, remain, combos }
}

/**
 * 조합의 숫자를 빈칸에 하나씩 배정할 수 있는가 (칸 후보 기준, 이분 매칭)
 * @param cells 빈칸
 * @param cands 칸별 후보 (cells 와 같은 순서)
 * @param combo 조합 마스크 (popcount = cells.length)
 */
export function comboFits(cands: readonly number[], combo: number): boolean {
  // 후보가 적은 칸부터 배정하는 백트래킹 (칸 ≤ 9 라 충분히 빠름)
  const order = cands.map((m, i) => ({ m: m & combo, i })).sort((a, b) => popcount(a.m) - popcount(b.m))
  const go = (k: number, used: number): boolean => {
    if (k === order.length) return true
    for (let m = order[k].m & ~used; m; m &= m - 1) {
      const low = m & -m
      if (go(k + 1, used | low)) return true
    }
    return false
  }
  return go(0, 0)
}
