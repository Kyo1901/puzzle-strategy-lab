import { fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { ThemeToggle } from '../src/components/ThemeToggle'
import {
  AVAILABLE_SKINS,
  gameFromPath,
  gameSkinKey,
  getGameSkin,
  resolveSkinFor,
  setCurrentGame,
  setGameSkin,
  SKIN_GAMES,
  getThemeChoice,
  resolveSkin,
  setThemeChoice,
  SKIN_INFO,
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
    localStorage.setItem(SKIN_STORAGE_KEY, 'neon')
    expect(resolveSkin()).toBe('notebook')
  })

  it('setSkin 은 빌드에 있는 스킨만 저장·적용한다', () => {
    setSkin('notebook')
    expect(document.documentElement.dataset.skin).toBe('notebook')
    expect(localStorage.getItem(SKIN_STORAGE_KEY)).toBe('notebook')

    setSkin('club')
    expect(document.documentElement.dataset.skin).toBe('club')
    expect(resolveSkin()).toBe('club')

    setSkin('neon' as Skin)
    expect(document.documentElement.dataset.skin).toBe('club')
  })

  it('setThemeChoice: 고른 값을 저장하고, system 은 저장값을 지운다', () => {
    setThemeChoice('dark')
    expect(getThemeChoice()).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')

    setThemeChoice('system')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
    expect(getThemeChoice()).toBe('system')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('index.html 인라인 스크립트의 스킨 허용 목록이 AVAILABLE_SKINS 와 같다', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8') // vitest 는 저장소 루트에서 실행
    const match = html.match(/var skins = (\[[^\]]*\])/)
    expect(match).not.toBeNull()
    expect(JSON.parse(match![1].replace(/'/g, '"'))).toEqual([...AVAILABLE_SKINS])
  })

  it('모든 빌드 스킨에 설정 화면용 이름이 있다', () => {
    for (const id of AVAILABLE_SKINS) expect(SKIN_INFO.some((s) => s.id === id)).toBe(true)
  })

  it('gameFromPath: 경로 첫 부분이 게임이면 그 게임', () => {
    expect(gameFromPath('/sudoku/play/easy')).toBe('sudoku')
    expect(gameFromPath('/chess')).toBe('chess')
    expect(gameFromPath('/kakuro/replay?p=abc')).toBe('kakuro')
    expect(gameFromPath('/')).toBeNull()
    expect(gameFromPath('/stats')).toBeNull()
    expect(gameFromPath('/settings')).toBeNull()
  })

  it('게임별 스킨: 정하면 그 게임 화면에만, 해제하면 공통을 따른다', () => {
    setSkin('club')
    setGameSkin('sudoku', 'tiles')
    expect(getGameSkin('sudoku')).toBe('tiles')
    expect(resolveSkinFor('sudoku')).toBe('tiles')
    expect(resolveSkinFor('chess')).toBe('club')
    expect(resolveSkinFor(null)).toBe('club')

    setCurrentGame('sudoku')
    expect(document.documentElement.dataset.skin).toBe('tiles')
    setCurrentGame(null)
    expect(document.documentElement.dataset.skin).toBe('club')

    setGameSkin('sudoku', null)
    expect(localStorage.getItem(gameSkinKey('sudoku'))).toBeNull()
    expect(resolveSkinFor('sudoku')).toBe('club')
  })

  it('index.html 인라인 스크립트가 appearance.ts 와 같은 규칙으로 스킨을 고른다', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')
    const code = html.match(/<script>([\s\S]*?)<\/script>/)![1]
    // 인라인 정규식의 게임 목록 = SKIN_GAMES
    expect(code).toContain(`(${SKIN_GAMES.join('|')})`)

    localStorage.setItem(SKIN_STORAGE_KEY, 'club')
    localStorage.setItem(gameSkinKey('chess'), 'tiles')
    const cases: [string, string][] = [
      ['', 'club'],
      ['#/stats', 'club'],
      ['#/chess', 'tiles'],
      ['#/chess/puzzles?x=1', 'tiles'],
      ['#/sudoku/play/easy', 'club'],
      ['#/chessboard', 'club'],
    ]
    for (const [hash, expected] of cases) {
      window.location.hash = hash
      new Function(code)()
      expect(document.documentElement.dataset.skin, hash).toBe(expected)
      expect(resolveSkinFor(gameFromPath(hash.slice(1)))).toBe(expected)
    }
    window.location.hash = ''
  })
})
