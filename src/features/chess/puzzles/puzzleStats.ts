/**
 * 퍼즐 트레이너 기록: 테마별 시도·정답·연속 정답 (Phase 4 대시보드 데이터).
 * "정답" = 정답 보기 없이, 틀린 수 없이 푼 경우 (힌트는 허용).
 */
import type { PuzzleTheme } from '../../../core/chess/puzzleData'
import { loadValue, saveValue } from '../../../lib/storage'
import type { PuzzleOutcome } from '../learn/ChessPuzzle'

/** 테마 하나의 기록 */
export interface ThemeStats {
  attempts: number
  solved: number
  streak: number
  bestStreak: number
}

export type PuzzleStats = Partial<Record<PuzzleTheme, ThemeStats>>

const KEY = 'chess:puzzle-stats'

/** 저장된 기록 전체 */
export async function loadPuzzleStats(): Promise<PuzzleStats> {
  return (await loadValue<PuzzleStats>(KEY)) ?? {}
}

/** 한 문제의 결과가 정답으로 인정되는가 */
export function isClean(outcome: PuzzleOutcome): boolean {
  return outcome.solved && outcome.mistakes === 0
}

/**
 * 기록에 결과 하나를 더한다 (순수 함수).
 * @returns 새 기록
 */
export function applyOutcome(stats: PuzzleStats, theme: PuzzleTheme, outcome: PuzzleOutcome): PuzzleStats {
  const prev = stats[theme] ?? { attempts: 0, solved: 0, streak: 0, bestStreak: 0 }
  const clean = isClean(outcome)
  const streak = clean ? prev.streak + 1 : 0
  return {
    ...stats,
    [theme]: {
      attempts: prev.attempts + 1,
      solved: prev.solved + (clean ? 1 : 0),
      streak,
      bestStreak: Math.max(prev.bestStreak, streak),
    },
  }
}

/** 결과를 더해 저장하고 새 기록을 돌려준다 */
export async function recordOutcome(theme: PuzzleTheme, outcome: PuzzleOutcome): Promise<PuzzleStats> {
  const next = applyOutcome(await loadPuzzleStats(), theme, outcome)
  await saveValue(KEY, next)
  return next
}
