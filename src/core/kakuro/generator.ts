/**
 * 가쿠로 문제 생성 (plan.md 14.4) — 오프라인 스크립트에서 쓴다.
 * ① 180° 대칭 흑칸 모양 → ② 런 중복 없이 숫자 채우기 → ③ 단서 계산 → ④ 유일해 검사 → ⑤ 논리 풀이로 등급.
 */
import { createRandom, shuffle } from '../sudoku/random'
import type { Difficulty } from '../types'
import { formatSolution, parseBoard, type Board, type KakuroPuzzle } from './board'
import { countSolutions } from './bruteSolver'
import { popcount } from './combos'
import { solveLogically } from './logicalSolver'

/** 모양 옵션 */
export interface ShapeOptions {
  rows: number
  cols: number
  /** 안쪽 칸 중 흑칸 비율 목표 (0~1) */
  blackRatio: number
}

/**
 * 흑칸(true)/백칸(false) 모양을 만든다. 첫 행·첫 열은 단서 자리라 흑칸.
 * 모든 백칸은 가로·세로 런 길이가 2~9 이고, 백칸끼리 하나로 이어져야 한다.
 * @returns 조건을 못 맞추면 null
 */
export function makeShape(opt: ShapeOptions, random: () => number): boolean[] | null {
  const { rows, cols } = opt
  const black = new Array<boolean>(rows * cols).fill(false)
  const set = (r: number, c: number) => {
    // 180° 대칭으로 함께 칠한다 (첫 행·열의 대칭점은 마지막 행·열이므로 안쪽만 대칭)
    black[r * cols + c] = true
    const rr = rows - r
    const cc = cols - c
    if (r > 0 && c > 0 && rr > 0 && rr < rows && cc > 0 && cc < cols) black[rr * cols + cc] = true
  }
  for (let r = 0; r < rows; r++) set(r, 0)
  for (let c = 0; c < cols; c++) set(0, c)
  // 안쪽에 무작위 흑칸
  const inner = (rows - 1) * (cols - 1)
  let target = Math.round(inner * opt.blackRatio)
  while (target > 0) {
    const r = 1 + Math.floor(random() * (rows - 1))
    const c = 1 + Math.floor(random() * (cols - 1))
    if (black[r * cols + c]) continue
    set(r, c)
    target -= 2
  }
  // 길이 1 런이나 9 초과 런이 없어질 때까지 고친다
  for (let pass = 0; pass < 50; pass++) {
    let changed = false
    for (let r = 1; r < rows; r++)
      for (let c = 1; c < cols; c++) {
        if (black[r * cols + c]) continue
        const lenH = runLength(black, rows, cols, r, c, 0, 1)
        const lenV = runLength(black, rows, cols, r, c, 1, 0)
        if (lenH < 2 || lenV < 2) {
          set(r, c)
          changed = true
        } else if (lenH > 9 || lenV > 9) {
          // 긴 런 가운데를 끊는다
          set(r, c)
          changed = true
        }
      }
    if (!changed) break
  }
  const whites = black.flatMap((b, i) => (b ? [] : [i]))
  if (whites.length < inner * 0.45) return null
  if (!connected(black, rows, cols, whites)) return null
  // 최종 확인
  for (const i of whites) {
    const r = Math.floor(i / cols)
    const c = i % cols
    const h = runLength(black, rows, cols, r, c, 0, 1)
    const v = runLength(black, rows, cols, r, c, 1, 0)
    if (h < 2 || v < 2 || h > 9 || v > 9) return null
  }
  return black
}

/** (r,c) 를 지나는 (dr,dc) 방향 런 길이 */
function runLength(black: boolean[], rows: number, cols: number, r: number, c: number, dr: number, dc: number): number {
  let n = 1
  for (let rr = r - dr, cc = c - dc; rr >= 0 && cc >= 0 && !black[rr * cols + cc]; rr -= dr, cc -= dc) n++
  for (let rr = r + dr, cc = c + dc; rr < rows && cc < cols && !black[rr * cols + cc]; rr += dr, cc += dc) n++
  return n
}

/** 백칸이 상하좌우로 하나로 이어졌는가 */
function connected(black: boolean[], rows: number, cols: number, whites: number[]): boolean {
  const seen = new Set<number>([whites[0]])
  const stack = [whites[0]]
  while (stack.length) {
    const i = stack.pop()!
    const r = Math.floor(i / cols)
    const c = i % cols
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ]) {
      const j = nr * cols + nc
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || black[j] || seen.has(j)) continue
      seen.add(j)
      stack.push(j)
    }
  }
  return seen.size === whites.length
}

/** 모양 + 값 → 문제 토큰 */
export function toTokens(black: boolean[], values: readonly number[], rows: number, cols: number): string[][] {
  const grid: string[][] = []
  for (let r = 0; r < rows; r++) {
    const row: string[] = []
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c
      if (!black[i]) {
        row.push('.')
        continue
      }
      let across = 0
      for (let cc = c + 1; cc < cols && !black[r * cols + cc]; cc++) across += values[r * cols + cc]
      let down = 0
      for (let rr = r + 1; rr < rows && !black[rr * cols + c]; rr++) down += values[rr * cols + c]
      row.push(across || down ? `${down || ''}\\${across || ''}` : '#')
    }
    grid.push(row)
  }
  return grid
}

/** 생성 결과 */
export interface GenerateResult {
  puzzle: KakuroPuzzle | null
  /** 시도한 채우기 수 */
  attempts: number
}

/**
 * 목표 난이도의 문제 하나를 만든다.
 * @param difficulty 목표 난이도
 * @param shape 모양 옵션
 * @param seed 시드
 * @param maxAttempts 채우기 시도 상한
 */
export function generateKakuro(difficulty: Difficulty, shape: ShapeOptions, seed: number, maxAttempts = 200): GenerateResult {
  const random = createRandom(seed)
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const black = makeShape(shape, random)
    if (!black) continue
    // 빈 판(단서 없이)에서 무작위 순서로 채우기: 임시 단서 없이 런 중복만 지키는 채우기
    const values = randomFill(black, shape.rows, shape.cols, random)
    if (!values) continue
    const fixed = refineFill(black, values, shape.rows, shape.cols, LADDER_OF[difficulty], random)
    if (!fixed) continue
    const { tokens, board } = fixed
    // 등급은 전체 사다리로 다시 매긴다 (목표보다 쉬우면 버림)
    const logical = solveLogically(board)
    if (!logical.solved || logical.difficulty !== difficulty) continue
    if (countSolutions(board, undefined, 2).count !== 1) throw new Error(`논리 풀이는 됐지만 유일해가 아님: ${difficulty}-${seed}`)
    return {
      attempts: attempt,
      puzzle: {
        id: `${difficulty}-${seed}`,
        size: [shape.rows, shape.cols],
        grid: tokens,
        solution: formatSolution(board, values),
        difficulty,
        techniques: logical.techniques,
      },
    }
  }
  return { puzzle: null, attempts: maxAttempts }
}

/** 난이도 → 쓸 수 있는 최대 사다리 단계 */
export const LADDER_OF: Readonly<Record<Difficulty, number>> = { easy: 2, medium: 3, hard: 4, expert: 5 }

/** 언덕 오르기 반복 상한 */
const REFINE_LIMIT = 400

/** 논리 풀이 진척 점수: 확정 칸이 많을수록, 남은 후보가 적을수록 높다 */
function progress(board: Board, maxLadder: number): { score: number; solved: boolean; open: number[] } {
  const { grid, solved } = solveLogically(board, undefined, maxLadder)
  const open = board.cells.filter((c) => !grid.values[c])
  const remaining = open.reduce((n, c) => n + popcount(grid.cands[c]), 0)
  return { score: (board.cells.length - open.length) * 10 - remaining, solved, open }
}

/**
 * 채운 값을 조금씩 바꿔 목표 사다리 단계에 꼭 맞게 만든다 (언덕 오르기 2단계).
 * ① 무작위로 채운 판은 거의 항상 해가 여럿이다. maxLadder 이하 기법으로 못 푼 칸 하나를 다른 숫자로 바꾸고
 *    단서를 다시 계산해, 진척 점수가 떨어지지 않으면 받아들인다 → 끝까지 풀리면 유일해 (기법이 건전하므로).
 * ② 한 단계 낮은 기법(maxLadder-1)만으로도 풀리면 목표보다 쉽다. 풀림을 유지하면서
 *    낮은 단계의 진척 점수가 오르지 않는 변경만 받아들여, 낮은 단계로는 막히게 만든다.
 * @returns 목표 단계에 맞는 토큰·판, 상한 안에 못 만들면 null
 */
export function refineFill(
  black: boolean[],
  values: number[],
  rows: number,
  cols: number,
  maxLadder: number,
  random: () => number,
  limit = REFINE_LIMIT,
): { tokens: string[][]; board: Board } | null {
  const lower = maxLadder <= 2 ? 0 : maxLadder - 1 // easy(1~2단계)는 하한 없음
  let tokens = toTokens(black, values, rows, cols)
  let board = parseBoard(tokens)
  let current = progress(board, maxLadder)
  let easier = current.solved && lower ? progress(board, lower) : null
  for (let round = 0; round < limit; round++) {
    if (current.solved && !easier?.solved) return { tokens, board }
    // ①단계: 못 푼 칸, ②단계: 낮은 단계에서 못 푼 칸 주변이 아니라 아무 칸 (풀린 칸을 흔들어 지름길을 없앤다)
    const pool = current.solved ? board.cells : current.open
    const cell = pool[Math.floor(random() * pool.length)]
    const used = usedMask(black, values, rows, cols, cell)
    const options = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== values[cell] && !(used & (1 << d)))
    if (!options.length) continue
    // 극단값(1·2·8·9)을 더 자주 골라 조합이 좁은 런이 생기게 한다
    const weighted = options.flatMap((d) => (d <= 2 || d >= 8 ? [d, d] : [d]))
    const before = values[cell]
    values[cell] = weighted[Math.floor(random() * weighted.length)]
    const nextTokens = toTokens(black, values, rows, cols)
    const nextBoard = parseBoard(nextTokens)
    const next = progress(nextBoard, maxLadder)
    let accept: boolean
    let nextEasier: typeof easier = null
    if (!current.solved) accept = next.score >= current.score
    else if (!next.solved) accept = false
    else {
      nextEasier = progress(nextBoard, lower)
      accept = nextEasier.score <= easier!.score
    }
    if (accept) {
      tokens = nextTokens
      board = nextBoard
      current = next
      easier = next.solved && lower ? (nextEasier ?? progress(nextBoard, lower)) : null
    } else values[cell] = before
  }
  return current.solved && !easier?.solved ? { tokens, board } : null
}

/** cell 이 속한 가로·세로 런에서 (자기 자신 제외) 쓰인 숫자 마스크 (1 << d) */
function usedMask(black: boolean[], values: readonly number[], rows: number, cols: number, i: number): number {
  let mask = 0
  const r = Math.floor(i / cols)
  const c = i % cols
  for (let cc = c - 1; cc >= 0 && !black[r * cols + cc]; cc--) mask |= 1 << values[r * cols + cc]
  for (let cc = c + 1; cc < cols && !black[r * cols + cc]; cc++) mask |= 1 << values[r * cols + cc]
  for (let rr = r - 1; rr >= 0 && !black[rr * cols + c]; rr--) mask |= 1 << values[rr * cols + c]
  for (let rr = r + 1; rr < rows && !black[rr * cols + c]; rr++) mask |= 1 << values[rr * cols + c]
  return mask
}

/** 런 안 중복 없이 1~9 를 무작위로 채운다 (백트래킹) */
function randomFill(black: boolean[], rows: number, cols: number, random: () => number): number[] | null {
  const values = new Array<number>(rows * cols).fill(0)
  const whites = black.flatMap((b, i) => (b ? [] : [i]))
  let budget = 20000
  const used = (i: number): number => usedMask(black, values, rows, cols, i)
  const go = (k: number): boolean => {
    if (k === whites.length) return true
    if (--budget < 0) return false
    const i = whites[k]
    const mask = used(i)
    for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random)) {
      if (mask & (1 << d)) continue
      values[i] = d
      if (go(k + 1)) return true
      values[i] = 0
    }
    return false
  }
  return go(0) ? values : null
}
