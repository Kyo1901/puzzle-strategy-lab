import { BookOpen, Puzzle } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { findGame } from '../core/games'
import { DIFFICULTIES } from '../core/types'
import { NotFoundPage } from './NotFoundPage'
import styles from './pages.module.css'

/** 게임 개요: 학습·풀이 진입점 */
export function GamePage() {
  const game = findGame(useParams().gameId)
  if (!game) return <NotFoundPage />

  return (
    <>
      <p className={styles.eyebrow}>{game.phase}</p>
      <h1 className={styles.title}>{game.name}</h1>
      <p className={styles.lead}>{game.summary}</p>

      <section className={styles.section}>
        <h2>학습</h2>
        <Link to={`/${game.id}/learn`} className={styles.chip}>
          <BookOpen size={14} aria-hidden="true" /> 전략·공식 문서 보기
        </Link>
      </section>

      {game.id === 'chess' && (
        <section className={styles.section}>
          <h2>퍼즐</h2>
          <Link to="/chess/puzzles" className={styles.chip}>
            <Puzzle size={14} aria-hidden="true" /> 테마 퍼즐 풀기
          </Link>
        </section>
      )}

      <section className={styles.section}>
        <h2>{game.id === 'chess' ? 'PC와 대전' : '풀이'}</h2>
        <ul className={styles.chips}>
          {DIFFICULTIES.map((d) => (
            <li key={d}>
              <Link to={`/${game.id}/play/${d}`} className={styles.chip}>
                {d}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
