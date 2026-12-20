/**
 * 스도쿠 기법 사다리 지도 데이터 (plan.md 13.4): 열 = 사다리 1~5단계, 노드 = 기법 14개.
 */
import type { MapData, MapNode } from '../../../components/learn/mapTypes'
import { TECHNIQUES } from '../../../core/sudoku/techniques'
import type { TechniqueRow } from '../../stats/aggregate'
import { formatDuration } from '../../stats/format'
import { docForTechnique } from './docs'

/** 사다리 단계 이름 (가이드 2장 순서) */
const LADDER = [
  { title: '1단계', sub: '싱글' },
  { title: '2단계', sub: '교차' },
  { title: '3단계', sub: '부분집합' },
  { title: '4단계', sub: 'X-윙' },
  { title: '5단계', sub: '고급 패턴' },
]

/**
 * 기법 사다리 지도를 만든다.
 * @param mastery 기법별 숙련도 (techniqueMastery 결과). 없으면 모두 "기록 없음"
 */
export function buildLadderMap(mastery: readonly TechniqueRow[] = []): MapData {
  const byId = new Map(mastery.map((m) => [m.id, m]))
  const rowInLadder = new Map<number, number>()
  const nodes: MapNode[] = TECHNIQUES.map((t) => {
    const col = t.ladder - 1
    const row = rowInLadder.get(col) ?? 0
    rowInLadder.set(col, row + 1)
    const m = byId.get(t.id)
    const solved = m?.solved ?? 0
    const doc = docForTechnique(t.id)
    return {
      id: t.id,
      col,
      row,
      title: t.name,
      sub: t.difficulty,
      level: solved > 0 ? m?.noHintRate : undefined,
      detail:
        solved > 0
          ? [`이 기법이 필요했던 문제 ${solved}개 중 힌트 없이 ${m!.noHint}개`, `평균 풀이 시간 ${formatDuration(m!.avgMs)}`]
          : ['아직 이 기법이 필요한 문제를 푼 기록이 없습니다.'],
      href: doc ? `/sudoku/learn/${doc.slug}` : '/sudoku/learn',
      practice: { label: '이 기법 연습', href: `/sudoku/play/${t.difficulty}?technique=${t.id}` },
    }
  })
  return { columns: LADDER, nodes, levelLabel: '힌트 없이 푼 비율' }
}
