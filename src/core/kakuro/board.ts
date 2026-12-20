/**
 * 가쿠로 판 모델 (plan.md 14.2): 문제 토큰 파싱, 런 계산, 이름, 규칙 위반 검사.
 * 칸 index = 행 × 열 수 + 열 (흑칸 포함 전체 격자 기준).
 */
import type { Difficulty } from '../types'
import { maxSum, minSum } from './combos'

/** 기법 id (사다리 순) */
export type KakuroTechniqueId =
  | 'single'
  | 'uniqueCombo'
  | 'crossing'
  | 'comboElimination'
  | 'requiredDigit'
  | 'nakedSubset'
  | 'sumBounds'
  | 'regionSum'

/** 저장된 문제 */
export interface KakuroPuzzle {
  id: string
  /** [행 수, 열 수] */
  size: [number, number]
  /** 행 × 열 토큰. "#" 흑칸, "." 백칸, "아래합\\오른쪽합" 단서 (빈 쪽은 생략) */
  grid: string[][]
  /** 백칸만 행 우선으로 이은 정답 숫자열 */
  solution: string
  difficulty: Difficulty
  /** 논리 풀이에 쓰인 기법 (사다리 순) */
  techniques: KakuroTechniqueId[]
}

/** 런 하나 (단서 하나가 가리키는 이어진 백칸 줄) */
export interface Run {
  id: number
  dir: 'across' | 'down'
  /** 단서 칸 index */
  clue: number
  sum: number
  cells: number[]
}

/** 파싱된 판 */
export interface Board {
  rows: number
  cols: number
  /** 칸별 백칸 여부 */
  white: boolean[]
  /** 백칸 index 목록 (행 우선) */
  cells: number[]
  runs: Run[]
  /** 칸별 [가로 런 id, 세로 런 id] (백칸이 아니면 [-1, -1]) */
  runOf: [number, number][]
  /** 칸별 단서 [아래합, 오른쪽합] (0 = 없음) */
  clues: [number, number][]
}

/** 칸 이름 R3C5 (1부터) */
export function cellName(board: Pick<Board, 'cols'>, cell: number): string {
  return `R${Math.floor(cell / board.cols) + 1}C${(cell % board.cols) + 1}`
}

/** 런 이름: 단서 칸 + 방향 (예: R1C3↓ 합 16) */
export function runName(board: Pick<Board, 'cols'>, run: Run): string {
  return `${cellName(board, run.clue)}${run.dir === 'across' ? '→' : '↓'}`
}

/**
 * 토큰 하나를 단서로 읽는다.
 * @returns [아래합, 오른쪽합], 흑칸 "#" 은 [0, 0], 백칸이면 null
 */
function parseToken(token: string): [number, number] | null {
  if (token === '.') return null
  if (token === '#') return [0, 0]
  const m = /^(\d*)\\(\d*)$/.exec(token)
  if (!m) throw new Error(`알 수 없는 칸 표기: ${token}`)
  return [Number(m[1] || 0), Number(m[2] || 0)]
}

/**
 * 문제 격자를 판으로 만든다. 단서와 런이 맞지 않으면 예외.
 * @param grid 행 × 열 토큰
 */
export function parseBoard(grid: readonly (readonly string[])[]): Board {
  const rows = grid.length
  const cols = grid[0]?.length ?? 0
  const white: boolean[] = []
  const clues: [number, number][] = []
  for (const row of grid) {
    if (row.length !== cols) throw new Error('행 길이가 서로 다릅니다.')
    for (const token of row) {
      const clue = parseToken(token)
      white.push(clue === null)
      clues.push(clue ?? [0, 0])
    }
  }

  const runs: Run[] = []
  const runOf: [number, number][] = white.map(() => [-1, -1])
  for (let i = 0; i < rows * cols; i++) {
    if (white[i]) continue
    const [down, across] = clues[i]
    const r = Math.floor(i / cols)
    const c = i % cols
    // 오른쪽으로 이어진 백칸
    const acrossCells: number[] = []
    for (let cc = c + 1; cc < cols && white[r * cols + cc]; cc++) acrossCells.push(r * cols + cc)
    const downCells: number[] = []
    for (let rr = r + 1; rr < rows && white[rr * cols + c]; rr++) downCells.push(rr * cols + c)
    if ((across > 0) !== acrossCells.length > 0) throw new Error(`${cellName({ cols }, i)}: 오른쪽 단서와 런이 맞지 않습니다.`)
    if ((down > 0) !== downCells.length > 0) throw new Error(`${cellName({ cols }, i)}: 아래 단서와 런이 맞지 않습니다.`)
    for (const [dir, sum, cells] of [
      ['across', across, acrossCells],
      ['down', down, downCells],
    ] as const) {
      if (!cells.length) continue
      if (cells.length < 2 || cells.length > 9 || sum < minSum(cells.length) || sum > maxSum(cells.length))
        throw new Error(`${cellName({ cols }, i)}: 길이 ${cells.length}에 합 ${sum}은 불가능합니다 (런은 2~9칸).`)
      const run: Run = { id: runs.length, dir, clue: i, sum, cells: [...cells] }
      runs.push(run)
      for (const cell of cells) runOf[cell][dir === 'across' ? 0 : 1] = run.id
    }
  }
  const cells = white.flatMap((w, i) => (w ? [i] : []))
  for (const cell of cells)
    if (runOf[cell][0] < 0 || runOf[cell][1] < 0) throw new Error(`${cellName({ cols }, cell)}: 가로·세로 런에 모두 속해야 합니다.`)
  return { rows, cols, white, cells, runs, runOf, clues }
}

/**
 * 정답 문자열(백칸만) → 전체 격자 값 배열
 * @param board 판
 * @param solution 백칸 정답 숫자열
 */
export function solutionValues(board: Board, solution: string): number[] {
  const values = new Array<number>(board.rows * board.cols).fill(0)
  board.cells.forEach((cell, k) => (values[cell] = Number(solution[k])))
  return values
}

/** 전체 격자 값 배열 → 백칸만 이은 문자열 */
export function formatSolution(board: Board, values: readonly number[]): string {
  return board.cells.map((c) => String(values[c])).join('')
}

/**
 * 규칙 위반 칸: 런 안 중복, 다 찬 런의 합 불일치, 놓인 숫자만으로 이미 합을 넘김.
 * @param board 판
 * @param values 칸 값 (0 = 빈칸)
 * @returns 위반 칸 index (오름차순, 중복 없음)
 */
export function findConflicts(board: Board, values: readonly number[]): number[] {
  const bad = new Set<number>()
  for (const run of board.runs) {
    const filled = run.cells.filter((c) => values[c] > 0)
    // 중복
    for (const a of filled) if (filled.some((b) => b !== a && values[b] === values[a])) bad.add(a)
    const placed = filled.reduce((s, c) => s + values[c], 0)
    const empty = run.cells.length - filled.length
    // 남은 칸을 서로 다른 숫자로 채워 합을 맞출 수 없으면 위반 (다 찬 런의 합 불일치 포함)
    const tooBig = placed + (empty ? minSum(empty) : 0) > run.sum
    const tooSmall = empty === 0 && placed !== run.sum
    if (tooBig || tooSmall) filled.forEach((c) => bad.add(c))
  }
  return [...bad].sort((a, b) => a - b)
}
