/**
 * PC 대전 결과 기록 (plan.md 12.2): 대국 화면과 기록 대시보드가 함께 쓰는 타입·저장 함수.
 * 대시보드가 EngineGame 컴포넌트 파일에 의존하지 않도록 분리했다.
 */
import type { Difficulty } from '../../../core/types'
import { loadValue, saveValue } from '../../../lib/storage'
import type { Side } from './gameState'

/** 끝난 대국 하나의 기록 */
export interface GameResult {
  difficulty: Difficulty
  /** 사용자가 둔 색 */
  color: Side
  result: 'win' | 'loss' | 'draw'
  /** 전체 수(ply) */
  moves: number
  /** 종료 시각 (epoch ms) */
  finishedAt: number
}

/** 저장 키 (storage 가 value: 접두사를 붙인다) */
export const RESULTS_KEY = 'chess:game-results'

/** 저장된 대국 결과 전체 (오래된 순) */
export async function loadGameResults(): Promise<GameResult[]> {
  return (await loadValue<GameResult[]>(RESULTS_KEY)) ?? []
}

/**
 * 대국 결과 하나를 끝에 추가한다.
 * @param result 끝난 대국 기록
 */
export async function appendGameResult(result: GameResult): Promise<void> {
  await saveValue(RESULTS_KEY, [...(await loadGameResults()), result])
}
