/**
 * 테마(라이트/다크) 결정·저장 유틸.
 * 우선순위: 사용자가 토글로 고른 값(localStorage) > 시스템 설정(prefers-color-scheme)
 * index.html 의 인라인 스크립트가 같은 규칙으로 첫 렌더 전에 적용해 깜빡임을 막는다.
 */

export type Theme = 'light' | 'dark'

/** localStorage 키 (index.html 인라인 스크립트와 동일해야 함) */
export const THEME_STORAGE_KEY = 'psl-theme'

/** 저장된 사용자 선택을 읽는다. 없거나 잘못된 값이면 null */
export function getStoredTheme(): Theme | null {
  const value = localStorage.getItem(THEME_STORAGE_KEY)
  return value === 'light' || value === 'dark' ? value : null
}

/** 시스템 설정 기준 테마 */
export function getSystemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** 현재 적용할 테마 */
export function resolveTheme(): Theme {
  return getStoredTheme() ?? getSystemTheme()
}

/**
 * 문서 루트에 테마를 적용한다.
 * @param theme 적용할 테마
 */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
}

/**
 * 사용자 선택을 저장하고 적용한다.
 * @param theme 사용자가 고른 테마
 */
export function setTheme(theme: Theme): void {
  localStorage.setItem(THEME_STORAGE_KEY, theme)
  applyTheme(theme)
}
