/// <reference types="node" />
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChessExample } from '../../src/features/chess/learn/ChessExample'
import { ChessPuzzle } from '../../src/features/chess/learn/ChessPuzzle'
import { CHESS_DOCS, CHESS_GROUPS } from '../../src/features/chess/learn/docs'
import { replay } from '../../src/core/chess/notation'
import { judgeMove } from '../../src/core/chess/puzzle'
import { routes } from '../../src/routes'

/** 주어진 경로로 앱을 렌더링하고 라우터를 돌려준다. */
function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

/** react-chessboard 가 칸마다 붙이는 요소에서 칸 이름으로 찾기 */
function square(name: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-square="${name}"]`)
  if (!el) throw new Error(`칸 ${name} 없음`)
  return el
}

/** 보드의 현재 FEN (ChessBoard 가 data-fen 으로 노출) */
function boardFen(): string {
  return document.querySelector('[data-fen]')!.getAttribute('data-fen')!
}

describe('ChessExample', () => {
  it('수순을 한 수씩 넘기고 기보를 눌러 이동한다', () => {
    render(<ChessExample label="이탈리안" moves="1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5" arrows="c4-f7:g c5-f2:b" />)
    expect(screen.getByText('6/6')).toBeInTheDocument()
    // 마지막 위치에서만 화살표 범례
    expect(screen.getByText('내 공격·계획')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '처음 위치' }))
    expect(screen.getByText('0/6')).toBeInTheDocument()
    expect(boardFen()).toMatch(/^rnbqkbnr\/pppppppp\/8\/8\/8\/8\/PPPPPPPP\/RNBQKBNR w/)
    fireEvent.click(screen.getByRole('button', { name: '다음 수' }))
    expect(boardFen()).toContain('4P3')
    fireEvent.click(screen.getByRole('button', { name: 'Nf3' }))
    expect(screen.getByText('3/6')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nf3' })).toHaveAttribute('aria-current', 'step')
  })

  it('불법 수가 있으면 렌더링 단계에서 예외', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<ChessExample moves="e4 e4" />)).toThrow(/불법 수/)
    vi.restoreAllMocks()
  })
})

describe('ChessPuzzle', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('클릭으로 두기: 오답 → 다시, 정답 → 해설 공개', () => {
    render(
      <ChessPuzzle setup="1.f3 e5 2.g4" solution="Qh4#" goal="한 수로 체크메이트" hint="열린 대각선">
        해설 본문
      </ChessPuzzle>,
    )
    expect(screen.getByText('흑 차례')).toBeInTheDocument()
    // 오답: Qf6
    fireEvent.click(square('d8'))
    fireEvent.click(square('f6'))
    expect(screen.getByText(/다시 생각해 보세요/)).toBeInTheDocument()
    expect(screen.queryByText('해설 본문')).toBeNull()
    // 정답: Qh4#
    fireEvent.click(square('d8'))
    fireEvent.click(square('h4'))
    expect(screen.getByText(/정답입니다/)).toBeInTheDocument()
    expect(screen.getByText('해설 본문')).toBeInTheDocument()
  })

  it('상대 응수를 자동으로 둔 뒤 다음 수를 받는다', () => {
    render(<ChessPuzzle solution="e4 e5 Nf3" goal="기보대로" />)
    fireEvent.click(square('e2'))
    fireEvent.click(square('e4'))
    expect(screen.getByText(/상대가 두는 중/)).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(500))
    expect(boardFen()).toContain('4p3/4P3')
    fireEvent.click(square('g1'))
    fireEvent.click(square('f3'))
    expect(screen.getByText(/정답입니다/)).toBeInTheDocument()
  })

  it('힌트 2단계는 움직일 기물을 강조, 정답 보기는 수순 끝 위치', () => {
    render(<ChessPuzzle setup="1.f3 e5 2.g4" solution="Qh4#" goal="메이트" hint="열린 대각선" />)
    fireEvent.click(screen.getByRole('button', { name: '힌트' }))
    expect(screen.getByText(/열린 대각선/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '힌트' }))
    expect(screen.getByText(/움직일 기물을 표시/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '정답 보기' }))
    expect(boardFen()).toMatch(/^rnb1kbnr\/pppp1ppp\/8\/4p3\/6Pq\/5P2/)
    expect(screen.getByText(/정답:/)).toHaveTextContent('2...Qh4#')
  })
})

describe('체스 학습 문서', () => {
  it('목록 화면에 영역별 문서를 표시한다', () => {
    renderAt('/chess/learn')
    return waitFor(() => {
      for (const group of CHESS_GROUPS) expect(screen.getByRole('heading', { level: 2, name: group.title })).toBeInTheDocument()
      for (const doc of CHESS_DOCS) expect(document.querySelector(`a[href="/chess/learn/${doc.slug}"]`)).toHaveTextContent(doc.title)
    })
  })

  // 문서 렌더링 = 모든 수순·화살표·퍼즐 정답이 chess.js 로 검증됨 (불법이면 예외 → 오류 화면)
  it.each(CHESS_DOCS.map((d) => [d.slug, d] as const))('%s 문서의 모든 예제가 렌더링된다', async (_slug, doc) => {
    // 문서 원문에서 예제 개수를 센다 (MDX 플러그인을 거치지 않도록 파일을 직접 읽음)
    const file = readFileSync(`${process.cwd()}/src/content/chess/${String(doc.no).padStart(2, '0')}-${doc.slug}.mdx`, 'utf8')
    const figures = (file.match(/<Chess(Example|Puzzle)\b/g) ?? []).length
    renderAt(`/chess/learn/${doc.slug}`)
    await screen.findByRole('heading', { level: 1, name: doc.title })
    await waitFor(() => expect(document.querySelectorAll('figure')).toHaveLength(figures))
    expect(figures).toBeGreaterThan(0)
  })

  // 문서 속 모든 문제를 정답 수순대로 두면 판정이 끝까지 "정답" 으로 이어지는지 확인
  it.each(CHESS_DOCS.map((d) => [d.slug, d] as const))('%s 문서의 문제는 정답 수순으로 풀린다', (_slug, doc) => {
    const file = readFileSync(`${process.cwd()}/src/content/chess/${String(doc.no).padStart(2, '0')}-${doc.slug}.mdx`, 'utf8')
    for (const tag of file.match(/<ChessPuzzle[^>]*>/g) ?? []) {
      const attr = (name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1]
      let fen = replay(attr('setup'), attr('fen')).fens.at(-1)!
      const line = replay(attr('solution'), fen)
      for (let ply = 0; ply < line.sans.length; ply += 2) {
        const [from, to] = line.lastMoves[ply]
        const verdict = judgeMove(fen, line.sans, ply, { from, to })
        expect(verdict.kind, `${doc.slug} ${tag}`).toBe('correct')
        if (verdict.kind !== 'correct') break
        fen = verdict.reply?.fen ?? verdict.move.fen
        expect(verdict.solved, tag).toBe(ply + 2 >= line.sans.length)
      }
    }
  })

  it('없는 문서는 404', async () => {
    renderAt('/chess/learn/nope')
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('페이지를 찾을 수 없습니다')
  })
})
