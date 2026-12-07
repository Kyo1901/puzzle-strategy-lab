/**
 * 스도쿠 퍼즐 생성 Worker.
 * 생성(특히 hard)은 수백 ms~수 초가 걸릴 수 있어 메인 스레드 밖에서 실행한다.
 * 제한 시간 안에 못 만들면 사전 생성 풀에서 무작위로 꺼낸다.
 */
import { generatePuzzle, type SudokuPuzzle } from '../core/sudoku/generator'
import type { Difficulty } from '../core/types'

/** 요청 메시지 */
export interface SudokuWorkerRequest {
  id: number
  difficulty: Difficulty
}

/** 응답 메시지 */
export interface SudokuWorkerResponse {
  id: number
  puzzle: SudokuPuzzle
  /** 'generated' 실시간 생성, 'pool' 사전 풀 */
  source: 'generated' | 'pool'
}

/** 실시간 생성 제한 시간 */
const TIME_LIMIT_MS = 5000

self.onmessage = async (event: MessageEvent<SudokuWorkerRequest>) => {
  const { id, difficulty } = event.data
  const generated = generatePuzzle(difficulty, { maxAttempts: 100_000, timeLimitMs: TIME_LIMIT_MS })
  if (generated) {
    self.postMessage({ id, puzzle: generated, source: 'generated' } satisfies SudokuWorkerResponse)
    return
  }
  // 풀은 필요할 때만 불러온다(번들 분리)
  const { default: pool } = await import('../data/sudoku-pool.json')
  const list = pool[difficulty] as SudokuPuzzle[]
  const puzzle = list[Math.floor(Math.random() * list.length)]
  self.postMessage({ id, puzzle, source: 'pool' } satisfies SudokuWorkerResponse)
}
