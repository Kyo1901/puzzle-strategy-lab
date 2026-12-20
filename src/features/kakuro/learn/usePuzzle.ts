/**
 * 문제 id ("hard-06") 로 세트를 불러와 문제를 돌려주는 훅. 세트는 난이도별로 지연 로드된다.
 */
import { useEffect, useState } from 'react'
import type { KakuroPuzzle } from '../../../core/kakuro/board'
import { loadKakuroSet } from '../../../core/kakuro/module'
import { DIFFICULTIES, type Difficulty } from '../../../core/types'

/** id → 난이도 (앞부분) */
export function difficultyOf(id: string): Difficulty | undefined {
  const d = id.split('-')[0] as Difficulty
  return DIFFICULTIES.includes(d) ? d : undefined
}

/**
 * @returns 문제, 불러오는 중이면 undefined, 없는 id 면 null
 */
export function usePuzzle(id: string | null | undefined): KakuroPuzzle | null | undefined {
  const [state, setState] = useState<{ id: string; puzzle: KakuroPuzzle | null } | null>(null)
  useEffect(() => {
    const d = id ? difficultyOf(id) : undefined
    if (!id || !d) return
    let alive = true
    void loadKakuroSet(d).then((set) => alive && setState({ id, puzzle: set.find((p) => p.id === id) ?? null }))
    return () => {
      alive = false
    }
  }, [id])
  if (!id || !difficultyOf(id)) return null
  return state?.id === id ? state.puzzle : undefined
}
