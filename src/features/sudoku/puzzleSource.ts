/**
 * 퍼즐 공급자. Worker 가 있으면 Worker 로 생성하고, 없으면(테스트 환경 등) 사전 풀에서 꺼낸다.
 */
import { countSolutions } from '../../core/sudoku/bruteSolver'
import type { SudokuPuzzle } from '../../core/sudoku/generator'
import { formatValues, parseValues } from '../../core/sudoku/grid'
import { solveLogically } from '../../core/sudoku/logicalSolver'
import { TECHNIQUES, type TechniqueId } from '../../core/sudoku/techniques'
import type { Difficulty } from '../../core/types'
import { EXAMPLE_PUZZLES } from '../../data/sudoku-examples'
import type { SudokuWorkerRequest, SudokuWorkerResponse } from '../../workers/sudoku.worker'

let worker: Worker | null = null
let nextId = 1
const pending = new Map<number, (puzzle: SudokuPuzzle) => void>()

/** Worker 를 지연 생성한다(첫 요청 때 한 번). */
function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null
  if (!worker) {
    worker = new Worker(new URL('../../workers/sudoku.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<SudokuWorkerResponse>) => {
      pending.get(event.data.id)?.(event.data.puzzle)
      pending.delete(event.data.id)
    }
  }
  return worker
}

/**
 * 사전 풀에서 무작위 퍼즐을 꺼낸다.
 * @param random 0~1 난수 함수 (테스트에서 고정)
 */
export async function puzzleFromPool(difficulty: Difficulty, random: () => number = Math.random): Promise<SudokuPuzzle> {
  const { default: pool } = await import('../../data/sudoku-pool.json')
  const list = pool[difficulty] as SudokuPuzzle[]
  return list[Math.floor(random() * list.length)]
}

/** 난이도에 맞는 새 퍼즐을 요청한다. */
export function requestPuzzle(difficulty: Difficulty): Promise<SudokuPuzzle> {
  const w = getWorker()
  if (!w) return puzzleFromPool(difficulty)
  const id = nextId++
  return new Promise((resolve) => {
    pending.set(id, resolve)
    w.postMessage({ id, difficulty } satisfies SudokuWorkerRequest)
  })
}

/** 퍼즐에 쓰인 기법 중 사다리에서 가장 뒤(가장 어려운) 기법 */
export function hardestTechnique(puzzle: SudokuPuzzle): TechniqueId {
  const order = (t: TechniqueId) => TECHNIQUES.findIndex((x) => x.id === t)
  return puzzle.techniques.reduce((a, b) => (order(b) > order(a) ? b : a))
}

/**
 * 특정 기법을 연습할 퍼즐을 고른다 (학습 문서의 "이 기법이 필요한 문제 풀기").
 * 우선순위: ① 그 기법이 최고 기법인 퍼즐 ② 그 기법을 쓰는 퍼즐 ③ 해당 난이도의 아무 퍼즐.
 * 난이도별 풀과 드문 기법 보충 풀을 함께 찾는다.
 */
export async function puzzleForTechnique(
  technique: TechniqueId,
  random: () => number = Math.random,
): Promise<SudokuPuzzle> {
  const [{ default: pool }, { default: extra }] = await Promise.all([
    import('../../data/sudoku-pool.json'),
    import('../../data/sudoku-technique-pool.json'),
  ])
  const all = [...(Object.values(pool).flat() as SudokuPuzzle[]), ...(extra as SudokuPuzzle[])]
  const pick = (list: SudokuPuzzle[]) => list[Math.floor(random() * list.length)]

  const hardest = all.filter((p) => hardestTechnique(p) === technique)
  if (hardest.length) return pick(hardest)
  const using = all.filter((p) => p.techniques.includes(technique))
  if (using.length) return pick(using)
  return puzzleFromPool(TECHNIQUES.find((t) => t.id === technique)!.difficulty, random)
}

/**
 * 이름이 붙은 예제 퍼즐(가이드 판)을 SudokuPuzzle 로 만든다. 정답·기법은 엔진으로 계산.
 * @returns 없는 id 이거나 유일해가 아니면 null
 */
export function examplePuzzle(id: string): SudokuPuzzle | null {
  const example = EXAMPLE_PUZZLES[id]
  if (!example) return null
  const values = parseValues(example.givens)
  const { count, solution } = countSolutions(values, 2)
  const result = solveLogically(values)
  if (count !== 1 || !solution || !result.solved || !result.difficulty) return null
  return {
    givens: example.givens,
    solution: formatValues(solution),
    difficulty: result.difficulty,
    techniques: result.techniques,
    seed: 0,
  }
}
