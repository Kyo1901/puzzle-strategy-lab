/**
 * 화면 모양(스킨 × 명암) 결정·저장 유틸 (plan.md 15.3)
 *
 * - 스킨(data-skin): 디자인 전체. 'notebook'(모눈 연습장)이 기본이며,
 *   'club'(클럽 테이블, 7b), 'tiles'(숫자 타일, 7c)를 설정 화면에서 고른다 (plan.md 16).
 * - 명암(data-theme): 라이트/다크. 우선순위는 사용자가 고른 값(localStorage) > 시스템 설정.
 *   설정 화면에서 '시스템'을 고르면 저장값을 지워 다시 시스템 설정을 따른다.
 * - 게임별 스킨(plan.md 16.10): 스도쿠·체스·가쿠로 화면은 게임별 값(psl-skin-<게임>)이 있으면 그것을,
 *   없으면 공통 스킨을 쓴다. Layout 이 경로가 바뀔 때 setCurrentGame() 으로 알려 준다.
 * - 바뀔 때마다 window 에 APPEARANCE_EVENT 를 보내 헤더 토글·설정 화면이 같은 상태를 보게 한다.
 *
 * index.html 의 인라인 스크립트가 같은 규칙으로 첫 렌더 전에 적용해 깜빡임을 막는다.
 * 키 이름·기본값을 바꾸면 index.html 도 함께 고쳐야 한다.
 */

import type { GameId } from '../core/types'

/** 명암 */
export type Theme = 'light' | 'dark'

/** 디자인 스킨 */
export type Skin = 'notebook' | 'club' | 'tiles'

/** 명암 localStorage 키 (기존 사용자 설정 유지를 위해 이름을 바꾸지 않는다) */
export const THEME_STORAGE_KEY = 'psl-theme'

/** 스킨 localStorage 키 */
export const SKIN_STORAGE_KEY = 'psl-skin'

/** 게임별 스킨을 정할 수 있는 게임 (index.html 인라인 스크립트의 정규식과 같게 유지) */
export const SKIN_GAMES: readonly GameId[] = ['sudoku', 'chess', 'kakuro']

/**
 * 게임별 스킨 localStorage 키
 * @param game 게임 id
 */
export function gameSkinKey(game: GameId): string {
  return `${SKIN_STORAGE_KEY}-${game}`
}

/** 이 빌드에 포함된 스킨. 스킨을 추가할 때 여기와 src/styles/skins/ 만 늘린다. */
export const AVAILABLE_SKINS: readonly Skin[] = ['notebook', 'club', 'tiles']

/** 기본 스킨 */
export const DEFAULT_SKIN: Skin = 'notebook'

/** 명암 선택. 'system' 은 저장값 없이 시스템 설정을 따른다는 뜻 */
export type ThemeChoice = Theme | 'system'

/** 스킨·명암이 바뀌었을 때 window 에 보내는 이벤트 이름 */
export const APPEARANCE_EVENT = 'psl-appearance'

/** 스킨 표시 정보 (설정 화면용) */
export interface SkinInfo {
  id: Skin
  name: string
  description: string
}

/** 스킨 이름·설명. 순서가 설정 화면의 표시 순서 */
export const SKIN_INFO: readonly SkinInfo[] = [
  { id: 'notebook', name: '모눈 연습장', description: '모눈 종이에 잉크로 써 가며 푸는 연습장' },
  { id: 'club', name: '클럽 테이블', description: '초록 펠트와 황동 장식의 게임 테이블' },
  { id: 'tiles', name: '숫자 타일', description: '게임마다 색이 다른 큼직한 타일' },
]

/** 바뀐 사실을 구독자에게 알린다 */
function notify(): void {
  window.dispatchEvent(new Event(APPEARANCE_EVENT))
}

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
  setThemeChoice(theme)
}

/** 지금 명암 선택 (저장값이 없으면 'system') */
export function getThemeChoice(): ThemeChoice {
  return getStoredTheme() ?? 'system'
}

/**
 * 명암 선택을 저장·적용한다.
 * @param choice 사용자가 고른 값. 'system' 이면 저장값을 지우고 시스템 설정을 적용
 */
export function setThemeChoice(choice: ThemeChoice): void {
  if (choice === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
  else localStorage.setItem(THEME_STORAGE_KEY, choice)
  applyTheme(resolveTheme())
  notify()
}

/**
 * 저장된 선택이 없을 때 시스템 명암 변경을 따라가도록 구독한다. 앱 시작 때 한 번 부른다.
 * @returns 구독 해제 함수
 */
export function watchSystemTheme(): () => void {
  const media = window.matchMedia?.('(prefers-color-scheme: dark)')
  if (!media) return () => {}
  const onChange = () => {
    if (getStoredTheme()) return // 사용자가 직접 고른 값이 있으면 무시
    applyTheme(getSystemTheme())
    notify()
  }
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

/**
 * 값이 이 빌드에서 쓸 수 있는 스킨인지 확인한다.
 * @param value 검사할 값
 */
export function isAvailableSkin(value: unknown): value is Skin {
  return AVAILABLE_SKINS.includes(value as Skin)
}

/**
 * 스킨별 추가 글꼴 로더. 모눈 스킨 글꼴은 main.tsx 에서 정적으로 불러오고,
 * 다른 스킨 글꼴은 그 스킨을 고른 사용자만 내려받도록 import() 로 나눈다 (plan.md 16.4).
 */
const SKIN_FONTS: Partial<Record<Skin, () => Promise<unknown>>> = {
  // 클럽 테이블: 제목 Nanum Myeongjo, 본문 Gothic A1 (OFL-1.1)
  club: () =>
    Promise.all([
      import('@fontsource/nanum-myeongjo/400.css'),
      import('@fontsource/nanum-myeongjo/700.css'),
      import('@fontsource/nanum-myeongjo/800.css'),
      import('@fontsource/gothic-a1/400.css'),
      import('@fontsource/gothic-a1/500.css'),
      import('@fontsource/gothic-a1/700.css'),
    ]),
  // 숫자 타일: 제목 Do Hyeon, 본문 Noto Sans KR 가변 글꼴 (OFL-1.1)
  tiles: () => Promise.all([import('@fontsource/do-hyeon/400.css'), import('@fontsource-variable/noto-sans-kr')]),
}

/** 이미 불러오기 시작한 스킨 (중복 요청 방지) */
const loadedFonts = new Set<Skin>()

/**
 * 스킨 글꼴을 한 번만 불러온다. 실패해도 대체 글꼴로 보이므로 오류는 무시한다.
 * @param skin 글꼴을 불러올 스킨
 */
export function loadSkinFonts(skin: Skin): void {
  const load = SKIN_FONTS[skin]
  if (!load || loadedFonts.has(skin)) return
  loadedFonts.add(skin)
  load().catch(() => loadedFonts.delete(skin))
}

/** 공통 스킨. 저장값이 없거나 빌드에 없는 스킨이면 기본 스킨 */
export function resolveSkin(): Skin {
  const value = localStorage.getItem(SKIN_STORAGE_KEY)
  return isAvailableSkin(value) ? value : DEFAULT_SKIN
}

/**
 * 게임별로 정한 스킨. 정하지 않았으면(공통 따르기) null
 * @param game 게임 id
 */
export function getGameSkin(game: GameId): Skin | null {
  const value = localStorage.getItem(gameSkinKey(game))
  return isAvailableSkin(value) ? value : null
}

/**
 * 화면에 적용할 스킨: 게임 화면이면 게임별 값 → 공통 값 순서
 * @param game 지금 화면의 게임 (게임 화면이 아니면 null)
 */
export function resolveSkinFor(game: GameId | null): Skin {
  return (game && getGameSkin(game)) || resolveSkin()
}

/**
 * 경로에서 게임 id 를 읽는다. '/sudoku/play/easy' → 'sudoku', 게임 화면이 아니면 null
 * @param pathname 라우터 경로 (해시 '#' 는 떼고 넘긴다)
 */
export function gameFromPath(pathname: string): GameId | null {
  const first = pathname.split(/[/?#]/).find((part) => part !== '')
  return SKIN_GAMES.find((g) => g === first) ?? null
}

/** 지금 보고 있는 화면의 게임 (Layout 이 갱신) */
let currentGame: GameId | null = null

/** 지금 화면에 맞는 스킨을 <html> 에 적용하고 글꼴을 불러온다 */
function applySkin(): void {
  const skin = resolveSkinFor(currentGame)
  loadSkinFonts(skin)
  document.documentElement.dataset.skin = skin
}

/**
 * 화면 이동을 알린다. 게임 화면에 들어오거나 나갈 때 스킨이 바뀐다.
 * @param game 이동한 화면의 게임 (게임 화면이 아니면 null)
 */
export function setCurrentGame(game: GameId | null): void {
  currentGame = game
  applySkin()
}

/**
 * 공통 스킨을 저장하고 적용한다. 설정 화면에서 사용.
 * @param skin 사용자가 고른 스킨
 */
export function setSkin(skin: Skin): void {
  if (!isAvailableSkin(skin)) return
  localStorage.setItem(SKIN_STORAGE_KEY, skin)
  applySkin()
  notify()
}

/**
 * 게임별 스킨을 저장한다. null 이면 저장값을 지워 공통 스킨을 따른다.
 * @param game 게임 id
 * @param skin 고른 스킨, 또는 공통 따르기(null)
 */
export function setGameSkin(game: GameId, skin: Skin | null): void {
  if (skin === null) localStorage.removeItem(gameSkinKey(game))
  else if (isAvailableSkin(skin)) localStorage.setItem(gameSkinKey(game), skin)
  else return
  applySkin()
  notify()
}
