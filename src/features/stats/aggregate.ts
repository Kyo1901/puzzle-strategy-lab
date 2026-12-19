/**
 * 기록 대시보드 집계 (plan.md 12.3).
 * 저장소에서 읽은 기록을 화면용 요약으로 바꾸는 순수 함수만 둔다 (IndexedDB·React 에 의존하지 않음).
 */
import { PUZZLE_THEMES, THEME_IDS, type PuzzleTheme } from '../../core/chess/puzzleData'
import { TECHNIQUES, type TechniqueId } from '../../core/sudoku/techniques'
import { DIFFICULTIES, type Difficulty } from '../../core/types'
import type { SolveRecord } from '../../lib/storage'
import type { GameResult } from '../chess/play/gameResults'
import type { PuzzleAttempt, PuzzleStats } from '../chess/puzzles/puzzleStats'

/** 스도쿠 난이도 하나의 요약 */
export interface DifficultySummary {
  /** 완료 수 */
  count: number
  /** 최고 기록(ms), 기록 없으면 undefined */
  bestMs?: number
  /** 중앙값 시간(ms) */
  medianMs?: number
  /** 평균 힌트 수 */
  avgHints?: number
}

/** 스도쿠 기법 하나의 숙련도 */
export interface TechniqueRow {
  id: TechniqueId
  name: string
  /** 이 기법이 필요했던 완료 문제 수 */
  solved: number
  /** 그중 힌트 없이 푼 문제 수 */
  noHint: number
  /** noHint / solved (solved 가 0 이면 undefined) */
  noHintRate?: number
  /** 평균 시간(ms) */
  avgMs?: number
}

/** 체스 퍼즐 테마 하나의 정답률 */
export interface ThemeRow {
  theme: PuzzleTheme
  name: string
  attempts: number
  solved: number
  /** 누계 정답률 (시도 0 이면 undefined) */
  accuracy?: number
  /** 로그 기준 최근 {@link RECENT_WINDOW}건 정답률 */
  recentAccuracy?: number
  /** recentAccuracy 계산에 쓴 건수 */
  recentCount: number
  streak: number
  bestStreak: number
}

/** 정답 수 / 시도 수 */
export interface Accuracy {
  attempts: number
  clean: number
  rate?: number
}

/** 승·무·패 */
export interface WDL {
  win: number
  draw: number
  loss: number
}

/** 날짜 하나의 활동 수 */
export interface DayCount {
  /** 로컬 날짜 YYYY-MM-DD */
  date: string
  count: number
}

/** 활동 집계 입력 */
export interface ActivityInput {
  sudoku: SolveRecord[]
  puzzles: PuzzleAttempt[]
  games: GameResult[]
}

/** 테마 최근 정답률에 쓰는 건수 */
export const RECENT_WINDOW = 20

const DAY_MS = 24 * 60 * 60 * 1000

/** 정렬된 수 배열의 중앙값 */
function median(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** 평균 (빈 배열이면 undefined) */
function mean(values: number[]): number | undefined {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined
}

/**
 * 스도쿠: 난이도별 완료 수·최고/중앙값 시간·평균 힌트
 * @param records 스도쿠 완료 기록
 */
export function sudokuByDifficulty(records: SolveRecord[]): Record<Difficulty, DifficultySummary> {
  const out = {} as Record<Difficulty, DifficultySummary>
  for (const d of DIFFICULTIES) {
    const rows = records.filter((r) => r.difficulty === d)
    const times = rows.map((r) => r.durationMs).sort((a, b) => a - b)
    out[d] = rows.length
      ? { count: rows.length, bestMs: times[0], medianMs: median(times), avgHints: mean(rows.map((r) => r.hintsUsed)) }
      : { count: 0 }
  }
  return out
}

/**
 * 스도쿠: 기법별 숙련도 (기법 사다리 순). 기법 정보가 없는 예전 기록은 건너뛴다.
 * @param records 스도쿠 완료 기록
 */
export function techniqueMastery(records: SolveRecord[]): TechniqueRow[] {
  return TECHNIQUES.map((t) => {
    // 이 기법이 필요했던 기록만
    const rows = records.filter((r) => r.techniques?.includes(t.id))
    const noHint = rows.filter((r) => r.hintsUsed === 0).length
    return {
      id: t.id,
      name: t.name,
      solved: rows.length,
      noHint,
      noHintRate: rows.length ? noHint / rows.length : undefined,
      avgMs: mean(rows.map((r) => r.durationMs)),
    }
  })
}

/** 기법 정보가 없는 (Phase 4 이전) 스도쿠 기록 수 */
export function untaggedCount(records: SolveRecord[]): number {
  return records.filter((r) => r.techniques === undefined).length
}

/**
 * 체스 퍼즐: 테마별 정답률 (표시 순서 = THEME_IDS)
 * @param stats 테마별 누계
 * @param log 시도 로그 (오래된 순)
 */
export function themeAccuracy(stats: PuzzleStats, log: PuzzleAttempt[]): ThemeRow[] {
  return THEME_IDS.map((theme) => {
    const s = stats[theme] ?? { attempts: 0, solved: 0, streak: 0, bestStreak: 0 }
    // 로그 끝(최근)에서 RECENT_WINDOW 건
    const recent = log.filter((a) => a.theme === theme).slice(-RECENT_WINDOW)
    return {
      theme,
      name: PUZZLE_THEMES[theme].name,
      attempts: s.attempts,
      solved: s.solved,
      accuracy: s.attempts ? s.solved / s.attempts : undefined,
      recentAccuracy: recent.length ? recent.filter((a) => a.clean).length / recent.length : undefined,
      recentCount: recent.length,
      streak: s.streak,
      bestStreak: s.bestStreak,
    }
  })
}

/**
 * 체스 퍼즐: 난이도별 정답률 (로그 기준)
 * @param log 시도 로그
 */
export function puzzleByDifficulty(log: PuzzleAttempt[]): Record<Difficulty, Accuracy> {
  const out = {} as Record<Difficulty, Accuracy>
  for (const d of DIFFICULTIES) {
    const rows = log.filter((a) => a.difficulty === d)
    const clean = rows.filter((a) => a.clean).length
    out[d] = { attempts: rows.length, clean, rate: rows.length ? clean / rows.length : undefined }
  }
  return out
}

/**
 * PC 대전: 난이도별 승/무/패
 * @param results 대국 결과
 */
export function engineRecord(results: GameResult[]): Record<Difficulty, WDL> {
  const out = {} as Record<Difficulty, WDL>
  for (const d of DIFFICULTIES) out[d] = { win: 0, draw: 0, loss: 0 }
  for (const r of results) out[r.difficulty][r.result] += 1
  return out
}

/**
 * epoch ms → 로컬 날짜 키 (YYYY-MM-DD).
 * toLocaleDateString 은 환경마다 형식이 달라 연·월·일을 직접 조합한다.
 */
export function dayKey(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * 최근 N일 날짜별 활동 수 (스도쿠 완료 + 퍼즐 시도 + 대국). 오래된 날부터, 마지막이 오늘.
 * @param input 기록 묶음
 * @param days 날짜 수
 * @param now 기준 시각 (테스트 고정용)
 */
export function dailyActivity(input: ActivityInput, days: number, now: number): DayCount[] {
  const counts = new Map<string, number>()
  const times = [
    ...input.sudoku.map((r) => r.finishedAt),
    ...input.puzzles.map((a) => a.at),
    ...input.games.map((g) => g.finishedAt),
  ]
  for (const t of times) counts.set(dayKey(t), (counts.get(dayKey(t)) ?? 0) + 1)

  const out: DayCount[] = []
  // 정오 기준으로 하루씩 거슬러 올라가 서머타임 경계에서도 날짜가 겹치지 않게 한다
  const today = new Date(now)
  const noon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12).getTime()
  for (let i = days - 1; i >= 0; i--) {
    const date = dayKey(noon - i * DAY_MS)
    out.push({ date, count: counts.get(date) ?? 0 })
  }
  return out
}

/**
 * 연속 활동 일수. 오늘 활동이 없으면 어제까지의 연속을 센다 (하루가 끝나기 전에 끊기지 않도록).
 * @param days {@link dailyActivity} 결과 (마지막이 오늘)
 */
export function activityStreak(days: DayCount[]): number {
  let i = days.length - 1
  if (i >= 0 && days[i].count === 0) i -= 1
  let streak = 0
  for (; i >= 0 && days[i].count > 0; i--) streak += 1
  return streak
}
