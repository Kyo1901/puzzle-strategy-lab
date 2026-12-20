import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { APPEARANCE_EVENT, resolveTheme, setTheme, type Theme } from '../lib/appearance'
import styles from './Layout.module.css'

/**
 * 헤더의 라이트/다크 전환 버튼.
 * 시스템 추종·설정 화면 변경은 appearance 모듈이 APPEARANCE_EVENT 로 알려 주므로 그것만 듣는다.
 */
export function ThemeToggle() {
  const [theme, setThemeState] = useState<Theme>(resolveTheme)

  useEffect(() => {
    const sync = () => setThemeState(resolveTheme())
    window.addEventListener(APPEARANCE_EVENT, sync)
    return () => window.removeEventListener(APPEARANCE_EVENT, sync)
  }, [])

  const next: Theme = theme === 'dark' ? 'light' : 'dark'
  const label = next === 'dark' ? '다크 모드로 전환' : '라이트 모드로 전환'

  return (
    <button type="button" className={styles.iconButton} aria-label={label} title={label} onClick={() => setTheme(next)}>
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
