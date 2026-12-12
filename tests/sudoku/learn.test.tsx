import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { TECHNIQUES } from '../../src/core/sudoku/techniques'
import { ExampleBoard } from '../../src/features/sudoku/learn/ExampleBoard'
import { docForTechnique, practiceHref, SUDOKU_DOCS } from '../../src/features/sudoku/learn/docs'
import {
  parseAreas,
  parseCandidateCells,
  parseCell,
  parseLinks,
  parseMarks,
} from '../../src/features/sudoku/learn/notation'
import { examplePuzzle, hardestTechnique, puzzleForTechnique } from '../../src/features/sudoku/puzzleSource'
import { routes } from '../../src/routes'

/** 주어진 경로로 앱을 렌더링하고 라우터를 돌려준다. */
function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

describe('예제 판 표기법', () => {
  it('R3C7 → 칸 index', () => {
    expect(parseCell('R1C1')).toBe(0)
    expect(parseCell('R3C7')).toBe(24)
    expect(parseCell('R9C9')).toBe(80)
    expect(() => parseCell('R0C1')).toThrow()
  })

  it('칸 + 숫자 목록', () => {
    expect(parseMarks('R5C2:47 R1C1')).toEqual([
      { cell: 37, digits: [4, 7] },
      { cell: 0, digits: [] },
    ])
  })

  it('영역은 겹치는 칸을 중복으로 센다 (진하게 칠하기용)', () => {
    const cells = parseAreas('r3 c7 b3')
    expect(cells).toHaveLength(27)
    // R3C7 은 세 영역 모두에 속한다
    expect(cells.filter((c) => c === 24)).toHaveLength(3)
  })

  it('연결선 경로', () => {
    expect(parseLinks('R5C8-R5C2-R8C2')).toEqual([[43, 37, 64]])
    expect(() => parseLinks('R1C1')).toThrow()
  })

  it('후보 칸: 확정값·강조(*)·제거(~)', () => {
    const [placed, cell] = parseCandidateCells('R5=3 R1:126~5*')
    expect(placed).toMatchObject({ label: 'R5', value: 3 })
    expect(cell).toEqual({ label: 'R1', value: null, digits: [1, 2, 6, 5], highlight: [5], remove: [6] })
  })
})

describe('ExampleBoard', () => {
  it('판 상태 → 근거 → 결론 단계를 넘겨 본다', () => {
    render(<ExampleBoard label="테스트 판" base="R4C3:2" elim="R7C3:2" />)
    expect(screen.getByText(/3\/3 · 결론/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '이전 단계' }))
    expect(screen.getByText(/2\/3 · 근거/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '이전 단계' }))
    expect(screen.getByText(/1\/3 · 판 상태/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '이전 단계' })).toBeDisabled()
  })

  it('근거·결론이 없으면 단계 버튼이 없다', () => {
    render(<ExampleBoard label="빈 판" shade="r1" />)
    expect(screen.queryByRole('button', { name: '다음 단계' })).toBeNull()
  })
})

describe('학습 문서', () => {
  it('모든 구현 기법은 설명 문서가 있다 (힌트 패널 링크)', () => {
    for (const t of TECHNIQUES) expect(docForTechnique(t.id), t.id).toBeDefined()
  })

  it('목록 화면에 문서 10편을 표시한다', () => {
    renderAt('/sudoku/learn')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('논리 기법 사다리')
    for (const doc of SUDOKU_DOCS) {
      expect(document.querySelector(`a[href="/sudoku/learn/${doc.slug}"]`)).toHaveTextContent(doc.title)
    }
  })

  it.each(SUDOKU_DOCS.map((d) => [d.slug, d] as const))('%s 문서가 렌더링된다', async (_slug, doc) => {
    renderAt(`/sudoku/learn/${doc.slug}`)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(doc.title)
    // MDX 본문 지연 로드 완료 → 본문의 h2 가 나타남 (표기 오류가 있으면 여기서 예외)
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(1))
    for (const p of doc.practice) {
      expect(screen.getByRole('link', { name: p.label })).toHaveAttribute('href', practiceHref(p))
    }
    // 기법 문서는 기법 id 앵커가 있어야 힌트 링크가 해당 위치로 이동한다
    for (const t of doc.techniques) expect(document.getElementById(t), t).not.toBeNull()
  })

  it('본문의 중괄호 표기 {x, y} 가 JS 식으로 사라지지 않는다', async () => {
    renderAt('/sudoku/learn/xy-wing')
    expect((await screen.findAllByText('{x, y}')).length).toBeGreaterThan(0)
  })

  it('예전 기법 링크(/sudoku/learn#xWing)는 해당 문서로 넘어간다', async () => {
    const router = renderAt('/sudoku/learn#xWing')
    await screen.findByRole('heading', { level: 1, name: 'X-윙' })
    expect(router.state.location.pathname).toBe('/sudoku/learn/x-wing')
    expect(router.state.location.hash).toBe('#xWing')
  })

  it('없는 문서는 404', () => {
    renderAt('/sudoku/learn/nope')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('페이지를 찾을 수 없습니다')
  })
})

describe('연습 퍼즐 선택', () => {
  it('가이드 익스트림 Level 1 은 유일해 · expert · 스카이스크래퍼 필요', () => {
    const puzzle = examplePuzzle('guide-extreme-1')
    expect(puzzle).not.toBeNull()
    expect(puzzle!.difficulty).toBe('expert')
    expect(puzzle!.techniques).toContain('skyscraper')
    expect(examplePuzzle('nope')).toBeNull()
  })

  it('기법을 지정하면 그 기법이 최고 기법인 퍼즐을 고른다', async () => {
    for (const t of ['xWing', 'skyscraper', 'swordfish'] as const) {
      const puzzle = await puzzleForTechnique(t, () => 0)
      expect(hardestTechnique(puzzle), t).toBe(t)
    }
  })

  it('연습 링크 경로', () => {
    expect(practiceHref({ label: '', difficulty: 'hard', technique: 'xWing' })).toBe('/sudoku/play/hard?technique=xWing')
    expect(practiceHref({ label: '', difficulty: 'expert', example: 'guide-extreme-1' })).toBe(
      '/sudoku/play/expert?example=guide-extreme-1',
    )
  })
})
