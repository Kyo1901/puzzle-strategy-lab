/**
 * 가쿠로 학습용 풀이 기록: 문제 하나를 논리 솔버로 끝까지 풀며 단계마다 판 상태를 남긴다.
 * 예제 판(KakuroExample)과 풀이 재생기(KakuroReplay)가 함께 쓴다.
 */
import type { Board, KakuroPuzzle, KakuroTechniqueId } from '../../../core/kakuro/board'
import { applyStep, cloneGrid, createGrid, type KGrid, type KStep } from '../../../core/kakuro/grid'
import { nextStep } from '../../../core/kakuro/logicalSolver'
import { boardOf } from '../../../core/kakuro/module'
import { bit } from '../../../core/kakuro/combos'

/** 풀이 기록 */
export interface Trace {
  board: Board
  steps: KStep[]
  /** grids[k] = k 번째 단계를 적용하기 **전** 판. 마지막은 다 푼 판 */
  grids: KGrid[]
  solved: boolean
}

const cache = new Map<string, Trace>()

/**
 * 문제를 풀어 단계별 판 상태를 만든다 (문제 id 로 캐시).
 * @param puzzle 문제
 */
export function traceSolve(puzzle: KakuroPuzzle): Trace {
  const hit = cache.get(puzzle.id)
  if (hit) return hit
  const { board } = boardOf(puzzle)
  const steps: KStep[] = []
  const grids: KGrid[] = []
  let grid = createGrid(board)
  for (let guard = 0; guard < 4000; guard++) {
    const step = nextStep(board, grid)
    if (!step) break
    steps.push(step)
    grids.push(grid)
    grid = cloneGrid(grid)
    applyStep(board, grid, step)
  }
  grids.push(grid)
  const trace = { board, steps, grids, solved: board.cells.every((c) => grid.values[c] > 0) }
  cache.set(puzzle.id, trace)
  return trace
}

/** 보일 범위 [시작, 끝] (0부터, 끝 포함) */
export interface Crop {
  r: [number, number]
  c: [number, number]
}

/** 단계에 관련된 칸 (런 단서·칸, 확정·제거·근거 칸, 영역) */
export function stepCells(board: Board, step: KStep): number[] {
  return [
    ...step.runs.flatMap((id) => [board.runs[id].clue, ...board.runs[id].cells]),
    ...step.placements.map((p) => p.cell),
    ...step.eliminations.map((e) => e.cell),
    ...step.evidence.map((e) => e.cell),
    ...step.region,
  ]
}

/**
 * 단계 주변만 잘라낸 범위 (관련 칸의 테두리 + 한 칸 여유)
 * @param board 판
 * @param step 단계
 */
export function cropFor(board: Board, step: KStep): Crop {
  const cells = stepCells(board, step)
  const rs = cells.map((c) => Math.floor(c / board.cols))
  const cs = cells.map((c) => c % board.cols)
  return {
    r: [Math.max(0, Math.min(...rs) - 1), Math.min(board.rows - 1, Math.max(...rs) + 1)],
    c: [Math.max(0, Math.min(...cs) - 1), Math.min(board.cols - 1, Math.max(...cs) + 1)],
  }
}

/** 기법별 첫 등장 단계와 횟수 (등장 순서대로) */
export function techniqueIndex(steps: readonly KStep[]): { id: KakuroTechniqueId; first: number; count: number }[] {
  const map = new Map<KakuroTechniqueId, { id: KakuroTechniqueId; first: number; count: number }>()
  steps.forEach((s, i) => {
    const e = map.get(s.technique)
    if (e) e.count += 1
    else map.set(s.technique, { id: s.technique, first: i, count: 1 })
  })
  return [...map.values()]
}

/** 1단계 기법 (재생기에서 "다음 고급 기법"으로 건너뛸 때 제외) */
export const BASIC: readonly KakuroTechniqueId[] = ['single', 'uniqueCombo']

/** from 다음에 오는 1단계가 아닌 단계 (없으면 마지막 화면) */
export function nextAdvanced(steps: readonly KStep[], from: number): number {
  for (let i = from + 1; i < steps.length; i++) if (!BASIC.includes(steps[i].technique)) return i
  return steps.length
}

/** (칸, 숫자) 목록 → 칸별 마스크 Map */
export function maskMap(list: readonly { cell: number; digit: number }[]): Map<number, number> {
  const m = new Map<number, number>()
  for (const { cell, digit } of list) m.set(cell, (m.get(cell) ?? 0) | bit(digit))
  return m
}
