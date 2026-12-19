import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Chess } from 'chess.js'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { parseBestMove, StockfishEngine, type EngineWorker } from '../../src/core/chess/engine'
import { ENGINE_LEVELS } from '../../src/core/chess/levels'
import EngineGame, { type GameEngine } from '../../src/features/chess/play/EngineGame'
import { outcomeOf, rebuild, takeBack, toPgn, viewOf, type SavedGame } from '../../src/features/chess/play/gameState'
import { clearProgress } from '../../src/lib/storage'

/** UCI 명령에 정해진 답을 하는 가짜 Worker */
class FakeWorker implements EngineWorker {
  sent: string[] = []
  onmessage: ((event: MessageEvent<string>) => void) | null = null
  postMessage(message: string) {
    this.sent.push(message)
    const reply = message === 'uci' ? 'id name Fake\nuciok' : message === 'isready' ? 'readyok' : message.startsWith('go') ? 'info depth 1\nbestmove e7e5 ponder g1f3' : undefined
    if (reply) queueMicrotask(() => this.onmessage?.({ data: reply } as MessageEvent<string>))
  }
  terminate() {}
}

describe('StockfishEngine (UCI 래퍼)', () => {
  it('핸드셰이크 후 난이도 설정과 함께 수를 요청한다', async () => {
    const worker = new FakeWorker()
    const engine = new StockfishEngine(() => worker)
    const move = await engine.bestMove('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', ENGINE_LEVELS.easy)
    expect(move).toEqual({ from: 'e7', to: 'e5', promotion: undefined })
    expect(worker.sent.slice(0, 2)).toEqual(['uci', 'isready'])
    expect(worker.sent).toContain('setoption name Skill Level value 0')
    expect(worker.sent.at(-1)).toBe('go movetime 100 depth 1')
  })

  it('bestmove 읽기', () => {
    expect(parseBestMove('bestmove e7e8q ponder a1a2')).toEqual({ from: 'e7', to: 'e8', promotion: 'q' })
    expect(parseBestMove('bestmove (none)')).toBeUndefined()
  })
})

describe('대국 상태', () => {
  const base: SavedGame = { difficulty: 'easy', color: 'white', moves: [], startedAt: Date.UTC(2026, 11, 18) }

  it('체크메이트·기권·스테일메이트 결과', () => {
    expect(viewOf({ ...base, moves: ['f3', 'e5', 'g4', 'Qh4#'] }).outcome).toEqual({ kind: 'checkmate', winner: 'black' })
    expect(viewOf({ ...base, resigned: 'white' }).outcome).toEqual({ kind: 'resign', winner: 'black' })
    expect(outcomeOf(new Chess('k7/2Q5/1K6/8/8/8/8/8 b - - 0 1'))).toEqual({ kind: 'draw', reason: '스테일메이트' })
  })

  it('되돌리기: 엔진 수 + 내 수 한 쌍, 엔진이 안 뒀으면 내 수만', () => {
    expect(takeBack({ ...base, moves: ['e4', 'e5', 'Nf3', 'Nc6'] })).toEqual(['e4', 'e5'])
    expect(takeBack({ ...base, moves: ['e4', 'e5', 'Nf3'] })).toEqual(['e4', 'e5'])
    expect(takeBack({ ...base, color: 'black', moves: ['e4', 'e5', 'Nf3'] })).toEqual(['e4'])
    expect(takeBack({ ...base, color: 'black', moves: ['e4'] })).toEqual(['e4'])
  })

  it('PGN 머리말과 결과', () => {
    const pgn = toPgn({ ...base, moves: ['f3', 'e5', 'g4', 'Qh4#'] }, 'Stockfish 19 (입문)')
    expect(pgn).toContain('[White "나"]')
    expect(pgn).toContain('[Black "Stockfish 19 (입문)"]')
    expect(pgn).toContain('[Result "0-1"]')
    expect(pgn).toContain('1. f3 e5 2. g4 Qh4# 0-1')
    expect(rebuild(['e4']).fen()).toContain('4P3')
  })
})

/** 첫 번째 합법 수를 두는 가짜 엔진 */
function fakeEngine(): GameEngine {
  return {
    newGame: async () => {},
    bestMove: async (fen) => {
      const m = new Chess(fen).moves({ verbose: true }).find((x) => x.san === 'e5') ?? new Chess(fen).moves({ verbose: true })[0]
      return m && { from: m.from, to: m.to }
    },
    stop: () => {},
    dispose: () => {},
  }
}

const square = (name: string) => document.querySelector<HTMLElement>(`[data-square="${name}"]`)!
const fen = () => document.querySelector('[data-fen]')!.getAttribute('data-fen')!

describe('PC 대전 화면', () => {
  it('색 선택 → 내 수 → 엔진 응수 → 되돌리기 → 기권', async () => {
    await clearProgress('chess')
    render(
      <MemoryRouter>
        <EngineGame difficulty="easy" createEngine={fakeEngine} />
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: /백/ }))
    expect(screen.getByText(/내 차례/)).toBeInTheDocument()
    fireEvent.click(square('e2'))
    fireEvent.click(square('e4'))
    // 엔진이 e5 로 응수
    await waitFor(() => expect(fen()).toContain('4p3/4P3'))
    expect(screen.getByRole('list', { name: '기보' })).toHaveTextContent('1.e4e5')
    fireEvent.click(screen.getByRole('button', { name: /되돌리기/ }))
    expect(fen()).toMatch(/^rnbqkbnr\/pppppppp\/8\/8\/8\/8\/PPPPPPPP/)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: /기권/ })))
    expect(screen.getByText('패배 (기권)')).toBeInTheDocument()
  })
})
