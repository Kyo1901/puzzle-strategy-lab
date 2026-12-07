import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { MiniPreview } from '../components/MiniPreview'
import { GAMES } from '../core/games'
import styles from './pages.module.css'

/** 홈: 소개 + 게임 카드 목록 */
export function HomePage() {
  return (
    <>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>Learn · Practice · Master</p>
        <h1 className={styles.title}>퍼즐·전략 게임 학습실</h1>
        <p className={styles.lead}>
          기법과 공식을 하나씩 익히고, 난이도별 문제로 실력을 확인합니다.
        </p>
      </section>

      <ul className={styles.cards}>
        {GAMES.map((game) => (
          <li key={game.id}>
            <Link to={`/${game.id}`} className={styles.card}>
              <div className={styles.preview}>
                <MiniPreview game={game.id} />
              </div>
              <div className={styles.cardBody}>
                <div className={styles.cardHead}>
                  <h2>{game.name}</h2>
                  {!game.available && <span className={styles.badge}>{game.phase}</span>}
                </div>
                <p>{game.summary}</p>
                <span className={styles.more}>
                  시작하기 <ArrowRight size={14} aria-hidden="true" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
