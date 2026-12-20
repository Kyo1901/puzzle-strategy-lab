/**
 * 가쿠로 조합표 (plan.md 4.4·14.3).
 * 런 길이 n·합 s 에 들어갈 수 있는 숫자 집합(1~9 중복 없음)을 9비트 마스크로 미리 계산한다.
 * 비트 d-1 = 숫자 d.
 */

/** 숫자 d 의 비트 */
export const bit = (d: number): number => 1 << (d - 1)

/** 1~9 전체 마스크 */
export const ALL = 0x1ff

/** 마스크의 비트 수 */
export function popcount(mask: number): number {
  let n = 0
  for (let m = mask; m; m &= m - 1) n++
  return n
}

/** 마스크 → 숫자 목록 (오름차순) */
export function digitsOf(mask: number): number[] {
  const out: number[] = []
  for (let d = 1; d <= 9; d++) if (mask & bit(d)) out.push(d)
  return out
}

/** 마스크 숫자 합 */
export function maskSum(mask: number): number {
  let s = 0
  for (let d = 1; d <= 9; d++) if (mask & bit(d)) s += d
  return s
}

/** COMBOS[n][s] = 길이 n, 합 s 인 조합 마스크 목록 (n 1~9, s 0~45) */
export const COMBOS: readonly (readonly (readonly number[])[])[] = (() => {
  const table: number[][][] = Array.from({ length: 10 }, () => Array.from({ length: 46 }, () => [] as number[]))
  // 511개 부분집합 전수 열거
  for (let mask = 1; mask < 1 << 9; mask++) table[popcount(mask)][maskSum(mask)].push(mask)
  return table
})()

/**
 * 길이·합에 맞는 조합 목록
 * @param length 런 길이 (칸 수)
 * @param sum 합
 */
export function combosFor(length: number, sum: number): readonly number[] {
  if (length < 0 || length > 9 || sum < 0 || sum > 45) return []
  return COMBOS[length][sum]
}

/** 조합들의 숫자 합집합 */
export function unionOf(masks: readonly number[]): number {
  return masks.reduce((a, m) => a | m, 0)
}

/** 조합들 모두에 든 숫자 (교집합) */
export function intersectionOf(masks: readonly number[]): number {
  return masks.length ? masks.reduce((a, m) => a & m, ALL) : 0
}

/** 고유 조합(magic block) 한 줄 */
export interface UniqueCombo {
  length: number
  sum: number
  digits: number[]
}

/** 길이 2 이상에서 조합이 하나뿐인 (길이, 합) 목록 — 학습 문서 표의 원본 */
export const UNIQUE_COMBOS: readonly UniqueCombo[] = (() => {
  const out: UniqueCombo[] = []
  for (let n = 2; n <= 9; n++)
    for (let s = 0; s <= 45; s++) if (COMBOS[n][s].length === 1) out.push({ length: n, sum: s, digits: digitsOf(COMBOS[n][s][0]) })
  return out
})()

/** 서로 다른 숫자 k 개의 최소 합 (1+2+…+k) */
export const minSum = (k: number): number => (k * (k + 1)) / 2
/** 서로 다른 숫자 k 개의 최대 합 (9+8+…) */
export const maxSum = (k: number): number => (k * (19 - k)) / 2
