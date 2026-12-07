import { ChartBar, Code, Puzzle } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { GAMES } from '../core/games'
import { REPO_URL } from '../core/site'
import styles from './Layout.module.css'
import { ThemeToggle } from './ThemeToggle'

/** 공통 레이아웃: 반투명 고정 헤더 + 본문 + 라이선스 푸터 */
export function Layout() {
  // 활성 메뉴 스타일 지정
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? `${styles.link} ${styles.active}` : styles.link

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <NavLink to="/" className={styles.brand}>
            <span className={styles.logo}>
              <Puzzle size={16} strokeWidth={2.25} />
            </span>
            Puzzle Strategy Lab
          </NavLink>
          <nav className={styles.nav} aria-label="주 메뉴">
            {GAMES.map((game) => (
              <NavLink key={game.id} to={`/${game.id}`} className={linkClass}>
                {game.name}
              </NavLink>
            ))}
            <NavLink to="/stats" className={linkClass}>
              <ChartBar size={15} aria-hidden="true" />
              기록
            </NavLink>
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <span>GPL-3.0</span>
        <span className={styles.dot} aria-hidden="true" />
        <a href={REPO_URL} target="_blank" rel="noreferrer" className={styles.footerLink}>
          <Code size={14} aria-hidden="true" />
          소스 코드
        </a>
        <span className={styles.dot} aria-hidden="true" />
        <NavLink to="/licenses" className={styles.footerLink}>
          오픈소스 라이선스
        </NavLink>
      </footer>
    </div>
  )
}
