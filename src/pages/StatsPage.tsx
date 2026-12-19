import { lazy, Suspense } from 'react'

// 대시보드는 집계·차트 코드를 쓰므로 라우트 단위로 지연 로드
const StatsDashboard = lazy(() => import('../features/stats/StatsDashboard'))

/** 풀이 기록 대시보드 (/stats, plan.md 12절) */
export function StatsPage() {
  return (
    <Suspense fallback={<p role="status">불러오는 중…</p>}>
      <StatsDashboard />
    </Suspense>
  )
}
