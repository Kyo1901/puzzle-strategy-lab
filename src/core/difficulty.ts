import type { Difficulty } from './types'

/**
 * 난이도 한국어 이름 (plan.md 15.7: 한국어 병기 확정).
 * 체스 PC 대전 단계 이름(core/chess/levels.ts)과 같은 말을 쓴다.
 */
export const DIFFICULTY_NAME: Record<Difficulty, string> = {
  easy: '입문',
  medium: '초급',
  hard: '중급',
  expert: '최강',
}

/**
 * 화면 표기: "초급 (medium)"
 * @param difficulty 난이도 id
 * @returns 한국어 이름과 영문 id 를 함께 쓴 문자열
 */
export function difficultyLabel(difficulty: Difficulty): string {
  return `${DIFFICULTY_NAME[difficulty]} (${difficulty})`
}
