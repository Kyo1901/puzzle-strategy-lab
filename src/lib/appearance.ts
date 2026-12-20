/**
 * 화면 모양(스킨 × 명암) 결정·저장 유틸 (plan.md 15.3)
 *
 * - 스킨(data-skin): 디자인 전체. 지금은 'notebook'(모눈 연습장)만 포함하며,
 *   'club'·'tiles' 는 설정 화면(Phase 7)과 함께 추가한다.
 * - 명암(data-theme): 라이트/다크. 우선순위는 사용자가 토글로 고른 값(localStorage) > 시스템 설정.
 *
 * index.html 의 인라인 스크립트가 같은 규칙으로 첫 렌더 전에 적용해 깜빡임을 막는다.
 * 키 이름·기본값을 바꾸면 index.html 도 함께 고쳐야 한다.
 */

/** 명암 */
export type Theme = 'light' | 'dark'

/** 디자인 스킨 */
export type Skin = 'notebook' | 'club' | 'tiles'

/** 명암 localStorage 키 (기존 사용자 설정 유지를 위해 이름을 바꾸지 않는다) */
export const THEME_STORAGE_KEY = 'psl-theme'

/** 스킨 localStorage 키 */
export const SKIN_STORAGE_KEY = 'psl-skin'

/** 이 빌드에 포함된 스킨. 스킨을 추가할 때 여기와 src/styles/skins/ 만 늘린다. */
export const AVAILABLE_SKINS: readonly Skin[] = ['notebook']

/** 기본 스킨 */
export const DEFAULT_SKIN: Skin = 'notebook'

/** 저장된 명암 선택을 읽는다. 없거나 잘못된 값이면 null */
export function getStoredTheme(): Theme | null {
  const value = localStorage.getItem(THEME_STORAGE_KEY)
  return value === 'light' || value === 'dark' ? value : null
}

/** 시스템 설정 기준 명암 */
export function getSystemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** 현재 적용할 명암 */
export function resolveTheme(): Theme {
  return getStoredTheme() ?? getSystemTheme()
}

/**
 * 문서 루트에 명암을 적용한다.
 * @param theme 적용할 명암
 */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
}

/**
 * 사용자 명암 선택을 저장하고 적용한다.
 * @param theme 사용자가 고른 명암
 */
export function setTheme(theme: Theme): void {
  localStorage.setItem(THEME_STORAGE_KEY, theme)
  applyTheme(theme)
}

/**
 * 값이 이 빌드에서 쓸 수 있는 스킨인지 확인한다.
 * @param value 검사할 값
 */
export function isAvailableSkin(value: unknown): value is Skin {
  return AVAILABLE_SKINS.includes(value as Skin)
}

/** 현재 적용할 스킨. 저장값이 없거나 빌드에 없는 스킨이면 기본 스킨 */
export function resolveSkin(): Skin {
  const value = localStorage.getItem(SKIN_STORAGE_KEY)
  return isAvailableSkin(value) ? value : DEFAULT_SKIN
}

/**
 * 스킨을 저장하고 적용한다. 설정 화면(Phase 7)에서 사용.
 * @param skin 사용자가 고른 스킨
 */
export function setSkin(skin: Skin): void {
  if (!isAvailableSkin(skin)) return
  localStorage.setItem(SKIN_STORAGE_KEY, skin)
  document.documentElement.dataset.skin = skin
}
