import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { routes } from '../src/routes'

/** 주어진 경로로 앱을 렌더링한다. */
function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

describe('routes', () => {
  it('홈에 목차와 바로가기를 표시한다', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/판을 읽는\s*연습장/)
    // 목차 줄: 게임 이름이 허브로, 바로가기가 학습·퍼즐로 이동한다
    expect(screen.getByRole('heading', { level: 3, name: '체스' }).querySelector('a')).toHaveAttribute('href', '/chess')
    const chessLinks = screen.getByRole('navigation', { name: '체스 바로가기' })
    expect(chessLinks.querySelector('a[href="/chess/puzzles"]')).toHaveTextContent('퍼즐')
    // 헤더 내비게이션 링크
    const nav = screen.getByRole('navigation', { name: '주 메뉴' })
    expect(nav.querySelector('a[href="/chess"]')).toHaveTextContent('체스')
  })

  it('게임 페이지에 난이도 링크를 표시한다', () => {
    renderAt('/sudoku')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('스도쿠')
    // 난이도는 한국어 이름과 영문 id 를 함께 표시한다
    expect(screen.getByRole('link', { name: /최강\s*expert/ })).toHaveAttribute('href', '/sudoku/play/expert')
    expect(screen.getByRole('link', { name: '문서 10편 전체 보기' })).toHaveAttribute('href', '/sudoku/learn')
  })

  it('알 수 없는 게임·난이도는 404 화면을 표시한다', () => {
    renderAt('/tetris')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('페이지를 찾을 수 없습니다')
  })

  it('잘못된 난이도는 404 화면을 표시한다', () => {
    renderAt('/chess/play/impossible')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('페이지를 찾을 수 없습니다')
  })

  it('라이선스 페이지에 GPL 고지를 표시한다', () => {
    renderAt('/licenses')
    expect(screen.getByText(/GPL-3.0-or-later/)).toBeInTheDocument()
  })
})
