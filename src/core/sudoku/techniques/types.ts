import type { Difficulty } from '../../types'
import type { Grid } from '../grid'

/** 구현된 기법 id (사용자 가이드의 기법 표 순서) */
export type TechniqueId =
  | 'hiddenSingle'
  | 'nakedSingle'
  | 'pointing'
  | 'claiming'
  | 'nakedPair'
  | 'hiddenPair'
  | 'nakedTriple'
  | 'hiddenTriple'
  | 'nakedQuad'
  | 'hiddenQuad'
  | 'xWing'
  | 'swordfish'
  | 'xyWing'
  | 'skyscraper'

/** 칸 + 숫자 쌍 (확정 또는 제거 대상) */
export interface CellDigit {
  cell: number
  digit: number
}

/** 근거 표시: 강조할 칸과 그 칸에서 강조할 후보 숫자 */
export interface Evidence {
  cell: number
  digits: number[]
}

/** 기법 한 번 적용 결과 */
export interface Step {
  technique: TechniqueId
  /** 확정 */
  placements: CellDigit[]
  /** 후보 제거 */
  eliminations: CellDigit[]
  /** 근거가 되는 칸·후보 (힌트 2단계·학습 도해에서 강조) */
  evidence: Evidence[]
  /** 관련 유닛 index (힌트 2단계에서 영역 강조) */
  units: number[]
  /** 연결선 (스카이스크래퍼·XY-윙 등) [from, to] 칸 쌍 */
  links: [number, number][]
  /** 사람이 읽는 설명 (가이드 용어) */
  description: string
}

/** 기법 정의 */
export interface Technique {
  id: TechniqueId
  /** 표시 이름 (가이드 표기) */
  name: string
  /** 가이드 풀이 사다리 단계 (1~5) */
  ladder: 1 | 2 | 3 | 4 | 5
  /** 이 기법이 필요한 퍼즐의 난이도 */
  difficulty: Difficulty
  /** 적용 가능한 첫 번째 지점을 찾는다. 없으면 null. 그리드를 바꾸지 않는다. */
  find(grid: Grid): Step | null
}
