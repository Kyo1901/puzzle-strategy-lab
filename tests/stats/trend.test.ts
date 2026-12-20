import { describe, expect, it } from 'vitest'
import type { PuzzleAttempt } from '../../src/features/chess/puzzles/puzzleStats'
import {
  dayKey,
  periodRange,
  recentWeeks,
  statsFromLog,
  weeklyPuzzleAccuracy,
  weeklySudokuMedian,
  weekStart,
  withinPeriod,
} from '../../src/features/stats/aggregate'
import type { SolveRecord } from '../../src/lib/storage'

const local = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime()
/** 2026-12-19 는 토요일 → 그 주 월요일은 12-14 */
const NOW = local(2026, 12, 19)

const att = (at: number, clean: boolean, theme: PuzzleAttempt['theme'] = 'fork'): PuzzleAttempt => ({ id: 'x', theme, difficulty: 'easy', clean, hints: 0, at })
const rec = (finishedAt: number, durationMs: number, difficulty: SolveRecord['difficulty'] = 'easy'): SolveRecord => ({
  game: 'sudoku',
  difficulty,
  durationMs,
  hintsUsed: 0,
  finishedAt,
})

describe('주 단위 계산', () => {
  it('주의 시작은 로컬 월요일 0시', () => {
    expect(dayKey(weekStart(NOW))).toBe('2026-12-14')
    expect(dayKey(weekStart(local(2026, 12, 14, 0)))).toBe('2026-12-14') // 월요일 0시는 그 주
    expect(dayKey(weekStart(local(2026, 12, 13, 23)))).toBe('2026-12-07') // 일요일은 앞 주
  })

  it('최근 N주 월요일 목록 (월 경계 포함)', () => {
    expect(recentWeeks(3, NOW).map(dayKey)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14'])
  })

  it('기간 범위: 고정 기간은 시작 월요일부터, 전체는 기록 범위(4~52주)', () => {
    expect(periodRange('w4', NOW, undefined)).toEqual({ since: local(2026, 11, 23, 0), weeks: 4 })
    expect(periodRange('all', NOW, undefined).weeks).toBe(4)
    expect(periodRange('all', NOW, local(2026, 9, 1)).weeks).toBe(16)
    expect(periodRange('all', NOW, local(2020, 1, 1)).weeks).toBe(52)
  })

  it('기간 필터', () => {
    const rows = [1, 5, 10]
    expect(withinPeriod(rows, (r) => r, 5)).toEqual([5, 10])
    expect(withinPeriod(rows, (r) => r, undefined)).toEqual(rows)
  })
})

describe('주간 추이', () => {
  it('퍼즐 정답률: 시도 3건 미만인 주는 값 없음', () => {
    const log = [
      att(local(2026, 12, 15), true),
      att(local(2026, 12, 16), true),
      att(local(2026, 12, 17), false),
      att(local(2026, 12, 18), true),
      att(local(2026, 12, 8), true), // 지난주 1건
    ]
    const pts = weeklyPuzzleAccuracy(log, 3, NOW)
    expect(pts.map((p) => p.week)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14'])
    expect(pts[2]).toEqual({ week: '2026-12-14', n: 4, value: 0.75 })
    expect(pts[1]).toEqual({ week: '2026-12-07', n: 1, value: undefined })
    expect(pts[0].n).toBe(0)
  })

  it('스도쿠 난이도별 주간 중앙값', () => {
    const m = weeklySudokuMedian(
      [rec(local(2026, 12, 15), 100), rec(local(2026, 12, 16), 300), rec(local(2026, 12, 17), 200), rec(local(2026, 12, 9), 50, 'hard')],
      2,
      NOW,
    )
    expect(m.easy[1]).toEqual({ week: '2026-12-14', n: 3, value: 200 })
    expect(m.easy[0].value).toBeUndefined()
    expect(m.hard[0]).toEqual({ week: '2026-12-07', n: 1, value: 50 })
  })

  it('로그로 테마 누계 재구성 (연속 정답 포함)', () => {
    const s = statsFromLog([att(1, true), att(2, true), att(3, false), att(4, true), att(5, true, 'pin')])
    expect(s.fork).toEqual({ attempts: 4, solved: 3, streak: 1, bestStreak: 2 })
    expect(s.pin).toEqual({ attempts: 1, solved: 1, streak: 1, bestStreak: 1 })
  })
})
