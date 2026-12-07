import { Link } from 'react-router'
import { GAMES } from '../core/games'
import styles from './pages.module.css'

/** 홈: 게임 카드 목록 */
export function HomePage() {
  return (
    <>
      <h1>퍼즐·전략 게임 학습실</h1>
      <p className={styles.lead}>전략과 공식을 공부하고, 난이도별 문제로 연습합니다.</p>
      <ul className={styles.cards}>
        {GAMES.map((game) => (
          <li key={game.id} className={styles.card}>
            <h2>
              <Link to={`/${game.id}`}>{game.name}</Link>
            </h2>
            <p>{game.summary}</p>
            {!game.available && <span className={styles.badge}>{game.phase} 예정</span>}
          </li>
        ))}
      </ul>
    </>
  )
}
