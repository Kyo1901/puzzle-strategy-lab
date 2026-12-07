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
  it('홈에 게임 카드를 표시한다', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('퍼즐·전략 게임 학습실')
    // 카드 전체가 링크이며 게임 상세로 이동한다
    expect(screen.getByRole('heading', { level: 2, name: '체스' }).closest('a')).toHaveAttribute('href', '/chess')
    // 헤더 내비게이션 링크
    expect(screen.getByRole('link', { name: '체스' })).toHaveAttribute('href', '/chess')
  })

  it('게임 페이지에 난이도 링크를 표시한다', () => {
    renderAt('/sudoku')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('스도쿠')
    expect(screen.getByRole('link', { name: 'expert' })).toHaveAttribute('href', '/sudoku/play/expert')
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
