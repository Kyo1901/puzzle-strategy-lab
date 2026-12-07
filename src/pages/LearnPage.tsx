import { useParams } from 'react-router'
import { findGame } from '../core/games'
import { ComingSoon } from './ComingSoon'
import { NotFoundPage } from './NotFoundPage'

/** 학습 문서 페이지 (게임별 MDX 는 각 Phase 에서 연결) */
export function LearnPage() {
  const game = findGame(useParams().gameId)
  if (!game) return <NotFoundPage />
  return <ComingSoon title={`${game.name} 학습`} phase={game.phase} />
}
