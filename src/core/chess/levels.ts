/**
 * 엔진 대국 난이도 (plan.md 11.6).
 * Skill Level(0~20)과 생각 시간으로 조절한다. UCI_Elo 의 하한(1320)은 입문자에게 너무 강해 쓰지 않는다.
 */
import type { Difficulty } from '../types'

/** 난이도 하나의 엔진 설정 */
export interface EngineLevel {
  /** Stockfish Skill Level (0~20) */
  skill: number
  /** 한 수 생각 시간(ms) */
  movetimeMs: number
  /** 탐색 깊이 제한 (가장 쉬운 단계만) */
  depth?: number
  /** 화면 표시 이름 */
  label: string
}

export const ENGINE_LEVELS: Record<Difficulty, EngineLevel> = {
  easy: { skill: 0, movetimeMs: 100, depth: 1, label: '입문' },
  medium: { skill: 5, movetimeMs: 300, label: '초급' },
  hard: { skill: 12, movetimeMs: 700, label: '중급' },
  expert: { skill: 20, movetimeMs: 1500, label: '최강' },
}
