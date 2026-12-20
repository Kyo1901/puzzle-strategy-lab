import { useEffect, useState } from 'react'
import { loadDashboardData, type DashboardData } from './loadAll'

/**
 * 저장된 기록 전체를 한 번 읽는다 (학습 지도처럼 대시보드 밖에서 숙련도를 쓸 때).
 * @returns 읽기 전에는 null
 */
export function useDashboardData(): DashboardData | null {
  const [data, setData] = useState<DashboardData | null>(null)
  useEffect(() => {
    let alive = true
    loadDashboardData().then((d) => alive && setData(d))
    return () => {
      alive = false
    }
  }, [])
  return data
}
