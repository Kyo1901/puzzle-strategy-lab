/**
 * 체스 영역 지도 데이터 (plan.md 13.4): 열 = 학습 영역 5개, 노드 = 문서 13편.
 * 퍼즐 테마와 연결된 문서는 그 테마들의 정답률을 숙련도로 쓴다.
 */
import type { MapData, MapNode } from '../../../components/learn/mapTypes'
import { PUZZLE_THEMES, THEME_IDS } from '../../../core/chess/puzzleData'
import type { ThemeRow } from '../../stats/aggregate'
import { formatPercent } from '../../stats/format'
import { CHESS_DOCS, type ChessArea } from './docs'

/** 영역 순서와 부제 */
const AREAS: { area: ChessArea; sub: string }[] = [
  { area: '기본 이론', sub: '보드·가치' },
  { area: '오프닝', sub: '원칙·갈래' },
  { area: '전술', sub: '퍼즐과 연결' },
  { area: '전략', sub: '중반 계획' },
  { area: '엔드게임', sub: '마무리' },
]

/**
 * 체스 영역 지도를 만든다.
 * @param themes 테마별 정답률 (themeAccuracy 결과). 없으면 모두 "기록 없음"
 */
export function buildAreaMap(themes: readonly ThemeRow[] = []): MapData {
  const byTheme = new Map(themes.map((t) => [t.theme, t]))
  const nodes: MapNode[] = []
  AREAS.forEach(({ area }, col) => {
    CHESS_DOCS.filter((d) => d.area === area).forEach((doc, row) => {
      // 이 문서와 연결된 퍼즐 테마와 그 기록
      const linked = THEME_IDS.filter((id) => PUZZLE_THEMES[id].doc === doc.slug)
      const rows = linked.map((id) => byTheme.get(id)).filter((t): t is ThemeRow => t !== undefined && t.attempts > 0)
      const attempts = rows.reduce((a, t) => a + t.attempts, 0)
      const solved = rows.reduce((a, t) => a + t.solved, 0)
      nodes.push({
        id: doc.slug,
        col,
        row,
        title: doc.title,
        sub: linked.length ? `퍼즐 테마 ${linked.length}개` : `${doc.no}장`,
        level: attempts ? solved / attempts : undefined,
        detail: !linked.length
          ? ['퍼즐 테마와 연결되지 않은 문서입니다 (읽기·예제 중심).']
          : attempts
            ? rows.map((t) => `${t.name} ${formatPercent(t.accuracy)} (${t.solved}/${t.attempts})`)
            : [`연결된 테마(${linked.map((id) => PUZZLE_THEMES[id].name).join(', ')})의 퍼즐 기록이 없습니다.`],
        href: `/chess/learn/${doc.slug}`,
        practice: linked.length ? { label: `${PUZZLE_THEMES[linked[0]].name} 퍼즐`, href: `/chess/puzzles?theme=${linked[0]}` } : undefined,
      })
    })
  })
  return { columns: AREAS.map((a) => ({ title: a.area, sub: a.sub })), nodes, levelLabel: '연결된 퍼즐 정답률' }
}
