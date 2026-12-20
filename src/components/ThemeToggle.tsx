import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { applyTheme, getStoredTheme, resolveTheme, setTheme, type Theme } from '../lib/appearance'
import styles from './Layout.module.css'

/** 라이트/다크 전환 버튼. 사용자가 고르기 전에는 시스템 설정 변경을 따라간다. */
export function ThemeToggle() {
  const [theme, setThemeState] = useState<Theme>(resolveTheme)

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!media) return
    // 사용자가 직접 고른 값이 없을 때만 시스템 변경을 반영
    const onChange = (e: MediaQueryListEvent) => {
      if (getStoredTheme()) return
      const next: Theme = e.matches ? 'dark' : 'light'
      applyTheme(next)
      setThemeState(next)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const next: Theme = theme === 'dark' ? 'light' : 'dark'
  const label = next === 'dark' ? '다크 모드로 전환' : '라이트 모드로 전환'

  return (
    <button
      type="button"
      className={styles.iconButton}
      aria-label={label}
      title={label}
      onClick={() => {
        setTheme(next)
        setThemeState(next)
      }}
    >
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
