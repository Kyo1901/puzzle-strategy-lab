import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ThemeToggle } from '../src/components/ThemeToggle'
import {
  resolveSkin,
  resolveTheme,
  setSkin,
  SKIN_STORAGE_KEY,
  THEME_STORAGE_KEY,
  type Skin,
} from '../src/lib/appearance'

describe('appearance', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    delete document.documentElement.dataset.skin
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

  it('저장된 스킨이 없으면 기본 스킨(notebook)', () => {
    expect(resolveSkin()).toBe('notebook')
  })

  it('이 빌드에 없는 스킨이 저장돼 있으면 기본 스킨으로 돌아간다', () => {
    localStorage.setItem(SKIN_STORAGE_KEY, 'club')
    expect(resolveSkin()).toBe('notebook')
  })

  it('setSkin 은 빌드에 있는 스킨만 저장·적용한다', () => {
    setSkin('notebook')
    expect(document.documentElement.dataset.skin).toBe('notebook')
    expect(localStorage.getItem(SKIN_STORAGE_KEY)).toBe('notebook')

    setSkin('tiles' as Skin)
    expect(document.documentElement.dataset.skin).toBe('notebook')
  })
})
