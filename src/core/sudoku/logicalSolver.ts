import type { Difficulty } from '../types'
import { cloneGrid, createGrid, eliminate, isFilled, place, type Grid } from './grid'
import { TECHNIQUES, TECHNIQUE_BY_ID, type Step, type TechniqueId } from './techniques'

/** 난이도 순서 (비교용) */
const DIFFICULTY_RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2, expert: 3 }

/** a 가 b 보다 어려운지 */
export function harder(a: Difficulty, b: Difficulty): boolean {
  return DIFFICULTY_RANK[a] > DIFFICULTY_RANK[b]
}

/** 논리 풀이 결과 */
export interface LogicalResult {
  /** 구현된 기법만으로 끝까지 풀렸는지 */
  solved: boolean
  /** 적용한 단계 순서 */
  steps: Step[]
  /** 풀이 후(또는 막힌 시점의) 그리드 */
  grid: Grid
  /** 사용한 기법 중 가장 어려운 난이도. 못 풀었으면 null */
  difficulty: Difficulty | null
  /** 사용한 기법 id (중복 없음, 사다리 순) */
  techniques: TechniqueId[]
}

/** 단계를 그리드에 적용한다. */
export function applyStep(grid: Grid, step: Step): void {
  for (const { cell, digit } of step.placements) place(grid, cell, digit)
  for (const { cell, digit } of step.eliminations) eliminate(grid, cell, digit)
}

/** 현재 그리드에서 사다리 순서로 첫 번째로 적용 가능한 단계를 찾는다. */
export function nextStep(grid: Grid, maxDifficulty: Difficulty = 'expert'): Step | null {
  for (const t of TECHNIQUES) {
    if (harder(t.difficulty, maxDifficulty)) continue
    const step = t.find(grid)
    if (step) return step
  }
  return null
}

/**
 * 사람의 풀이 순서(가이드 사다리)대로 푼다.
 * @param input 값 배열(빈칸 0) 또는 후보가 이미 있는 그리드
 * @param maxDifficulty 이 난이도보다 어려운 기법은 쓰지 않는다
 */
export function solveLogically(input: readonly number[] | Grid, maxDifficulty: Difficulty = 'expert'): LogicalResult {
  const grid = Array.isArray(input) ? createGrid(input) : cloneGrid(input as Grid)
  const steps: Step[] = []
  while (!isFilled(grid)) {
    const step = nextStep(grid, maxDifficulty)
    if (!step) break
    applyStep(grid, step)
    steps.push(step)
  }
  const solved = isFilled(grid)
  const used = new Set(steps.map((s) => s.technique))
  const techniques = TECHNIQUES.filter((t) => used.has(t.id)).map((t) => t.id)
  let difficulty: Difficulty | null = null
  if (solved) {
    difficulty = 'easy'
    for (const id of techniques) {
      const d = TECHNIQUE_BY_ID[id].difficulty
      if (harder(d, difficulty)) difficulty = d
    }
  }
  return { solved, steps, grid, difficulty, techniques }
}
