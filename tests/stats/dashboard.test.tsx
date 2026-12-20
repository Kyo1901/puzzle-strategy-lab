import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { appendGameResult } from '../../src/features/chess/play/gameResults'
import { recordOutcome } from '../../src/features/chess/puzzles/puzzleStats'
import StatsDashboard from '../../src/features/stats/StatsDashboard'
import { addRecord, clearAll, listRecords } from '../../src/lib/storage'
import { routes } from '../../src/routes'

/** 2026-12-19(토) 정오, 로컬 시각 */
const NOW = new Date(2026, 11, 19, 12).getTime()
const DAY = 24 * 3600 * 1000

function renderDashboard() {
  render(
    <MemoryRouter>
      <StatsDashboard now={NOW} />
    </MemoryRouter>,
  )
}

beforeEach(() => clearAll())

describe('기록 대시보드', () => {
  it('기록이 없으면 빈 상태와 시작 링크를 보여 준다', async () => {
    renderDashboard()
    expect(await screen.findByText(/아직 기록이 없습니다/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '체스 퍼즐' })).toHaveAttribute('href', '/chess/puzzles')
  })

  it('저장된 기록을 영역별로 보여 준다', async () => {
    // 스도쿠: 기법 있는 기록 2건 + 예전 기록 1건
    await addRecord({ game: 'sudoku', difficulty: 'easy', durationMs: 120_000, hintsUsed: 0, finishedAt: NOW - DAY, techniques: ['hiddenSingle'] })
    await addRecord({ game: 'sudoku', difficulty: 'hard', durationMs: 600_000, hintsUsed: 2, finishedAt: NOW, techniques: ['hiddenSingle', 'xWing'] })
    await addRecord({ game: 'sudoku', difficulty: 'easy', durationMs: 90_000, hintsUsed: 0, finishedAt: NOW - 30 * DAY })
    // 체스 퍼즐: fork 4문제 중 1문제 정답 → 복습 추천
    for (const mistakes of [0, 1, 1, 1]) {
      await recordOutcome('fork', { solved: true, mistakes, hints: 0 }, { id: `f${mistakes}`, difficulty: 'medium' })
    }
    await recordOutcome('pin', { solved: true, mistakes: 0, hints: 0 }, { id: 'p', difficulty: 'easy' })
    // PC 대전
    await appendGameResult({ difficulty: 'easy', color: 'white', result: 'win', moves: 41, finishedAt: NOW })
    await appendGameResult({ difficulty: 'expert', color: 'black', result: 'loss', moves: 60, finishedAt: NOW })

    renderDashboard()

    // 요약 타일
    const tiles = await screen.findByText('스도쿠 완료')
    expect(tiles.nextElementSibling).toHaveTextContent('3')
    expect(screen.getByText('퍼즐 정답률', { selector: 'dt' }).nextElementSibling).toHaveTextContent('40%')
    expect(screen.getByText('PC 대전', { selector: 'dt' }).nextElementSibling).toHaveTextContent('1-0-1')
    expect(screen.getByText('연속 활동').nextElementSibling).toHaveTextContent('2일')

    // 활동: 오늘 칸에 그날 활동 수 (스도쿠 1 + 퍼즐 5 + 대국 2 — 퍼즐 시각은 실제 현재라 오늘이 아닐 수 있어 칸 존재만 확인)
    expect(document.querySelector(`[data-date="2026-12-19"]`)).not.toBeNull()

    // 스도쿠 표 + 기법 숙련도
    const table = screen.getByRole('table', { name: '난이도별 기록' })
    const easyRow = within(table).getByRole('row', { name: /^입문 \(easy\)/ })
    expect(easyRow).toHaveTextContent('2')
    expect(easyRow).toHaveTextContent('1:30') // 최고 기록
    const mastery = screen.getByRole('list', { name: '기법별 힌트 없이 푼 비율' })
    expect(within(mastery).getAllByRole('listitem')).toHaveLength(2)
    expect(within(mastery).getByRole('img', { name: /50%/ })).toBeInTheDocument()
    expect(within(mastery).getAllByRole('link', { name: '연습' })[1]).toHaveAttribute('href', '/sudoku/play/hard?technique=xWing')
    expect(screen.getByText(/예전 기록 1건/)).toBeInTheDocument()

    // 체스 퍼즐: 시도한 테마만, fork 는 복습 추천
    const themes = screen.getByRole('list', { name: '테마별 정답률' })
    expect(within(themes).getAllByRole('listitem')).toHaveLength(2)
    expect(within(themes).getByRole('link', { name: '다시 연습' })).toHaveAttribute('href', '/chess/puzzles?theme=fork')

    // PC 대전
    const engine = screen.getByRole('list', { name: '난이도별 승무패' })
    expect(within(engine).getByRole('img', { name: /입문.*1승 0무 0패/ })).toBeInTheDocument()
    expect(within(engine).getByRole('img', { name: /최강.*0승 0무 1패/ })).toBeInTheDocument()
  })

  it('기간을 바꾸면 모든 영역이 그 기간만 집계하고, 칸·차트를 키보드로 읽을 수 있다', async () => {
    await addRecord({ game: 'sudoku', difficulty: 'easy', durationMs: 120_000, hintsUsed: 0, finishedAt: NOW - DAY, techniques: ['hiddenSingle'] })
    await addRecord({ game: 'sudoku', difficulty: 'easy', durationMs: 300_000, hintsUsed: 0, finishedAt: NOW - 40 * DAY })
    await addRecord({ game: 'sudoku', difficulty: 'hard', durationMs: 900_000, hintsUsed: 0, finishedAt: NOW - 200 * DAY })
    renderDashboard()
    const sudokuTile = await screen.findByText('스도쿠 완료')
    // 기본 12주: 200일 전 기록 제외
    expect(sudokuTile.nextElementSibling).toHaveTextContent('2')
    expect(screen.getByRole('button', { name: '최근 12주' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: '최근 4주' }))
    expect(sudokuTile.nextElementSibling).toHaveTextContent('1')
    expect(within(screen.getByRole('table', { name: '난이도별 기록' })).getByRole('row', { name: /^입문 \(easy\)/ })).toHaveTextContent('2:00')

    fireEvent.click(screen.getByRole('button', { name: '전체' }))
    expect(sudokuTile.nextElementSibling).toHaveTextContent('3')

    // 활동 칸: 탭으로 들어오는 칸은 하나(오늘), 방향키 ↑ 로 어제 → 내역 툴팁
    const grid = screen.getByRole('group', { name: /방향키로 날짜/ })
    const focusable = grid.querySelectorAll('[tabindex="0"]')
    expect(focusable).toHaveLength(1)
    expect(focusable[0]).toHaveAttribute('data-date', '2026-12-19')
    fireEvent.keyDown(grid, { key: 'ArrowUp' })
    expect(screen.getByText('2026-12-18 · 스도쿠 1 · 가쿠로 0 · 퍼즐 0 · 대국 0')).toBeInTheDocument()

    // 추이 차트: ← 로 마지막 주부터 읽기, 범례로 계열 끄기
    const chart = screen.getByRole('group', { name: /스도쿠 풀이 시간 중앙값/ })
    fireEvent.keyDown(chart, { key: 'ArrowLeft' })
    expect(within(chart).getByRole('status')).toHaveTextContent(/12\/14 주/)
    fireEvent.click(screen.getByRole('button', { name: '중급' }))
    expect(screen.getByRole('button', { name: '중급' })).toHaveAttribute('aria-pressed', 'false')

    // 표 보기
    const toggles = screen.getAllByRole('button', { name: '표' })
    fireEvent.click(toggles[1])
    expect(screen.getByRole('columnheader', { name: '주 (월요일)' })).toBeInTheDocument()
  })

  it('전체 초기화는 확인 후 기록을 지운다', async () => {
    await addRecord({ game: 'sudoku', difficulty: 'easy', durationMs: 1, hintsUsed: 0, finishedAt: NOW })
    const confirm = vi.spyOn(window, 'confirm')
    renderDashboard()
    await screen.findByText('스도쿠 완료')

    confirm.mockReturnValueOnce(false)
    fireEvent.click(screen.getByRole('button', { name: /전체 초기화/ }))
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1))
    expect(await listRecords()).toHaveLength(1)

    confirm.mockReturnValueOnce(true)
    fireEvent.click(screen.getByRole('button', { name: /전체 초기화/ }))
    expect(await screen.findByText('기록을 모두 지웠습니다.')).toBeInTheDocument()
    expect(await screen.findByText(/아직 기록이 없습니다/)).toBeInTheDocument()
    expect(await listRecords()).toHaveLength(0)
    confirm.mockRestore()
  })

  it('/stats 경로에서 대시보드를 연다', async () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/stats'] })
    render(<RouterProvider router={router} />)
    expect(await screen.findByRole('heading', { name: '풀이 기록' })).toBeInTheDocument()
  })

  it('가쿠로 기록을 타일·난이도 표·기법 숙련도에 보여 준다', async () => {
    await addRecord({ game: 'kakuro', difficulty: 'medium', durationMs: 240_000, hintsUsed: 0, finishedAt: NOW, techniques: ['single', 'uniqueCombo', 'comboElimination'] })
    await addRecord({ game: 'kakuro', difficulty: 'medium', durationMs: 360_000, hintsUsed: 1, finishedAt: NOW - DAY, techniques: ['single', 'requiredDigit'] })
    renderDashboard()
    expect((await screen.findByText('가쿠로 완료')).nextElementSibling).toHaveTextContent('2')
    const section = screen.getByRole('region', { name: '가쿠로' })
    expect(within(section).getByRole('row', { name: /^초급 \(medium\)/ })).toHaveTextContent('4:00')
    const mastery = within(section).getByRole('list', { name: '가쿠로 기법별 힌트 없이 푼 비율' })
    expect(within(mastery).getAllByRole('listitem')).toHaveLength(4)
    expect(within(mastery).getAllByRole('link', { name: '연습' })[0]).toHaveAttribute('href', '/kakuro/play/easy')
    // 활동 칸: 어제로 갔다가 오늘로 돌아오면 오늘 내역 툴팁
    const grid = screen.getByRole('group', { name: /방향키로 날짜/ })
    fireEvent.keyDown(grid, { key: 'ArrowUp' })
    fireEvent.keyDown(grid, { key: 'ArrowDown' })
    expect(screen.getByText('2026-12-19 · 스도쿠 0 · 가쿠로 1 · 퍼즐 0 · 대국 0')).toBeInTheDocument()
  })
})
