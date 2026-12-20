import { Settings } from 'lucide-react'
import { useLayoutEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { GAMES } from '../core/games'
import { REPO_URL } from '../core/site'
import { gameFromPath, setCurrentGame } from '../lib/appearance'
import styles from './Layout.module.css'
import { ThemeToggle } from './ThemeToggle'

/** 공통 레이아웃: 워드마크 헤더(굵은 괘선) + 본문 + 라이선스 푸터 (plan.md 15.4) */
export function Layout() {
  const { pathname } = useLocation()
  // 게임 화면이면 그 게임에 정한 스킨으로 바꾼다 (plan.md 16.10). 그리기 전에 바꿔 깜빡임을 막는다
  useLayoutEffect(() => setCurrentGame(gameFromPath(pathname)), [pathname])

  // 활성 메뉴 스타일 지정
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? `${styles.link} ${styles.active}` : styles.link

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <NavLink to="/" className={styles.brand}>
            Puzzle Strategy Lab
          </NavLink>
          <nav className={styles.nav} aria-label="주 메뉴">
            {GAMES.map((game) => (
              <NavLink key={game.id} to={`/${game.id}`} className={linkClass}>
                {game.name}
              </NavLink>
            ))}
            <NavLink to="/stats" className={linkClass}>
              기록
            </NavLink>
          </nav>
          <div className={styles.tools}>
            <ThemeToggle />
            <NavLink to="/settings" className={styles.iconButton} aria-label="설정" title="설정">
              <Settings size={18} aria-hidden="true" />
            </NavLink>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <span>GPL-3.0</span>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className={styles.footerLink}>
          소스 코드
        </a>
        <NavLink to="/licenses" className={styles.footerLink}>
          오픈소스 라이선스
        </NavLink>
      </footer>
    </div>
  )
}
