import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import pool from '../../src/data/sudoku-pool.json'
import type { SudokuPuzzle } from '../../src/core/sudoku/generator'
import { bit, parseValues } from '../../src/core/sudoku/grid'
import { formatTime, startGame } from '../../src/features/sudoku/gameActions'
import { useSudokuGame, visibleCandidates } from '../../src/features/sudoku/useSudokuGame'
import { clearAll, listRecords, loadProgress } from '../../src/lib/storage'
import { routes } from '../../src/routes'

const puzzle = pool.medium[0] as SudokuPuzzle
const solution = parseValues(puzzle.solution)
const game = () => useSudokuGame.getState()
/** 첫 번째 빈칸 */
const firstEmpty = () => game().values.indexOf(0)

describe('스도쿠 게임 스토어', () => {
  beforeEach(async () => {
    await clearAll()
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
    await waitFor(async () =>
      expect((await loadProgress<{ values: number[] }>('sudoku', 'medium'))?.values[cell]).toBe(solution[cell]),
    )
    // 화면을 새로 연 것처럼 스토어를 비운 뒤 같은 난이도로 시작하면 이어서 푼다
    useSudokuGame.setState({ status: 'idle', values: [], puzzle: null })
    await startGame('medium')
    expect(game().puzzle!.givens).toBe(puzzle.givens)
    expect(game().values[cell]).toBe(solution[cell])
    // 다른 난이도는 새 판
    await startGame('easy')
    expect(game().puzzle!.difficulty).toBe('easy')
  })

  it('다른 난이도·연습을 열어도 풀던 판은 그 난이도 칸에 남는다 (plan.md 18.5)', async () => {
    const cell = firstEmpty()
    game().select(cell)
    game().input(solution[cell])
    await waitFor(async () => expect(await loadProgress('sudoku', 'medium')).toBeDefined())
    // 입문 판을 열고 한 칸 풀기
    await startGame('easy')
    const easyGivens = game().puzzle!.givens
    const easyCell = firstEmpty()
    game().select(easyCell)
    game().input(parseValues(game().puzzle!.solution)[easyCell])
    // 기법 연습 판 열기 → 연습 칸에 저장
    await startGame('hard', false, { technique: 'xWing' })
    expect(game().slot).toBe('practice')
    await waitFor(async () => expect(await loadProgress('sudoku', 'practice')).toMatchObject({ source: { technique: 'xWing' } }))
    const practiceGivens = game().puzzle!.givens
    // 초급으로 돌아오면 풀던 판 그대로
    await startGame('medium')
    expect(game().puzzle!.givens).toBe(puzzle.givens)
    expect(game().values[cell]).toBe(solution[cell])
    // 입문도 그대로
    await startGame('easy')
    expect(game().puzzle!.givens).toBe(easyGivens)
    // 같은 기법 연습은 이어서, 다른 연습 출처는 새 판
    await startGame('hard', false, { technique: 'xWing' })
    expect(game().puzzle!.givens).toBe(practiceGivens)
  })

  it('완료하면 그 칸만 지운다', async () => {
    await startGame('easy')
    const e = game().values.indexOf(0)
    game().select(e)
    game().input(parseValues(game().puzzle!.solution)[e])
    await waitFor(async () => expect(await loadProgress('sudoku', 'easy')).toBeDefined())
    await startGame('medium')
    const sol = parseValues(game().puzzle!.solution)
    game().values.forEach((v, i) => {
      if (v === 0) {
        game().select(i)
        game().input(sol[i])
      }
    })
    expect(game().status).toBe('solved')
    await waitFor(async () => expect(await loadProgress('sudoku', 'medium')).toBeUndefined())
    expect(await loadProgress('sudoku', 'easy')).toBeDefined()
  })

  it('같은 칸을 다시 누르면 선택이 풀린다', () => {
    const cell = firstEmpty()
    game().tapCell(cell)
    expect(game().selected).toBe(cell)
    game().tapCell(cell)
    expect(game().selected).toBeNull()
  })

  it('숫자 고정: 누르는 칸마다 입력, 같은 칸을 다시 누르면 지움, 메모 모드면 메모', () => {
    const empties = game().values.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0)
    game().toggleLock(4)
    expect(game().lockedDigit).toBe(4)
    game().tapCell(empties[0])
    game().tapCell(empties[1])
    expect(game().values[empties[0]]).toBe(4)
    expect(game().values[empties[1]]).toBe(4)
    game().tapCell(empties[1])
    expect(game().values[empties[1]]).toBe(0)
    expect(game().selected).toBe(empties[1]) // 고정 중에는 해제 대신 입력이 우선
    game().toggleNoteMode()
    game().tapCell(empties[2])
    expect(game().notes[empties[2]] & bit(4)).toBeTruthy()
    // 다른 숫자로 옮기기 → 같은 숫자로 해제
    game().toggleLock(7)
    expect(game().lockedDigit).toBe(7)
    game().toggleLock(7)
    expect(game().lockedDigit).toBeNull()
  })

  it('숫자 고정: 9개를 다 채우면 고정이 풀린다', () => {
    const d = 1
    const targets = solution.map((v, i) => (v === d && game().values[i] === 0 ? i : -1)).filter((i) => i >= 0)
    game().toggleLock(d)
    for (const c of targets) game().tapCell(c)
    expect(game().values.filter((v) => v === d)).toHaveLength(9)
    expect(game().lockedDigit).toBeNull()
  })

  it('시간 표시', () => {
    expect(formatTime(65_000)).toBe('01:05')
  })
})

describe('스도쿠 화면', () => {
  it('숫자판을 길게 누르면 고정되고, 짧게 누르면 풀린다 (Esc도 해제)', async () => {
    await clearAll()
    const router = createMemoryRouter(routes, { initialEntries: ['/sudoku/play/easy'] })
    render(<RouterProvider router={router} />)
    await screen.findByRole('grid', { name: '스도쿠 보드' })
    act(() => {
      if (game().lockedDigit !== null) game().toggleLock(game().lockedDigit!)
    })
    const d = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((x) => game().values.filter((v) => v === x).length < 9)!
    const button = screen.getByRole('button', { name: new RegExp(`^${d} 입력`) })
    fireEvent.pointerDown(button, { button: 0 })
    await act(() => new Promise((r) => setTimeout(r, 500)))
    fireEvent.pointerUp(button)
    fireEvent.click(button, { detail: 1 }) // 길게 누른 뒤 따라오는 click 은 무시
    expect(game().lockedDigit).toBe(d)
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(new RegExp(`${d} 고정 중`))).toBeInTheDocument()
    fireEvent.click(button, { detail: 1 })
    expect(game().lockedDigit).toBeNull()
    act(() => game().toggleLock(d))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(game().lockedDigit).toBeNull()
  })

  it('풀이 화면을 렌더링하고 키보드로 입력한다', async () => {
    await clearAll()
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
