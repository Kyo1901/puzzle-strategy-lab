import { render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { replay } from '../../src/core/chess/notation'
import { judgeMove } from '../../src/core/chess/puzzle'
import { CHESS_DOCS, practiceFor } from '../../src/features/chess/learn/docs'
import { toTrainerPuzzle } from '../../src/features/chess/puzzles/puzzleSource'
import { applyOutcome, isClean } from '../../src/features/chess/puzzles/puzzleStats'
import { routes } from '../../src/routes'

const HAS_DATA = Object.keys(import.meta.glob('../../src/data/chess-puzzles/*.json')).length > 0

/** 주어진 경로로 앱을 렌더링 */
function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

describe('Lichess → 트레이너 문제 변환', () => {
  // Lichess 공식 예시 퍼즐 00008: 흑 Bxg3 뒤 백 차례
  const row = ['00008', 'r6k/pp2r2p/4Rp1Q/3p4/8/1N1P2R1/PqP2bPP/7K b - - 0 24', 'f2g3 e6e7 b2b1 b3c1 b1c1 h6c1', 1891] as const

  it('첫 수는 상대 준비 수, 나머지가 정답 수순 (SAN)', () => {
    const p = toTrainerPuzzle([...row])
    expect(p.setup).toBe('Bxg3')
    expect(p.solution).toBe('Rxe7 Qb1+ Nc1 Qxc1+ Qxc1')
  })

  it('정답 수순대로 두면 끝까지 정답', () => {
    const p = toTrainerPuzzle([...row])
    let fen = replay(p.setup, p.fen).fens.at(-1)!
    const line = replay(p.solution, fen)
    for (let ply = 0; ply < line.sans.length; ply += 2) {
      const [from, to] = line.lastMoves[ply]
      const v = judgeMove(fen, line.sans, ply, { from, to })
      expect(v.kind).toBe('correct')
      if (v.kind === 'correct') fen = v.reply?.fen ?? v.move.fen
    }
  })
})

describe('퍼즐 기록', () => {
  it('정답(틀린 수 없이)만 연속 정답으로 센다', () => {
    let s = applyOutcome({}, 'fork', { solved: true, mistakes: 0, hints: 1 })
    s = applyOutcome(s, 'fork', { solved: true, mistakes: 0, hints: 0 })
    expect(s.fork).toEqual({ attempts: 2, solved: 2, streak: 2, bestStreak: 2 })
    s = applyOutcome(s, 'fork', { solved: true, mistakes: 1, hints: 0 })
    expect(s.fork).toEqual({ attempts: 3, solved: 2, streak: 0, bestStreak: 2 })
    expect(isClean({ solved: false, mistakes: 0, hints: 0 })).toBe(false)
  })
})

describe('학습 문서 ↔ 퍼즐 테마', () => {
  it('전술·엔드게임 문서 끝에 연결된 테마 퍼즐 링크가 붙는다', () => {
    const forkDoc = CHESS_DOCS.find((d) => d.slug === 'tactics')!
    expect(practiceFor(forkDoc).map((p) => p.href)).toContain('/chess/puzzles?theme=fork')
    const endgame = CHESS_DOCS.find((d) => d.slug === 'endgame')!
    expect(practiceFor(endgame).map((p) => p.href)).toContain('/chess/puzzles?theme=rookEndgame')
  })
})

describe('퍼즐 트레이너 화면', () => {
  it.skipIf(!HAS_DATA)('쿼리의 테마·난이도로 문제를 낸다', async () => {
    renderAt('/chess/puzzles?theme=mateIn1&difficulty=easy')
    expect(await screen.findByRole('heading', { level: 1, name: '테마 퍼즐' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText(/레이팅 \d+/)).toBeInTheDocument())
    expect(screen.getByRole('combobox')).toHaveValue('mateIn1')
    expect(screen.getByRole('button', { name: /easy/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/체크메이트를 찾으세요/)).toBeInTheDocument()
  })
})
