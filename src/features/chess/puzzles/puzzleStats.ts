/**
 * 퍼즐 트레이너 기록: 테마별 시도·정답·연속 정답 (Phase 4 대시보드 데이터).
 * "정답" = 정답 보기 없이, 틀린 수 없이 푼 경우 (힌트는 허용).
 * 누계(puzzle-stats)와 별도로, 추이·난이도별 정답률용 시도 로그(puzzle-log)를 쌓는다 (plan.md 12.2).
 */
import type { PuzzleTheme } from '../../../core/chess/puzzleData'
import type { Difficulty } from '../../../core/types'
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

/** 퍼즐 한 문제 시도 기록 */
export interface PuzzleAttempt {
  /** Lichess 퍼즐 id */
  id: string
  theme: PuzzleTheme
  difficulty: Difficulty
  /** 실수 없이 정답 ({@link isClean} 기준) */
  clean: boolean
  /** 쓴 힌트 단계 수 */
  hints: number
  /** 시도 시각 (epoch ms) */
  at: number
}

const KEY = 'chess:puzzle-stats'
/** 시도 로그 저장 키 */
export const LOG_KEY = 'chess:puzzle-log'
/** 시도 로그 최대 건수. 넘으면 오래된 것부터 버린다 (누계는 계속 유지) */
export const LOG_LIMIT = 1000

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

/** 저장된 시도 로그 (오래된 순) */
export async function loadPuzzleLog(): Promise<PuzzleAttempt[]> {
  return (await loadValue<PuzzleAttempt[]>(LOG_KEY)) ?? []
}

/**
 * 로그 끝에 시도를 붙이고 상한을 넘으면 앞에서 잘라낸다 (순수 함수).
 * @returns 새 로그
 */
export function appendAttempt(log: PuzzleAttempt[], attempt: PuzzleAttempt, limit = LOG_LIMIT): PuzzleAttempt[] {
  const next = [...log, attempt]
  return next.length > limit ? next.slice(next.length - limit) : next
}

/**
 * 결과를 누계에 더하고 시도 로그에도 남긴 뒤 새 누계를 돌려준다.
 * @param theme 퍼즐 테마
 * @param outcome 풀이 결과
 * @param meta 퍼즐 id·난이도 (로그용)
 */
export async function recordOutcome(
  theme: PuzzleTheme,
  outcome: PuzzleOutcome,
  meta: { id: string; difficulty: Difficulty },
): Promise<PuzzleStats> {
  const next = applyOutcome(await loadPuzzleStats(), theme, outcome)
  const attempt: PuzzleAttempt = { ...meta, theme, clean: isClean(outcome), hints: outcome.hints, at: Date.now() }
  await Promise.all([saveValue(KEY, next), saveValue(LOG_KEY, appendAttempt(await loadPuzzleLog(), attempt))])
  return next
}
