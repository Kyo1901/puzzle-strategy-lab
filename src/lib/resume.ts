/**
 * 홈의 "이어서 풀기" 정보 (plan.md 15.4).
 * 진행 중인 판(progress:sudoku, progress:kakuro)을 읽어 화면에 필요한 값만 돌려준다.
 * 저장 형식은 각 게임의 useXxxGame 이 정하므로, 여기서는 필요한 필드만 방어적으로 읽는다.
 */
import { useEffect, useState } from 'react'
import type { Difficulty, GameId } from '../core/types'
import { loadProgress } from './storage'

/** 이어 풀 수 있는 판 요약 */
export interface ResumeInfo {
  game: Extract<GameId, 'sudoku' | 'kakuro'>
  difficulty: Difficulty
  elapsedMs: number
  /** 스도쿠만: 문제(81자, 빈칸 '.')와 현재 입력값 — 홈 미리보기 판에 그린다 */
  givens?: string
  values?: number[]
}

/** 저장된 진행 판의 공통 모양 (게임별 Progress 타입의 부분집합) */
interface StoredProgress {
  puzzle?: { difficulty?: Difficulty; givens?: string }
  values?: number[]
  elapsedMs?: number
}

/**
 * 진행 중인 판을 찾는다. 스도쿠를 먼저 보고, 없으면 가쿠로.
 * @returns 이어 풀 판, 없으면 null
 */
export async function loadResume(): Promise<ResumeInfo | null> {
  for (const game of ['sudoku', 'kakuro'] as const) {
    const saved = await loadProgress<StoredProgress>(game)
    const difficulty = saved?.puzzle?.difficulty
    if (!saved || !difficulty) continue
    return {
      game,
      difficulty,
      elapsedMs: saved.elapsedMs ?? 0,
      // 판 미리보기는 스도쿠 형식(81칸)일 때만
      ...(game === 'sudoku' && saved.puzzle?.givens?.length === 81 && saved.values?.length === 81
        ? { givens: saved.puzzle.givens, values: saved.values }
        : {}),
    }
  }
  return null
}

/**
 * 이어서 풀기 정보를 읽는 훅.
 * @returns 읽는 중이면 undefined, 진행 판이 없으면 null
 */
export function useResume(): ResumeInfo | null | undefined {
  const [info, setInfo] = useState<ResumeInfo | null | undefined>(undefined)
  useEffect(() => {
    let alive = true
    // IndexedDB 를 쓸 수 없는 환경(사생활 보호 모드 등)에서는 "진행 판 없음"으로 본다
    loadResume()
      .catch(() => null)
      .then((r) => {
        if (alive) setInfo(r)
      })
    return () => {
      alive = false
    }
  }, [])
  return info
}
