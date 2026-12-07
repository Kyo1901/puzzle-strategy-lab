/**
 * 게임 모듈 공통 타입.
 * 모든 게임(스도쿠, 체스, 이후 가쿠로)은 {@link GameModule} 계약을 구현한다.
 */

/** 게임 식별자 */
export type GameId = 'sudoku' | 'chess' | 'kakuro'

/** 난이도 단계. 퍼즐은 필요 기법, 체스는 레이팅 구간으로 매핑한다. */
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert'

/** 난이도 목록 (표시 순서) */
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard', 'expert']

/** 규칙 검사 결과 */
export interface ValidationResult {
  /** 규칙 위반이 없으면 true */
  ok: boolean
  /** 모든 칸이 채워지고 정답과 일치하면 true */
  solved: boolean
  /** 위반 위치(게임별 좌표 표현, 예: 스도쿠 칸 index) */
  conflicts: number[]
}

/** 학습용 힌트: 다음에 적용할 기법과 대상 */
export interface Hint {
  /** 기법 식별자 (예: 'hiddenSingle', 'fork') */
  technique: string
  /** 사람이 읽는 설명 */
  message: string
  /** 강조할 위치 */
  targets: number[]
}

/**
 * 모든 게임 모듈이 구현하는 공통 계약.
 * @template P 문제 타입
 * @template S 진행 상태 타입
 */
export interface GameModule<P, S> {
  id: GameId
  /** 난이도에 맞는 문제를 반환한다(생성 또는 세트에서 추출). */
  getPuzzle(difficulty: Difficulty): Promise<P>
  /** 현재 상태가 규칙을 위반하는지 검사한다. */
  validate(puzzle: P, state: S): ValidationResult
  /** 다음에 적용할 기법과 대상 칸을 반환한다(학습용 힌트). */
  hint(puzzle: P, state: S): Hint | null
}
