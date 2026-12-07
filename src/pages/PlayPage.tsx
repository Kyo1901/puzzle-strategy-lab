import { useParams } from 'react-router'
import { findGame } from '../core/games'
import { DIFFICULTIES, type Difficulty } from '../core/types'
import { ComingSoon } from './ComingSoon'
import { NotFoundPage } from './NotFoundPage'

/** 문자열이 유효한 난이도인지 확인하는 타입 가드 */
function isDifficulty(value: string | undefined): value is Difficulty {
  return DIFFICULTIES.includes(value as Difficulty)
}

/** 풀이 페이지 (게임별 보드는 각 Phase 에서 연결) */
export function PlayPage() {
  const { gameId, difficulty } = useParams()
  const game = findGame(gameId)
  if (!game || !isDifficulty(difficulty)) return <NotFoundPage />
  return <ComingSoon title={`${game.name} · ${difficulty}`} phase={game.phase} />
}
