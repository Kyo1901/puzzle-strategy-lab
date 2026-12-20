/**
 * 풀이 재생기 데이터 (plan.md 13.3): 퍼즐 하나를 논리 풀이로 끝까지 풀며 단계마다 판 상태를 남긴다.
 */
import { applyStep, solveLogically } from '../../../core/sudoku/logicalSolver'
import { cloneGrid, createGrid, type Grid } from '../../../core/sudoku/grid'
import type { Step, TechniqueId } from '../../../core/sudoku/techniques'

/** 재생 데이터 */
export interface Replay {
  /** 처음 주어진 칸 (true = 문제 숫자) */
  givens: boolean[]
  /** 적용 순서대로의 단계 */
  steps: Step[]
  /** grids[k] = k 번째 단계를 적용하기 **전** 판. 마지막(grids[steps.length])은 다 푼 판 */
  grids: Grid[]
  /** 구현된 기법만으로 끝까지 풀렸는가 */
  solved: boolean
}

/** 싱글 기법 (재생기에서 "다음 고급 기법"으로 건너뛸 때 제외) */
export const SINGLES: readonly TechniqueId[] = ['hiddenSingle', 'nakedSingle']

/**
 * 퍼즐을 풀어 단계별 판 상태를 만든다. 판 상태는 앞 단계에서 이어 계산한다(81칸 × 단계 수라 메모리 부담 없음).
 * @param values 문제 (빈칸 0)
 */
export function buildReplay(values: readonly number[]): Replay {
  const { steps, solved } = solveLogically(values)
  const grids: Grid[] = []
  let grid = createGrid(values)
  for (const step of steps) {
    grids.push(grid)
    grid = cloneGrid(grid)
    applyStep(grid, step)
  }
  grids.push(grid)
  return { givens: values.map((v) => v !== 0), steps, grids, solved }
}

/**
 * 기법별 첫 등장 단계와 횟수 (등장 순서대로)
 * @param steps 단계 목록
 */
export function techniqueIndex(steps: readonly Step[]): { id: TechniqueId; first: number; count: number }[] {
  const map = new Map<TechniqueId, { id: TechniqueId; first: number; count: number }>()
  steps.forEach((s, i) => {
    const e = map.get(s.technique)
    if (e) e.count += 1
    else map.set(s.technique, { id: s.technique, first: i, count: 1 })
  })
  return [...map.values()]
}

/**
 * from 다음에 오는 싱글이 아닌 단계 (없으면 마지막 화면)
 * @param steps 단계 목록
 * @param from 현재 단계
 */
export function nextAdvanced(steps: readonly Step[], from: number): number {
  for (let i = from + 1; i < steps.length; i++) if (!SINGLES.includes(steps[i].technique)) return i
  return steps.length
}
