import type { Difficulty } from '../../types'
import type { Board, KakuroTechniqueId } from '../board'
import type { KGrid, KStep } from '../grid'

/** 기법 정의 */
export interface KTechnique {
  id: KakuroTechniqueId
  /** 표시 이름 */
  name: string
  /** 사다리 단계 1~5 */
  ladder: 1 | 2 | 3 | 4 | 5
  /** 이 기법이 필요한 문제의 난이도 */
  difficulty: Difficulty
  /** 한 줄 요약 */
  summary: string
  /** 적용 가능한 첫 지점. 없으면 null. 상태를 바꾸지 않는다 */
  find(board: Board, grid: KGrid): KStep | null
}
