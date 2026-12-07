import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ThemeToggle } from '../src/components/ThemeToggle'
import { resolveTheme, THEME_STORAGE_KEY } from '../src/lib/theme'

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('저장된 값이 없으면 시스템 설정을 따른다 (jsdom 기본: light)', () => {
    expect(resolveTheme()).toBe('light')
  })

  it('저장된 사용자 선택을 우선한다', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    expect(resolveTheme()).toBe('dark')
  })

  it('토글하면 테마를 바꾸고 저장한다', () => {
    render(<ThemeToggle />)
    fireEvent.click(screen.getByRole('button', { name: '다크 모드로 전환' }))

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(screen.getByRole('button', { name: '라이트 모드로 전환' })).toBeInTheDocument()
  })
})
