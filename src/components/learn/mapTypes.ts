/**
 * 학습 지도 데이터 형식 (plan.md 13.4). 게임별 모듈(ladderMap·areaMap)이 만들고 LearnMap 이 그린다.
 */

/** 열 (사다리 단계·학습 영역) */
export interface MapColumn {
  title: string
  /** 짧은 부제 (5단어 이내) */
  sub?: string
}

/** 노드 하나 (기법·문서) */
export interface MapNode {
  id: string
  /** 열 index */
  col: number
  /** 열 안의 순서 */
  row: number
  title: string
  /** 짧은 부제 */
  sub?: string
  /** 숙련도 0~1 (기록이 없으면 undefined → 점선 테두리) */
  level?: number
  /** 아래 패널에 보여 줄 설명 줄 */
  detail: string[]
  /** 노드를 누르면 가는 곳 */
  href: string
  /** 연습 링크 */
  practice?: { label: string; href: string }
}

/** 지도 전체 */
export interface MapData {
  columns: MapColumn[]
  nodes: MapNode[]
  /** 숙련도 막대가 뜻하는 것 (범례) */
  levelLabel: string
}
