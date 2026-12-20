/**
 * 가쿠로 게임 시작: 저장된 진행 이어 풀기, 없으면 세트에서 아직 안 푼 판부터 순서대로.
 */
import type { KakuroPuzzle } from '../../core/kakuro/board'
import { loadKakuroSet } from '../../core/kakuro/module'
import type { Difficulty } from '../../core/types'
import { loadProgress, loadValue } from '../../lib/storage'
import { SOLVED_KEY, useKakuroGame, type KakuroProgress } from './useKakuroGame'

/**
 * 다음에 풀 판: 세트 순서대로 아직 안 푼 첫 판. 모두 풀었으면 except 를 뺀 무작위 판.
 * @param set 난이도 세트
 * @param solved 다 푼 id
 * @param except 방금 풀던 판 (새 퍼즐을 눌렀을 때 같은 판이 다시 나오지 않게)
 */
export function pickNext(set: readonly KakuroPuzzle[], solved: readonly string[], except?: string, random = Math.random): KakuroPuzzle {
  const fresh = set.find((p) => !solved.includes(p.id) && p.id !== except)
  if (fresh) return fresh
  const pool = set.filter((p) => p.id !== except)
  return pool[Math.floor(random() * pool.length)] ?? set[0]
}

/**
 * 새 게임을 시작한다. 그 난이도 칸에 저장된 진행이 있으면 이어서 푼다.
 * @param forceNew true 면 저장된 진행을 무시하고 다음 판으로
 */
export async function startKakuro(difficulty: Difficulty, forceNew = false): Promise<void> {
  const game = useKakuroGame.getState()
  const current = game.puzzle?.id
  game.setLoading()
  if (!forceNew) {
    // 그 난이도 칸만 본다 (plan.md 18.5)
    const saved = await loadProgress<KakuroProgress>('kakuro', difficulty)
    if (saved && saved.puzzle.difficulty === difficulty) {
      game.resume(saved)
      return
    }
  }
  const [set, solved = []] = await Promise.all([loadKakuroSet(difficulty), loadValue<string[]>(SOLVED_KEY)])
  game.start(pickNext(set, solved, forceNew ? current : undefined))
}
