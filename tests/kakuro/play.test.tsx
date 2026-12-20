import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import type { KakuroPuzzle } from '../../src/core/kakuro/board'
import { bit } from '../../src/core/kakuro/combos'
import { boardOf } from '../../src/core/kakuro/module'
import easy from '../../src/data/kakuro/easy.json'
import { autoCandidates, moveWhite, runCombos } from '../../src/features/kakuro/candidates'
import { pickNext, startKakuro } from '../../src/features/kakuro/gameActions'
import { SOLVED_KEY, useKakuroGame } from '../../src/features/kakuro/useKakuroGame'
import { clearAll, listRecords, loadProgress, loadValue } from '../../src/lib/storage'
import { routes } from '../../src/routes'

const set = easy as unknown as KakuroPuzzle[]
const puzzle = set[0]
const { board, solution } = boardOf(puzzle)
const game = () => useKakuroGame.getState()

describe('가쿠로 화면 계산', () => {
  it('자동 후보는 런 조합의 합집합을 교차한다 (정답 숫자는 항상 남는다)', () => {
    const cands = autoCandidates(board, new Array(board.rows * board.cols).fill(0))
    for (const c of board.cells) expect(cands[c] & bit(solution[c])).toBeTruthy()
    // 2칸 합 3 같은 고유 조합 런이 있으면 그 칸은 {1,2} 로 줄어든다
    const tight = board.runs.find((r) => r.cells.length === 2 && (r.sum === 3 || r.sum === 17))
    if (tight) for (const c of tight.cells) expect(cands[c] & ~(r3or17(tight.sum))).toBe(0)
  })

  it('방향키 이동은 흑칸을 건너뛰고 가장자리에서 멈춘다', () => {
    const first = board.cells[0]
    expect(moveWhite(board, null, 0, 1)).toBe(first)
    expect(moveWhite(board, first, -1, 0)).toBe(first)
    const right = moveWhite(board, first, 0, 1)
    expect(board.white[right]).toBe(true)
  })

  it('조합 도우미: 놓인 숫자와 맞지 않는 조합은 fits=false', () => {
    const run = board.runs[0]
    const values = new Array(board.rows * board.cols).fill(0)
    values[run.cells[0]] = solution[run.cells[0]]
    const r = runCombos(run, values, autoCandidates(board, values))
    expect(r.rows.some((x) => x.fits)).toBe(true)
    for (const x of r.rows) if (!(x.mask & bit(solution[run.cells[0]]))) expect(x.fits).toBe(false)
  })

  it('다음 판: 안 푼 첫 판, 모두 풀었으면 방금 판 제외', () => {
    expect(pickNext(set, []).id).toBe(set[0].id)
    expect(pickNext(set, [set[0].id]).id).toBe(set[1].id)
    expect(pickNext(set, [], set[0].id).id).toBe(set[1].id)
    const all = set.map((p) => p.id)
    expect(pickNext(set, all, set[0].id, () => 0).id).toBe(set[1].id)
  })
})

/** 2칸 고유 조합 마스크 */
function r3or17(sum: number) {
  return sum === 3 ? bit(1) | bit(2) : bit(8) | bit(9)
}

describe('가쿠로 게임 스토어', () => {
  beforeEach(async () => {
    await clearAll()
    game().start(puzzle)
    if (game().noteMode) game().toggleNoteMode()
    if (game().autoCandidates) game().toggleAutoCandidates()
  })

  it('칸 다시 누르기 = 선택 해제, 숫자 고정 = 누르는 칸마다 입력 (흑칸은 무시)', () => {
    const [a, b] = board.cells
    game().tapCell(a)
    expect(game().selected).toBe(a)
    game().tapCell(a)
    expect(game().selected).toBeNull()
    game().toggleLock(3)
    game().tapCell(a)
    game().tapCell(b)
    expect([game().values[a], game().values[b]]).toEqual([3, 3])
    game().tapCell(0) // 흑칸
    expect(game().selected).toBe(b)
  })

  it('흑칸은 선택되지 않고, 입력·실행 취소·다시 실행이 된다', () => {
    game().select(0)
    expect(game().selected).toBeNull()
    const cell = board.cells[0]
    game().select(cell)
    game().input(solution[cell])
    expect(game().values[cell]).toBe(solution[cell])
    game().undo()
    expect(game().values[cell]).toBe(0)
    game().redo()
    expect(game().values[cell]).toBe(solution[cell])
  })

  it('값을 놓으면 같은 런 메모에서 그 숫자가 지워진다', () => {
    const [a, b] = board.runs[0].cells
    const d = solution[a]
    game().toggleNoteMode()
    game().select(b)
    game().input(d)
    expect(game().notes[b] & bit(d)).toBeTruthy()
    game().toggleNoteMode()
    game().select(a)
    game().input(d)
    expect(game().notes[b] & bit(d)).toBe(0)
  })

  it('힌트 3단계 → 적용하면 진전이 생긴다', () => {
    game().nextHintStage()
    expect(game().hintStage).toBe(1)
    expect(game().hint?.kind).toBe('step')
    game().nextHintStage()
    game().nextHintStage()
    const before = JSON.stringify([game().values, game().notes])
    game().applyHint()
    expect(JSON.stringify([game().values, game().notes])).not.toBe(before)
    expect(game().hintsUsed).toBe(1)
  })

  it('다 채우면 완료: 기록·푼 목록 저장, 진행 삭제', async () => {
    for (const c of board.cells) {
      game().select(c)
      game().input(solution[c])
    }
    expect(game().status).toBe('solved')
    await waitFor(async () => expect(await listRecords('kakuro')).toHaveLength(1))
    const [rec] = await listRecords('kakuro')
    expect(rec.techniques).toEqual(puzzle.techniques)
    await waitFor(async () => expect(await loadValue<string[]>(SOLVED_KEY)).toEqual([puzzle.id]))
    expect(await loadProgress('kakuro', 'easy')).toBeUndefined()
  })

  it('저장된 진행을 이어서 푼다', async () => {
    const cell = board.cells[0]
    game().select(cell)
    game().input(solution[cell])
    await waitFor(async () => expect(await loadProgress('kakuro', 'easy')).toBeDefined())
    game().start(set[1])
    await act(() => startKakuro('easy'))
    // start(set[1]) 이 진행을 덮어썼으므로 set[1] 로 이어 푼다
    expect(game().puzzle?.id).toBe(set[1].id)
    await act(() => startKakuro('easy', true))
    expect(game().puzzle?.id).not.toBe(set[1].id)
  })
})

describe('가쿠로 풀이 화면', () => {
  beforeEach(() => clearAll())

  it('/kakuro/play/easy: 보드·조합 도우미·키보드 입력', async () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/kakuro/play/easy'] })
    render(<RouterProvider router={router} />)
    const grid = await screen.findByRole('grid', { name: '가쿠로 보드' })
    expect(game().puzzle?.id).toBe(set[0].id)
    const cell = board.cells[0]
    const name = `R${Math.floor(cell / board.cols) + 1}C${(cell % board.cols) + 1}`
    fireEvent.mouseDown(within(grid).getByRole('gridcell', { name: `${name} 빈칸` }))
    // 조합 도우미에 가로·세로 두 런
    expect(screen.getAllByRole('region', { name: /조합$/ })).toHaveLength(2)
    fireEvent.keyDown(window, { key: String(solution[cell]) })
    expect(within(grid).getByRole('gridcell', { name: `${name} ${solution[cell]}` })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'h' })
    expect(await screen.findByText(/힌트 1\/3/)).toBeInTheDocument()
  })

  it('가쿠로 게임 페이지가 활성화되어 있다', async () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/kakuro'] })
    render(<RouterProvider router={router} />)
    expect(await screen.findByRole('link', { name: /입문\s*easy/ })).toHaveAttribute('href', '/kakuro/play/easy')
  })
})
