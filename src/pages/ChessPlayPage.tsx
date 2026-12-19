import { lazy, Suspense } from 'react'
import type { Difficulty } from '../core/types'

// 대국 화면은 chess.js·react-chessboard·엔진 래퍼를 쓰므로 지연 로드 (엔진 파일은 대국 시작 시 Worker 로)
const EngineGame = lazy(() => import('../features/chess/play/EngineGame'))

/** /chess/play/:difficulty */
export function ChessPlayPage({ difficulty }: { difficulty: Difficulty }) {
  return (
    <Suspense fallback={<p role="status">불러오는 중…</p>}>
      <EngineGame key={difficulty} difficulty={difficulty} />
    </Suspense>
  )
}
