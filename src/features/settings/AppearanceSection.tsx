import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { findGame } from '../../core/games'
import type { GameId } from '../../core/types'
import {
  APPEARANCE_EVENT,
  AVAILABLE_SKINS,
  getGameSkin,
  getThemeChoice,
  loadSkinFonts,
  resolveSkin,
  resolveTheme,
  setGameSkin,
  setSkin,
  setThemeChoice,
  SKIN_GAMES,
  SKIN_INFO,
  type Skin,
  type ThemeChoice,
} from '../../lib/appearance'
import styles from './Settings.module.css'

/** 명암 선택지 */
const THEME_OPTIONS: { value: ThemeChoice; label: string; detail: string }[] = [
  { value: 'system', label: '시스템 설정 따르기', detail: '기기의 라이트·다크 설정이 바뀌면 함께 바뀝니다' },
  { value: 'light', label: '라이트', detail: '항상 밝은 화면' },
  { value: 'dark', label: '다크', detail: '항상 어두운 화면' },
]

/** 미리보기 3×3 판에 쓸 숫자 (0 = 빈칸, 음수 = 사용자가 쓴 숫자) */
const PREVIEW_CELLS = [5, 0, -3, 0, 7, 0, -8, 0, 1]

/** 디자인 탭: 공통 + 게임별 (plan.md 16.10) */
type Scope = 'common' | GameId

/** 탭 목록. 게임 이름은 core/games 에서 가져온다 */
const SCOPES: { id: Scope; label: string }[] = [
  { id: 'common', label: '공통' },
  ...SKIN_GAMES.map((g) => ({ id: g, label: findGame(g)?.name ?? g })),
]

/** 게임별 저장값 묶음 (없으면 null = 공통 따르기) */
function readGameSkins(): Record<GameId, Skin | null> {
  return { sudoku: getGameSkin('sudoku'), chess: getGameSkin('chess'), kakuro: getGameSkin('kakuro') }
}

/** 지금 스킨·명암 상태. 헤더 토글이나 시스템 변경도 APPEARANCE_EVENT 로 반영한다. */
function useAppearance() {
  const read = () => ({ skin: resolveSkin(), games: readGameSkins(), theme: resolveTheme(), choice: getThemeChoice() })
  const [state, setState] = useState(read)
  useEffect(() => {
    const sync = () => setState(read())
    window.addEventListener(APPEARANCE_EVENT, sync)
    return () => window.removeEventListener(APPEARANCE_EVENT, sync)
  }, [])
  return state
}

/**
 * 스킨 미리보기: 그 스킨의 토큰으로 칠한 작은 판.
 * data-skin·data-theme 를 요소에 달아 스킨 CSS 가 이 요소 안에서만 값을 바꾸게 한다 (plan.md 16.5).
 */
function SkinPreview({ skin, theme }: { skin: Skin; theme: string }) {
  return (
    <span className={styles.preview} data-skin={skin} data-theme={theme} aria-hidden="true">
      <span className={styles.previewBoard}>
        {PREVIEW_CELLS.map((n, i) => (
          <span key={i} className={n < 0 ? `${styles.previewCell} ${styles.previewInk}` : styles.previewCell}>
            {n === 0 ? '' : Math.abs(n)}
          </span>
        ))}
      </span>
    </span>
  )
}

/**
 * 디자인 탭 줄 (공통 / 스도쿠 / 체스 / 가쿠로). WAI-ARIA 탭 패턴: ←→ 로 이동, Home/End 로 처음·끝.
 * @param props.scope 지금 탭
 * @param props.onChange 탭을 바꿀 때
 */
function ScopeTabs({ scope, onChange }: { scope: Scope; onChange: (s: Scope) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = SCOPES.findIndex((x) => x.id === scope)
    const last = SCOPES.length - 1
    const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key]
    if (next === undefined) return
    e.preventDefault()
    onChange(SCOPES[next].id)
    refs.current[next]?.focus()
  }

  return (
    <div className={styles.tabs} role="tablist" aria-label="디자인을 적용할 범위" onKeyDown={onKeyDown}>
      {SCOPES.map((x, i) => (
        <button
          key={x.id}
          ref={(el) => {
            refs.current[i] = el
          }}
          type="button"
          role="tab"
          id={`skin-tab-${x.id}`}
          aria-selected={scope === x.id}
          aria-controls={`skin-panel-${x.id}`}
          tabIndex={scope === x.id ? 0 : -1}
          className={styles.tab}
          onClick={() => onChange(x.id)}
        >
          {x.label}
        </button>
      ))}
    </div>
  )
}

/** 디자인(스킨)과 명암 고르기 (plan.md 16.5 1·2번). 고르는 즉시 적용·저장한다. */
export function AppearanceSection() {
  const { skin, games, theme, choice } = useAppearance()
  const [scope, setScope] = useState<Scope>('common')
  // 이 빌드에 포함된 스킨만 보여 준다 ("준비 중" 항목은 두지 않음)
  const skins = SKIN_INFO.filter((s) => AVAILABLE_SKINS.includes(s.id))

  // 지금 탭에서 선택된 스킨 (게임 탭에서 공통 따르기면 null)
  const selected = scope === 'common' ? skin : games[scope]
  const scopeLabel = SCOPES.find((x) => x.id === scope)?.label ?? ''
  const commonName = SKIN_INFO.find((x) => x.id === skin)?.name ?? ''

  // 미리보기가 각 스킨 글꼴로 보이도록 이 화면에서만 모든 스킨 글꼴을 불러온다
  useEffect(() => {
    for (const s of AVAILABLE_SKINS) loadSkinFonts(s)
  }, [])

  return (
    <>
      <section className={styles.section} aria-labelledby="settings-skin">
        <h2 id="settings-skin">디자인</h2>
        <ScopeTabs scope={scope} onChange={setScope} />
        <div
          id={`skin-panel-${scope}`}
          role="tabpanel"
          aria-labelledby={`skin-tab-${scope}`}
          className={styles.skinPanel}
        >
          <p className={styles.scopeNote}>
            {scope === 'common'
              ? '홈, 기록, 설정 화면과 따로 정하지 않은 게임에 쓰입니다.'
              : `${scopeLabel} 화면(배우기, 풀기, 기록 재생 등)에만 쓰입니다.`}
          </p>
          <div className={styles.skinList} role="radiogroup" aria-labelledby={`skin-tab-${scope}`}>
            {scope !== 'common' && (
              <label className={styles.skinOption}>
                <input
                  type="radio"
                  name={`skin-${scope}`}
                  checked={games[scope] === null}
                  onChange={() => setGameSkin(scope, null)}
                  className={styles.radio}
                />
                <SkinPreview skin={skin} theme={theme} />
                <span className={styles.optionText}>
                  <span className={styles.optionName}>공통 설정 따르기</span>
                  <span className={styles.optionDetail}>지금 공통 디자인: {commonName}</span>
                </span>
              </label>
            )}
            {skins.map((s) => (
              <label key={s.id} className={styles.skinOption}>
                <input
                  type="radio"
                  name={`skin-${scope}`}
                  value={s.id}
                  checked={selected === s.id}
                  onChange={() => (scope === 'common' ? setSkin(s.id) : setGameSkin(scope, s.id))}
                  className={styles.radio}
                />
                <SkinPreview skin={s.id} theme={theme} />
                <span className={styles.optionText}>
                  <span className={styles.optionName}>{s.name}</span>
                  <span className={styles.optionDetail}>{s.description}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="settings-theme">
        <h2 id="settings-theme">명암</h2>
        <div className={styles.themeList} role="radiogroup" aria-labelledby="settings-theme">
          {THEME_OPTIONS.map((o) => (
            <label key={o.value} className={styles.themeOption}>
              <input
                type="radio"
                name="theme"
                value={o.value}
                checked={choice === o.value}
                onChange={() => setThemeChoice(o.value)}
                className={styles.radio}
              />
              <span className={styles.optionText}>
                <span className={styles.optionName}>{o.label}</span>
                <span className={styles.optionDetail}>{o.detail}</span>
              </span>
            </label>
          ))}
        </div>
      </section>
    </>
  )
}
