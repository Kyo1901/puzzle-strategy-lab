import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gameSkinKey, THEME_STORAGE_KEY } from '../../src/lib/appearance'
import { addRecord, clearAll, listRecords } from '../../src/lib/storage'
import { routes } from '../../src/routes'

/** 설정 화면을 라우터째 띄운다 */
function renderSettings() {
  const router = createMemoryRouter(routes, { initialEntries: ['/settings'] })
  render(<RouterProvider router={router} />)
}

beforeEach(async () => {
  await clearAll()
  localStorage.clear()
  document.documentElement.dataset.theme = 'light'
  document.documentElement.dataset.skin = 'notebook'
})

afterEach(() => vi.restoreAllMocks())

describe('설정 화면 (/settings)', () => {
  it('헤더 톱니 링크와 세 구역을 보여 준다', async () => {
    renderSettings()
    expect(await screen.findByRole('heading', { level: 1, name: '설정' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '설정' })).toHaveAttribute('href', '/settings')
    for (const name of ['디자인', '명암', '기록 데이터']) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
    // 이 빌드에 있는 스킨만 선택지로 나온다
    expect(screen.getByRole('radio', { name: /모눈 연습장/ })).toBeChecked()
  })

  it('명암: 다크 → 시스템 설정 따르기로 되돌리면 저장값을 지운다', async () => {
    renderSettings()
    fireEvent.click(await screen.findByRole('radio', { name: /^다크/ }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    // 헤더 토글도 같은 상태를 본다
    expect(screen.getByRole('button', { name: '라이트 모드로 전환' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: /시스템 설정 따르기/ }))
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
    expect(document.documentElement.dataset.theme).toBe('light') // jsdom 시스템 기본값
    expect(screen.getByRole('radio', { name: /시스템 설정 따르기/ })).toBeChecked()
  })

  it('헤더 토글로 바꾸면 설정 화면 선택도 따라온다', async () => {
    renderSettings()
    fireEvent.click(await screen.findByRole('button', { name: '다크 모드로 전환' }))
    expect(screen.getByRole('radio', { name: /^다크/ })).toBeChecked()
  })

  it('디자인 탭: 게임 탭에서 고른 스킨은 그 게임 화면에만 적용된다', async () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/settings'] })
    render(<RouterProvider router={router} />)

    const chessTab = await screen.findByRole('tab', { name: '체스' })
    expect(screen.getByRole('tab', { name: '공통' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(chessTab)
    expect(chessTab).toHaveAttribute('aria-selected', 'true')
    // 게임 탭 기본값은 공통 따르기
    expect(screen.getByRole('radio', { name: /공통 설정 따르기/ })).toBeChecked()

    fireEvent.click(screen.getByRole('radio', { name: /클럽 테이블/ }))
    expect(localStorage.getItem(gameSkinKey('chess'))).toBe('club')
    // 설정 화면 자체는 공통 스킨 그대로
    expect(document.documentElement.dataset.skin).toBe('notebook')

    // 방향키로 다음 탭(가쿠로)
    fireEvent.keyDown(chessTab, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: '가쿠로' })).toHaveAttribute('aria-selected', 'true')

    // 체스 화면으로 가면 클럽, 홈으로 오면 다시 모눈
    await router.navigate('/chess')
    await waitFor(() => expect(document.documentElement.dataset.skin).toBe('club'))
    await router.navigate('/')
    await waitFor(() => expect(document.documentElement.dataset.skin).toBe('notebook'))
  })

  it('전체 초기화는 확인 후 기록을 지운다', async () => {
    await addRecord({ game: 'sudoku', difficulty: 'easy', durationMs: 1, hintsUsed: 0, finishedAt: 1 })
    const confirm = vi.spyOn(window, 'confirm')
    renderSettings()
    const reset = await screen.findByRole('button', { name: /전체 초기화/ })

    confirm.mockReturnValueOnce(false)
    fireEvent.click(reset)
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1))
    expect(await listRecords()).toHaveLength(1)

    confirm.mockReturnValueOnce(true)
    fireEvent.click(reset)
    expect(await screen.findByText('기록을 모두 지웠습니다.')).toBeInTheDocument()
    expect(await listRecords()).toHaveLength(0)
  })

  it('기록 페이지는 백업 대신 설정 링크를 둔다', async () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/stats'] })
    render(<RouterProvider router={router} />)
    await screen.findByRole('heading', { name: '풀이 기록' })
    expect(screen.queryByRole('button', { name: /내보내기/ })).toBeNull()
    expect(screen.getAllByRole('link', { name: '설정' }).some((a) => a.getAttribute('href') === '/settings')).toBe(true)
  })
})
