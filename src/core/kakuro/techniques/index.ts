/**
 * 가쿠로 기법 사다리 (plan.md 14.3) — 논리 솔버는 이 순서대로 첫 번째 적용 가능한 기법을 쓴다.
 */
import type { KakuroTechniqueId } from '../board'
import { comboElimination, requiredDigit } from './combo'
import { crossing, single, uniqueCombo } from './basic'
import { nakedSubset, sumBounds } from './advanced'
import { regionSum } from './regionSum'
import type { KTechnique } from './types'

export const K_TECHNIQUES: readonly KTechnique[] = [single, uniqueCombo, crossing, comboElimination, requiredDigit, nakedSubset, sumBounds, regionSum]

export const K_TECHNIQUE_BY_ID = Object.fromEntries(K_TECHNIQUES.map((t) => [t.id, t])) as Readonly<Record<KakuroTechniqueId, KTechnique>>

export type { KTechnique } from './types'
