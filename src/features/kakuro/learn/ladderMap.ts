/**
 * 가쿠로 기법 사다리 지도 데이터: 열 = 사다리 1~5단계, 노드 = 기법 8개.
 */
import type { MapData, MapNode } from '../../../components/learn/mapTypes'
import type { KakuroTechniqueId } from '../../../core/kakuro/board'
import { K_TECHNIQUES } from '../../../core/kakuro/techniques'
import type { TechniqueRow } from '../../stats/aggregate'
import { formatDuration } from '../../stats/format'
import { docForKakuroTechnique } from './docs'

const LADDER = [
  { title: '1단계', sub: '고유 조합' },
  { title: '2단계', sub: '교차' },
  { title: '3단계', sub: '조합 제거' },
  { title: '4단계', sub: '쌍·범위' },
  { title: '5단계', sub: '영역 합' },
]

/**
 * @param mastery kakuroMastery 결과 (없으면 모두 "기록 없음")
 */
export function buildKakuroLadderMap(mastery: readonly TechniqueRow<KakuroTechniqueId>[] = []): MapData {
  const byId = new Map(mastery.map((m) => [m.id, m]))
  const rowInLadder = new Map<number, number>()
  const nodes: MapNode[] = K_TECHNIQUES.map((t) => {
    const col = t.ladder - 1
    const row = rowInLadder.get(col) ?? 0
    rowInLadder.set(col, row + 1)
    const m = byId.get(t.id)
    const solved = m?.solved ?? 0
    const doc = docForKakuroTechnique(t.id)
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
      href: doc ? `/kakuro/learn/${doc.slug}` : '/kakuro/learn',
      practice: { label: `${t.difficulty} 문제 풀기`, href: `/kakuro/play/${t.difficulty}` },
    }
  })
  return { columns: LADDER, nodes, levelLabel: '힌트 없이 푼 비율' }
}
