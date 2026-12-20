/**
 * 홈의 "이어서 풀기" 정보 (plan.md 15.4).
 * 진행 중인 판(progress:<게임>:<칸>)을 읽어 화면에 필요한 값만 돌려준다.
 * 저장 형식은 각 게임의 useXxxGame 이 정하므로, 여기서는 필요한 필드만 방어적으로 읽는다.
 */
import { useEffect, useState } from 'react'
import type { Difficulty, GameId } from '../core/types'
import { listProgress } from './storage'

/** 이어 풀 수 있는 판 요약 */
export interface ResumeInfo {
  game: Extract<GameId, 'sudoku' | 'kakuro'>
  difficulty: Difficulty
  elapsedMs: number
  /** 이어 풀기 링크 (연습 판이면 ?technique= / ?example= 포함) */
  href: string
  /** 학습 문서에서 연 연습 판인지 */
  practice: boolean
  /** 스도쿠만: 문제(81자, 빈칸 '.')와 현재 입력값 — 홈 미리보기 판에 그린다 */
  givens?: string
  values?: number[]
}

/** 저장된 진행 판의 공통 모양 (게임별 Progress 타입의 부분집합) */
interface StoredProgress {
  puzzle?: { difficulty?: Difficulty; givens?: string }
  values?: number[]
  elapsedMs?: number
  updatedAt?: number
  source?: { technique?: string; example?: string }
}

/**
 * 연습 판 출처를 쿼리 문자열로
 * @returns "?technique=xWing" 같은 문자열, 출처가 없으면 ""
 */
function sourceQuery(source: StoredProgress['source']): string {
  if (source?.example) return `?example=${encodeURIComponent(source.example)}`
  if (source?.technique) return `?technique=${encodeURIComponent(source.technique)}`
  return ''
}

/**
 * 진행 중인 판 중 가장 최근에 손댄 판을 찾는다 (스도쿠·가쿠로의 모든 칸, plan.md 18.5).
 * 저장 시각이 없는 옛 판은 가장 오래된 것으로 본다.
 * @returns 이어 풀 판, 없으면 null
 */
export async function loadResume(): Promise<ResumeInfo | null> {
  let best: { info: ResumeInfo; at: number } | null = null
  for (const game of ['sudoku', 'kakuro'] as const) {
    for (const [slot, saved] of await listProgress<StoredProgress>(game)) {
      const difficulty = saved?.puzzle?.difficulty
      if (!saved || !difficulty) continue
      const at = saved.updatedAt ?? 0
      if (best && best.at >= at) continue
      const practice = slot === 'practice'
      best = {
        at,
        info: {
          game,
          difficulty,
          elapsedMs: saved.elapsedMs ?? 0,
          href: `/${game}/play/${difficulty}${practice ? sourceQuery(saved.source) : ''}`,
          practice,
          // 판 미리보기는 스도쿠 형식(81칸)일 때만
          ...(game === 'sudoku' && saved.puzzle?.givens?.length === 81 && saved.values?.length === 81
            ? { givens: saved.puzzle.givens, values: saved.values }
            : {}),
        },
      }
    }
  }
  return best?.info ?? null
}

/**
 * 게임의 난이도별 진행 판 경과 시간 (허브 난이도 줄 표시용, 연습 칸 제외)
 * @param game 게임 id
 * @returns 난이도 → 경과 시간(ms)
 */
export async function loadProgressByDifficulty(
  game: Extract<GameId, 'sudoku' | 'kakuro'>,
): Promise<Partial<Record<Difficulty, number>>> {
  const out: Partial<Record<Difficulty, number>> = {}
  for (const [slot, saved] of await listProgress<StoredProgress>(game)) {
    if (slot !== 'practice' && saved?.puzzle) out[slot] = saved.elapsedMs ?? 0
  }
  return out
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
