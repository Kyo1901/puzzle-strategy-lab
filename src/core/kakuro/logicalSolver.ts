/**
 * 가쿠로 논리 솔버: 기법 사다리 순서로 한 단계씩 적용 (plan.md 14.3).
 */
import type { Difficulty } from '../types'
import type { Board, KakuroTechniqueId } from './board'
import { applyStep, cloneGrid, createGrid, isFilled, type KGrid, type KStep } from './grid'
import { K_TECHNIQUE_BY_ID, K_TECHNIQUES } from './techniques'

/** 결과 */
export interface KLogicalResult {
  solved: boolean
  steps: KStep[]
  grid: KGrid
  /** 쓰인 기법 (사다리 순, 중복 없음) */
  techniques: KakuroTechniqueId[]
  /** 가장 어려운 기법의 난이도 (못 풀면 null) */
  difficulty: Difficulty | null
}

const ORDER: readonly Difficulty[] = ['easy', 'medium', 'hard', 'expert']

/** 다음 단계 (사다리 순 첫 기법)
 * @param maxLadder 이 사다리 단계까지만 쓴다 (생성기가 난이도별로 제한할 때)
 */
export function nextStep(board: Board, grid: KGrid, maxLadder = 5): KStep | null {
  for (const t of K_TECHNIQUES) {
    if (t.ladder > maxLadder) break
    const step = t.find(board, grid)
    if (step) return step
  }
  return null
}

/**
 * 끝까지 논리로 푼다.
 * @param board 판
 * @param start 시작 상태 또는 값 배열 (없으면 빈 판)
 * @param maxLadder 쓸 수 있는 최대 사다리 단계 (기본 5 = 전부)
 */
export function solveLogically(board: Board, start?: KGrid | readonly number[], maxLadder = 5): KLogicalResult {
  const grid = start && 'cands' in start ? cloneGrid(start) : createGrid(board, start as readonly number[] | undefined)
  const steps: KStep[] = []
  // 안전장치: 단계마다 최소 한 후보가 줄어드므로 81칸 × 9 를 넘을 수 없다
  for (let guard = 0; guard < 4000 && !isFilled(board, grid); guard++) {
    const step = nextStep(board, grid, maxLadder)
    if (!step) break
    applyStep(board, grid, step)
    steps.push(step)
  }
  const solved = isFilled(board, grid)
  const used = new Set(steps.map((s) => s.technique))
  const techniques = K_TECHNIQUES.filter((t) => used.has(t.id)).map((t) => t.id)
  const difficulty = solved
    ? techniques.reduce<Difficulty>((d, id) => (ORDER.indexOf(K_TECHNIQUE_BY_ID[id].difficulty) > ORDER.indexOf(d) ? K_TECHNIQUE_BY_ID[id].difficulty : d), 'easy')
    : null
  return { solved, steps, grid, techniques, difficulty }
}
