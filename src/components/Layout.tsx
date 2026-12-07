import { NavLink, Outlet } from 'react-router'
import { GAMES } from '../core/games'
import { REPO_URL } from '../core/site'
import styles from './Layout.module.css'

/** 공통 레이아웃: 상단 내비게이션 + 본문 + 라이선스 푸터 */
export function Layout() {
  // 활성 메뉴 스타일 지정
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? `${styles.link} ${styles.active}` : styles.link

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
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
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <span>GPL-3.0 · </span>
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          소스 코드
        </a>
        <span> · </span>
        <NavLink to="/licenses">오픈소스 라이선스</NavLink>
      </footer>
    </div>
  )
}
