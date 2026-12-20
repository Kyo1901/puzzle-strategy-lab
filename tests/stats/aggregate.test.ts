import { describe, expect, it } from 'vitest'
import type { GameResult } from '../../src/features/chess/play/gameResults'
import { appendGameResult, loadGameResults } from '../../src/features/chess/play/gameResults'
import {
  appendAttempt,
  loadPuzzleLog,
  loadPuzzleStats,
  recordOutcome,
  type PuzzleAttempt,
} from '../../src/features/chess/puzzles/puzzleStats'
import {
  activityStreak,
  dailyActivity,
  dayKey,
  engineRecord,
  puzzleByDifficulty,
  solveByDifficulty,
  techniqueMastery,
  themeAccuracy,
  untaggedCount,
} from '../../src/features/stats/aggregate'
import type { SolveRecord } from '../../src/lib/storage'

/** 스도쿠 기록 생성 도우미 */
const rec = (over: Partial<SolveRecord>): SolveRecord => ({
  game: 'sudoku',
  difficulty: 'easy',
  durationMs: 60_000,
  hintsUsed: 0,
  finishedAt: 0,
  ...over,
})

/** 퍼즐 시도 생성 도우미 */
const att = (over: Partial<PuzzleAttempt>): PuzzleAttempt => ({
  id: 'x',
  theme: 'fork',
  difficulty: 'easy',
  clean: true,
  hints: 0,
  at: 0,
  ...over,
})

/** 로컬 시각 (월은 1부터) */
const local = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime()

describe('스도쿠 집계', () => {
  it('난이도별 완료 수·최고·중앙값·평균 힌트', () => {
    const s = solveByDifficulty([
      rec({ durationMs: 300 }),
      rec({ durationMs: 100, hintsUsed: 2 }),
      rec({ durationMs: 200, hintsUsed: 1 }),
      rec({ difficulty: 'hard', durationMs: 50 }),
      rec({ difficulty: 'hard', durationMs: 150 }),
    ])
    expect(s.easy).toEqual({ count: 3, bestMs: 100, medianMs: 200, avgHints: 1 })
    expect(s.hard.medianMs).toBe(100) // 짝수 개는 가운데 두 값의 평균
    expect(s.medium).toEqual({ count: 0 })
  })

  it('기법별 숙련도는 사다리 순이고 기법 없는 예전 기록은 빠진다', () => {
    const records = [
      rec({ techniques: ['hiddenSingle', 'xWing'], hintsUsed: 0, durationMs: 100 }),
      rec({ techniques: ['hiddenSingle'], hintsUsed: 3, durationMs: 300 }),
      rec({}), // Phase 4 이전 기록
    ]
    const rows = techniqueMastery(records)
    expect(rows[0].id).toBe('hiddenSingle')
    expect(rows[0]).toMatchObject({ solved: 2, noHint: 1, noHintRate: 0.5, avgMs: 200 })
    expect(rows.find((r) => r.id === 'xWing')).toMatchObject({ solved: 1, noHintRate: 1 })
    expect(rows.find((r) => r.id === 'swordfish')).toMatchObject({ solved: 0, noHintRate: undefined })
    expect(untaggedCount(records)).toBe(1)
  })
})

describe('체스 집계', () => {
  it('테마별 누계 정답률과 최근 정답률', () => {
    const log = [
      ...Array.from({ length: 25 }, (_, i) => att({ clean: i < 5 })), // 앞 5건만 정답 → 최근 20건은 0%
      att({ theme: 'pin', clean: true }),
    ]
    const rows = themeAccuracy({ fork: { attempts: 25, solved: 5, streak: 0, bestStreak: 5 } }, log)
    const fork = rows.find((r) => r.theme === 'fork')!
    expect(fork).toMatchObject({ attempts: 25, solved: 5, accuracy: 0.2, recentAccuracy: 0, recentCount: 20, bestStreak: 5 })
    // 누계가 없는 테마는 시도 0
    expect(rows.find((r) => r.theme === 'skewer')).toMatchObject({ attempts: 0, accuracy: undefined, recentCount: 0 })
    expect(rows.find((r) => r.theme === 'pin')?.recentAccuracy).toBe(1)
  })

  it('퍼즐 난이도별 정답률', () => {
    const d = puzzleByDifficulty([att({}), att({ clean: false }), att({ difficulty: 'hard' })])
    expect(d.easy).toEqual({ attempts: 2, clean: 1, rate: 0.5 })
    expect(d.hard.rate).toBe(1)
    expect(d.expert).toEqual({ attempts: 0, clean: 0, rate: undefined })
  })

  it('PC 대전 난이도별 승무패', () => {
    const g = (difficulty: GameResult['difficulty'], result: GameResult['result']): GameResult => ({
      difficulty,
      result,
      color: 'white',
      moves: 40,
      finishedAt: 0,
    })
    const r = engineRecord([g('easy', 'win'), g('easy', 'win'), g('easy', 'draw'), g('expert', 'loss')])
    expect(r.easy).toEqual({ win: 2, draw: 1, loss: 0 })
    expect(r.expert).toEqual({ win: 0, draw: 0, loss: 1 })
  })

  it('시도 로그는 상한을 넘으면 오래된 것부터 버린다', () => {
    let log: PuzzleAttempt[] = []
    for (let i = 0; i < 5; i++) log = appendAttempt(log, att({ id: String(i) }), 3)
    expect(log.map((a) => a.id)).toEqual(['2', '3', '4'])
  })
})

describe('활동 집계', () => {
  const now = local(2026, 12, 19, 9)

  it('날짜별 활동 수 (로컬 날짜, 마지막이 오늘)', () => {
    const days = dailyActivity(
      {
        sudoku: [rec({ finishedAt: local(2026, 12, 19, 0) + 60_000 })],
        puzzles: [att({ at: local(2026, 12, 18, 23) }), att({ at: local(2026, 12, 18, 1) })],
        games: [{ difficulty: 'easy', color: 'white', result: 'win', moves: 10, finishedAt: local(2026, 12, 1) }], // 범위 밖
      },
      7,
      now,
    )
    expect(days).toHaveLength(7)
    expect(days.at(-1)).toEqual({ date: '2026-12-19', count: 1, sudoku: 1, kakuro: 0, puzzles: 0, games: 0 })
    expect(days.at(-2)).toEqual({ date: '2026-12-18', count: 2, sudoku: 0, kakuro: 0, puzzles: 2, games: 0 })
    expect(days[0].date).toBe('2026-12-13')
    expect(days.reduce((a, d) => a + d.count, 0)).toBe(3)
  })

  it('월 경계를 넘어도 날짜가 이어진다', () => {
    const days = dailyActivity({ sudoku: [], puzzles: [], games: [] }, 3, local(2026, 3, 1))
    expect(days.map((d) => d.date)).toEqual(['2026-02-27', '2026-02-28', '2026-03-01'])
    expect(dayKey(local(2026, 1, 5))).toBe('2026-01-05')
  })

  it('연속 활동 일수: 오늘이 비어 있으면 어제까지 센다', () => {
    const mk = (...c: number[]) => c.map((count, i) => ({ date: String(i), count, sudoku: count, kakuro: 0, puzzles: 0, games: 0 }))
    expect(activityStreak(mk(1, 0, 1, 1, 1))).toBe(3)
    expect(activityStreak(mk(1, 1, 0))).toBe(2)
    expect(activityStreak(mk(1, 0, 0))).toBe(0)
    expect(activityStreak([])).toBe(0)
  })
})

describe('기록 저장', () => {
  it('퍼즐 결과는 누계와 시도 로그에 함께 남는다', async () => {
    await recordOutcome('fork', { solved: true, mistakes: 0, hints: 1 }, { id: 'abc', difficulty: 'medium' })
    await recordOutcome('fork', { solved: true, mistakes: 2, hints: 0 }, { id: 'def', difficulty: 'medium' })
    expect((await loadPuzzleStats()).fork).toMatchObject({ attempts: 2, solved: 1 })
    const log = await loadPuzzleLog()
    expect(log.map((a) => [a.id, a.clean, a.hints, a.difficulty])).toEqual([
      ['abc', true, 1, 'medium'],
      ['def', false, 0, 'medium'],
    ])
  })

  it('대국 결과를 순서대로 추가한다', async () => {
    const base = { difficulty: 'easy', color: 'white', moves: 20 } as const
    await appendGameResult({ ...base, result: 'win', finishedAt: 1 })
    await appendGameResult({ ...base, result: 'loss', finishedAt: 2 })
    expect((await loadGameResults()).map((r) => r.result)).toEqual(['win', 'loss'])
  })
})
