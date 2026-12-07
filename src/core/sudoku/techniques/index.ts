import { pointing, claiming } from './intersections'
import { swordfish, xWing } from './fish'
import { hiddenSingle, nakedSingle } from './singles'
import { skyscraper } from './skyscraper'
import { hiddenPair, hiddenQuad, hiddenTriple, nakedPair, nakedQuad, nakedTriple } from './subsets'
import type { Technique, TechniqueId } from './types'
import { xyWing } from './xyWing'

/**
 * 풀이 사다리 순서의 기법 목록 (사용자 가이드 2장).
 * 쉬운 기법부터 시도하고, 하나라도 적용되면 처음부터 다시 시도한다.
 */
export const TECHNIQUES: readonly Technique[] = [
  hiddenSingle,
  nakedSingle,
  pointing,
  claiming,
  nakedPair,
  hiddenPair,
  nakedTriple,
  hiddenTriple,
  nakedQuad,
  hiddenQuad,
  xWing,
  skyscraper,
  xyWing,
  swordfish,
]

/** id → 기법 */
export const TECHNIQUE_BY_ID: Readonly<Record<TechniqueId, Technique>> = Object.fromEntries(
  TECHNIQUES.map((t) => [t.id, t]),
) as Record<TechniqueId, Technique>

export type { CellDigit, Evidence, Step, Technique, TechniqueId } from './types'
