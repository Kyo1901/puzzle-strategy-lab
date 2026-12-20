import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { TECHNIQUES } from '../../src/core/sudoku/techniques'
import { buildAreaMap } from '../../src/features/chess/learn/areaMap'
import { recordOutcome } from '../../src/features/chess/puzzles/puzzleStats'
import { themeAccuracy, techniqueMastery } from '../../src/features/stats/aggregate'
import { buildLadderMap } from '../../src/features/sudoku/learn/ladderMap'
import { addRecord, clearAll, type SolveRecord } from '../../src/lib/storage'
import { routes } from '../../src/routes'

const rec = (over: Partial<SolveRecord>): SolveRecord => ({ game: 'sudoku', difficulty: 'hard', durationMs: 300_000, hintsUsed: 0, finishedAt: 1, ...over })
/** 노드 위치만 뽑기 */
const positions = (nodes: { id: string; col: number; row: number }[]) => nodes.map((n) => `${n.id}@${n.col},${n.row}`)

beforeEach(() => clearAll())

describe('기법 사다리 지도', () => {
  it('기법 14개가 사다리 단계 열에 겹치지 않게 놓이고, 위치는 기록과 무관하다', () => {
    const empty = buildLadderMap()
    expect(empty.columns).toHaveLength(5)
    expect(empty.nodes).toHaveLength(TECHNIQUES.length)
    for (const t of TECHNIQUES) expect(empty.nodes.find((n) => n.id === t.id)?.col).toBe(t.ladder - 1)
    expect(new Set(empty.nodes.map((n) => `${n.col},${n.row}`)).size).toBe(empty.nodes.length)
    expect(empty.nodes.every((n) => n.level === undefined)).toBe(true)

    const mastery = techniqueMastery([rec({ techniques: ['xWing'] }), rec({ techniques: ['xWing'], hintsUsed: 2 })])
    const filled = buildLadderMap(mastery)
    expect(positions(filled.nodes)).toEqual(positions(empty.nodes))
    const xWing = filled.nodes.find((n) => n.id === 'xWing')!
    expect(xWing.level).toBe(0.5)
    expect(xWing.href).toBe('/sudoku/learn/x-wing')
    expect(xWing.practice?.href).toBe('/sudoku/play/hard?technique=xWing')
  })
})

describe('체스 영역 지도', () => {
  it('문서 13편이 영역 열에 놓이고, 연결된 테마 정답률을 합쳐 숙련도로 쓴다', () => {
    const empty = buildAreaMap()
    expect(empty.nodes).toHaveLength(13)
    const tactics = empty.nodes.find((n) => n.id === 'tactics')!
    expect(tactics.col).toBe(2)
    expect(empty.nodes.find((n) => n.id === 'notation')?.practice).toBeUndefined()

    const rows = themeAccuracy({ fork: { attempts: 4, solved: 3, streak: 0, bestStreak: 2 } }, [])
    const filled = buildAreaMap(rows)
    expect(positions(filled.nodes)).toEqual(positions(empty.nodes))
    expect(filled.nodes.find((n) => n.id === 'tactics')?.level).toBe(0.75)
    expect(filled.nodes.find((n) => n.id === 'tactics')?.detail[0]).toMatch(/포크 75% \(3\/4\)/)
    expect(filled.nodes.find((n) => n.id === 'pins')?.level).toBeUndefined()
  })
})

describe('학습 목차의 지도', () => {
  it('스도쿠: 기록이 숙련도로 반영되고, 포커스하면 상세, Enter 로 문서 이동', async () => {
    await addRecord(rec({ techniques: ['hiddenSingle', 'xWing'] }))
    const router = createMemoryRouter(routes, { initialEntries: ['/sudoku/learn'] })
    render(<RouterProvider router={router} />)

    const node = await screen.findByRole('link', { name: /^X-윙\. 힌트 없이 푼 비율 100%/ })
    expect(screen.getByRole('link', { name: /^소드피시\. 기록 없음/ })).toBeInTheDocument()

    fireEvent.focus(node)
    expect(screen.getByText('이 기법이 필요했던 문제 1개 중 힌트 없이 1개')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '이 기법 연습' })).toHaveAttribute('href', '/sudoku/play/hard?technique=xWing')

    fireEvent.keyDown(node, { key: 'Enter' })
    await waitFor(() => expect(router.state.location.pathname).toBe('/sudoku/learn/x-wing'))
  })

  it('체스: 퍼즐 기록이 전술 문서 노드에 반영된다', async () => {
    await recordOutcome('fork', { solved: true, mistakes: 0, hints: 0 }, { id: 'a', difficulty: 'easy' })
    const router = createMemoryRouter(routes, { initialEntries: ['/chess/learn'] })
    render(<RouterProvider router={router} />)
    expect(await screen.findByRole('link', { name: /^전술 입문과 포크\. 연결된 퍼즐 정답률 100%/ })).toBeInTheDocument()
  })
})
