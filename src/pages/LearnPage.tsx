import { lazy, Suspense } from 'react'
import { useParams } from 'react-router'
import { findGame } from '../core/games'
import { SudokuLearnDoc } from '../features/sudoku/learn/SudokuLearnDoc'
import { SudokuLearnIndex } from '../features/sudoku/learn/SudokuLearnIndex'
import { ComingSoon } from './ComingSoon'
import { NotFoundPage } from './NotFoundPage'

// 체스 학습은 chess.js·react-chessboard 를 쓰므로 라우트 단위로 지연 로드 (plan.md 11.8)
const ChessLearnDoc = lazy(() => import('../features/chess/learn/ChessLearnDoc'))
const ChessLearnIndex = lazy(() => import('../features/chess/learn/ChessLearnIndex'))
// 가쿠로 학습도 문제 세트·예제 판을 쓰므로 지연 로드
const KakuroLearnDoc = lazy(() => import('../features/kakuro/learn/KakuroLearnDoc'))
const KakuroLearnIndex = lazy(() => import('../features/kakuro/learn/KakuroLearnIndex'))

/** 학습 문서 페이지: /:gameId/learn (목록), /:gameId/learn/:docId (문서) */
export function LearnPage() {
  const { gameId, docId } = useParams()
  const game = findGame(gameId)
  if (!game) return <NotFoundPage />
  if (game.id === 'sudoku') return docId ? <SudokuLearnDoc slug={docId} /> : <SudokuLearnIndex />
  if (game.id === 'chess')
    return (
      <Suspense fallback={<p role="status">불러오는 중…</p>}>
        {docId ? <ChessLearnDoc slug={docId} /> : <ChessLearnIndex />}
      </Suspense>
    )
  if (game.id === 'kakuro')
    return (
      <Suspense fallback={<p role="status">불러오는 중…</p>}>
        {docId ? <KakuroLearnDoc slug={docId} /> : <KakuroLearnIndex />}
      </Suspense>
    )
  return <ComingSoon title={`${game.name} 학습`} phase={game.phase} />
}
