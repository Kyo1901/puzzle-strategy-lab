import { lazy, Suspense } from 'react'

// 재생기는 학습 화면 코드(판 SVG·문서 목록)를 쓰므로 지연 로드
const KakuroReplayView = lazy(() => import('../features/kakuro/learn/KakuroReplayView'))

/** /kakuro/replay?p=<문제 id> — 풀이 화면에서 "풀이 과정 다시 보기" */
export function KakuroReplayPage() {
  return (
    <Suspense fallback={<p role="status">불러오는 중…</p>}>
      <KakuroReplayView />
    </Suspense>
  )
}
