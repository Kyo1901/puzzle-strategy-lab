import { useParams } from 'react-router'
import { findGame } from '../core/games'
import { SudokuLearnDoc } from '../features/sudoku/learn/SudokuLearnDoc'
import { SudokuLearnIndex } from '../features/sudoku/learn/SudokuLearnIndex'
import { ComingSoon } from './ComingSoon'
import { NotFoundPage } from './NotFoundPage'

/** 학습 문서 페이지: /:gameId/learn (목록), /:gameId/learn/:docId (문서) */
export function LearnPage() {
  const { gameId, docId } = useParams()
  const game = findGame(gameId)
  if (!game) return <NotFoundPage />
  if (game.id === 'sudoku') return docId ? <SudokuLearnDoc slug={docId} /> : <SudokuLearnIndex />
  return <ComingSoon title={`${game.name} 학습`} phase={game.phase} />
}
