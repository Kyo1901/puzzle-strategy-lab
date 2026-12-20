import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { countSolutions } from '../../src/core/sudoku/bruteSolver'
import { applyStep } from '../../src/core/sudoku/logicalSolver'
import { cloneGrid, formatValues, parseValues } from '../../src/core/sudoku/grid'
import { EXAMPLE_PUZZLES } from '../../src/data/sudoku-examples'
import { buildReplay, nextAdvanced, techniqueIndex } from '../../src/features/sudoku/learn/replay'
import { SolveReplay } from '../../src/features/sudoku/learn/SolveReplay'
import { routes } from '../../src/routes'

const GIVENS = EXAMPLE_PUZZLES['guide-extreme-1'].givens

describe('재생 데이터', () => {
  const values = parseValues(GIVENS)
  const replay = buildReplay(values)

  it('끝까지 풀리고 마지막 판이 유일해와 같다', () => {
    expect(replay.solved).toBe(true)
    expect(replay.grids).toHaveLength(replay.steps.length + 1)
    const { solution } = countSolutions(values, 2)
    expect(formatValues(replay.grids.at(-1)!.values)).toBe(formatValues(solution!))
  })

  it('각 단계의 판 상태는 앞 판에 그 단계를 적용한 결과이고, 근거·제거 후보는 그 판에 실제로 있다', () => {
    replay.steps.forEach((step, k) => {
      const before = replay.grids[k]
      for (const e of step.evidence) for (const d of e.digits) expect(before.cands[e.cell] & (1 << (d - 1))).not.toBe(0)
      for (const e of step.eliminations) expect(before.cands[e.cell] & (1 << (e.digit - 1))).not.toBe(0)
      const next = cloneGrid(before)
      applyStep(next, step)
      expect(replay.grids[k + 1]).toEqual(next)
    })
  })

  it('기법 칩 목록과 "다음 고급 기법" 이동', () => {
    const chips = techniqueIndex(replay.steps)
    expect(chips.map((c) => c.id)).toContain('skyscraper')
    expect(chips.reduce((a, c) => a + c.count, 0)).toBe(replay.steps.length)
    const firstAdvanced = nextAdvanced(replay.steps, -1)
    expect(['hiddenSingle', 'nakedSingle']).not.toContain(replay.steps[firstAdvanced].technique)
    expect(nextAdvanced(replay.steps, replay.steps.length - 1)).toBe(replay.steps.length)
  })
})

describe('재생기 화면', () => {
  afterEach(() => vi.useRealTimers())

  function renderReplay() {
    render(
      <MemoryRouter>
        <SolveReplay example="guide-extreme-1" />
      </MemoryRouter>,
    )
    const total = buildReplay(parseValues(GIVENS)).steps.length
    return { total, panel: () => screen.getByText(/ \/ \d+$/).closest('div')! }
  }

  it('버튼·키보드·슬라이더·기법 칩으로 단계를 옮긴다', () => {
    const { total } = renderReplay()
    expect(screen.getByText(`1 / ${total}`)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '다음 단계' }))
    expect(screen.getByText(`2 / ${total}`)).toBeInTheDocument()

    fireEvent.keyDown(screen.getByRole('figure'), { key: 'ArrowRight' })
    expect(screen.getByText(`3 / ${total}`)).toBeInTheDocument()

    // 기법 칩 → 그 기법의 첫 단계, 칩이 눌린 상태
    const chip = screen.getByRole('button', { name: /스카이스크래퍼/ })
    fireEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('link', { name: '스카이스크래퍼' })).toHaveAttribute('href', '/sudoku/learn/skyscraper')
    expect(screen.getByText(/^제거:/)).toBeInTheDocument()

    // 슬라이더 끝 → 완료
    fireEvent.change(screen.getByRole('slider', { name: '단계' }), { target: { value: String(total) } })
    expect(screen.getByText('모든 칸이 채워졌습니다.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '다음 단계' })).toBeDisabled()
  })

  it('"다음 고급 기법" 은 싱글을 건너뛴다', () => {
    renderReplay()
    fireEvent.click(screen.getByRole('button', { name: /다음 고급 기법/ }))
    const pressed = within(screen.getByRole('group', { name: '기법으로 이동' })).getByRole('button', { pressed: true })
    expect(pressed.textContent).not.toMatch(/싱글/)
  })

  it('자동 재생은 일정 간격으로 넘기고 일시 정지할 수 있다', () => {
    vi.useFakeTimers()
    const { total } = renderReplay()
    fireEvent.click(screen.getByRole('button', { name: '자동 재생' }))
    act(() => vi.advanceTimersByTime(950))
    expect(screen.getByText(`2 / ${total}`)).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(900))
    expect(screen.getByText(`3 / ${total}`)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '일시 정지' }))
    act(() => vi.advanceTimersByTime(3000))
    expect(screen.getByText(`3 / ${total}`)).toBeInTheDocument()
  })

  it('/sudoku/replay?p= 경로로 문제를 재생하고, 잘못된 값은 안내한다', async () => {
    const router = createMemoryRouter(routes, { initialEntries: [`/sudoku/replay?p=${GIVENS}`] })
    render(<RouterProvider router={router} />)
    expect(await screen.findByRole('heading', { name: '풀이 과정 다시 보기' })).toBeInTheDocument()
    expect(await screen.findByText('이 문제의 논리 풀이')).toBeInTheDocument()

    await act(() => router.navigate('/sudoku/replay?p=abc'))
    expect(await screen.findByRole('alert')).toHaveTextContent('문제 정보가 없습니다')
  })
})
