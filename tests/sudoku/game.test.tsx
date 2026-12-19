import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import pool from '../../src/data/sudoku-pool.json'
import type { SudokuPuzzle } from '../../src/core/sudoku/generator'
import { bit, parseValues } from '../../src/core/sudoku/grid'
import { formatTime, startGame } from '../../src/features/sudoku/gameActions'
import { useSudokuGame, visibleCandidates } from '../../src/features/sudoku/useSudokuGame'
import { clearProgress, listRecords, loadProgress } from '../../src/lib/storage'
import { routes } from '../../src/routes'

const puzzle = pool.medium[0] as SudokuPuzzle
const solution = parseValues(puzzle.solution)
const game = () => useSudokuGame.getState()
/** 첫 번째 빈칸 */
const firstEmpty = () => game().values.indexOf(0)

describe('스도쿠 게임 스토어', () => {
  beforeEach(async () => {
    await clearProgress('sudoku')
    game().start(puzzle)
    if (game().noteMode) game().toggleNoteMode()
    if (game().autoCandidates) game().toggleAutoCandidates()
  })

  it('주어진 칸은 바꿀 수 없다', () => {
    const givenCell = game().given.indexOf(true)
    game().select(givenCell)
    game().input(solution[givenCell] === 1 ? 2 : 1)
    expect(game().values[givenCell]).toBe(solution[givenCell])
  })

  it('입력 → 실행 취소 → 다시 실행', () => {
    const cell = firstEmpty()
    game().select(cell)
    game().input(solution[cell])
    expect(game().values[cell]).toBe(solution[cell])
    game().undo()
    expect(game().values[cell]).toBe(0)
    game().redo()
    expect(game().values[cell]).toBe(solution[cell])
  })

  it('같은 숫자를 다시 누르면 지운다', () => {
    const cell = firstEmpty()
    game().select(cell)
    game().input(5)
    game().input(5)
    expect(game().values[cell]).toBe(0)
  })

  it('메모 모드: 후보 토글, 값 입력 시 피어 메모에서 제거', () => {
    const cell = firstEmpty()
    const d = solution[cell]
    // 같은 행의 다른 빈칸에 메모
    const peer = game().values.findIndex((v, i) => v === 0 && i !== cell && Math.floor(i / 9) === Math.floor(cell / 9))
    game().toggleNoteMode()
    game().select(peer)
    game().input(d)
    expect(game().notes[peer] & bit(d)).toBeTruthy()
    game().toggleNoteMode()
    game().select(cell)
    game().input(d)
    expect(game().notes[peer] & bit(d)).toBe(0)
  })

  it('자동 후보는 값으로 계산한 후보를 보여 준다', () => {
    game().toggleAutoCandidates()
    const cands = visibleCandidates(game())
    const cell = firstEmpty()
    expect(cands[cell] & bit(solution[cell])).toBeTruthy()
  })

  it('힌트 3단계 → 적용하면 상태가 진전된다', () => {
    game().nextHintStage()
    expect(game().hintStage).toBe(1)
    expect(game().hintsUsed).toBe(1)
    game().nextHintStage()
    game().nextHintStage()
    expect(game().hintStage).toBe(3)
    const step = game().hint!.step!
    game().applyHint()
    for (const p of step.placements) expect(game().values[p.cell]).toBe(p.digit)
    for (const e of step.eliminations) expect(game().notes[e.cell] & bit(e.digit)).toBe(0)
    expect(game().hint).toBeNull()
  })

  it('힌트만 반복 적용해도 끝까지 풀리고 기록이 남는다', async () => {
    for (let k = 0; k < 400 && game().status === 'playing'; k++) {
      game().nextHintStage()
      game().nextHintStage()
      game().nextHintStage()
      game().applyHint()
    }
    expect(game().status).toBe('solved')
    expect(game().values).toEqual(solution)
    await waitFor(async () => expect((await listRecords('sudoku')).length).toBeGreaterThan(0))
    // Phase 4: 기록에 문제의 사용 기법이 함께 남는다
    const last = (await listRecords('sudoku')).at(-1)
    expect(last?.techniques).toEqual(game().puzzle?.techniques)
  })

  it('진행 상태를 저장하고 이어서 풀 수 있다', async () => {
    const cell = firstEmpty()
    game().select(cell)
    game().input(solution[cell])
    await waitFor(async () => expect((await loadProgress<{ values: number[] }>('sudoku'))?.values[cell]).toBe(solution[cell]))
    // 화면을 새로 연 것처럼 스토어를 비운 뒤 같은 난이도로 시작하면 이어서 푼다
    useSudokuGame.setState({ status: 'idle', values: [], puzzle: null })
    await startGame('medium')
    expect(game().puzzle!.givens).toBe(puzzle.givens)
    expect(game().values[cell]).toBe(solution[cell])
    // 다른 난이도는 새 판
    await startGame('easy')
    expect(game().puzzle!.difficulty).toBe('easy')
  })

  it('시간 표시', () => {
    expect(formatTime(65_000)).toBe('01:05')
  })
})

describe('스도쿠 화면', () => {
  it('풀이 화면을 렌더링하고 키보드로 입력한다', async () => {
    await clearProgress('sudoku')
    const router = createMemoryRouter(routes, { initialEntries: ['/sudoku/play/easy'] })
    render(<RouterProvider router={router} />)
    await screen.findByRole('grid', { name: '스도쿠 보드' })
    const cell = firstEmpty()
    const target = solution[cell]
    act(() => game().select(cell))
    fireEvent.keyDown(window, { key: String(target) })
    expect(game().values[cell]).toBe(target)
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
    expect(game().values[cell]).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: '힌트 (H)' }))
    expect(await screen.findByText('힌트 1/3')).toBeInTheDocument()
  })
})
