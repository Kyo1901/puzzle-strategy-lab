import { lazy, Suspense } from 'react'

// 체스 퍼즐 트레이너는 chess.js·react-chessboard·퍼즐 데이터를 쓰므로 라우트 단위로 지연 로드
const PuzzleTrainer = lazy(() => import('../features/chess/puzzles/PuzzleTrainer'))

/** /chess/puzzles */
export function ChessPuzzlesPage() {
  return (
    <Suspense fallback={<p role="status">불러오는 중…</p>}>
      <PuzzleTrainer />
    </Suspense>
  )
}
