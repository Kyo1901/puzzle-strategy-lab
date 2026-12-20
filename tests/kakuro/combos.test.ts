import { describe, expect, it } from 'vitest'
import { bit, combosFor, digitsOf, maxSum, minSum, popcount, UNIQUE_COMBOS, unionOf } from '../../src/core/kakuro/combos'

/** 마스크 → "12" 같은 문자열 */
const s = (m: number) => digitsOf(m).join('')

describe('가쿠로 조합표', () => {
  it('길이 2 합 3 은 {1,2} 하나, 합 17 은 {8,9} 하나', () => {
    expect(combosFor(2, 3).map(s)).toEqual(['12'])
    expect(combosFor(2, 17).map(s)).toEqual(['89'])
  })

  it('길이 3 합 15 는 8개 조합', () => {
    expect(combosFor(3, 15)).toHaveLength(8)
    for (const m of combosFor(3, 15)) expect(popcount(m)).toBe(3)
  })

  it('최소·최대 합 공식', () => {
    for (let k = 1; k <= 9; k++) {
      expect(combosFor(k, minSum(k))).toHaveLength(1)
      expect(combosFor(k, maxSum(k))).toHaveLength(1)
      expect(combosFor(k, minSum(k) - 1)).toHaveLength(0)
      expect(combosFor(k, maxSum(k) + 1)).toHaveLength(0)
    }
  })

  it('유일 조합 목록에는 조합이 하나뿐인 길이·합만 있다', () => {
    for (const u of UNIQUE_COMBOS) expect(combosFor(u.length, u.sum)).toHaveLength(1)
    expect(UNIQUE_COMBOS.some((u) => u.length === 4 && u.sum === 10)).toBe(true)
  })

  it('합집합: 길이 2 합 10 → 1~9 중 5 제외', () => {
    expect(s(unionOf(combosFor(2, 10)))).toBe('12346789')
    expect(unionOf(combosFor(2, 10)) & bit(5)).toBe(0)
  })
})
