import type { GameId } from './types'

/** 사이트 내비게이션·홈 화면에 표시할 게임 메타데이터 */
export interface GameInfo {
  id: GameId
  /** 표시 이름 */
  name: string
  /** 한 줄 소개 */
  summary: string
  /** 구현 단계 (plan.md Phase 번호) */
  phase: string
  /** 현재 사용 가능 여부 */
  available: boolean
}

/** 게임 목록. 구현 순서: 스도쿠 → 체스 → 가쿠로 */
export const GAMES: readonly GameInfo[] = [
  {
    id: 'sudoku',
    name: '스도쿠',
    summary: '싱글부터 X-Wing까지, 기법 단위로 배우고 난이도별로 풉니다.',
    phase: 'Phase 2',
    available: true,
  },
  {
    id: 'chess',
    name: '체스',
    summary: '기본 이론·오프닝·전술·전략·엔드게임 학습, 테마 퍼즐, PC 대전.',
    phase: 'Phase 3',
    available: true,
  },
  {
    id: 'kakuro',
    name: '가쿠로',
    summary: '합만 주어지는 숫자 퍼즐. 조합표와 기법 사다리로 추측 없이 풉니다.',
    phase: 'Phase 5',
    available: true,
  },
]

/**
 * id 로 게임 정보를 찾는다.
 * @param id URL 파라미터 등에서 받은 문자열
 * @returns 일치하는 게임, 없으면 undefined
 */
export function findGame(id: string | undefined): GameInfo | undefined {
  return GAMES.find((game) => game.id === id)
}
