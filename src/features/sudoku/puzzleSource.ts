/**
 * 퍼즐 공급자. Worker 가 있으면 Worker 로 생성하고, 없으면(테스트 환경 등) 사전 풀에서 꺼낸다.
 */
import type { SudokuPuzzle } from '../../core/sudoku/generator'
import type { Difficulty } from '../../core/types'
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
