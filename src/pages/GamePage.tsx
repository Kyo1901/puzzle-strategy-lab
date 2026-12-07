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
      <h1>{game.name}</h1>
      <p className={styles.lead}>{game.summary}</p>
      <h2>학습</h2>
      <p>
        <Link to={`/${game.id}/learn`}>전략·공식 문서 보기</Link>
      </p>
      <h2>풀이</h2>
      <ul className={styles.inline}>
        {DIFFICULTIES.map((d) => (
          <li key={d}>
            <Link to={`/${game.id}/play/${d}`}>{d}</Link>
          </li>
        ))}
      </ul>
    </>
  )
}
