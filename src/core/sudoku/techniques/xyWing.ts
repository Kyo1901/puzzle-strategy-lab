import { bit, cellName, digitsOf, PEERS, popcount, sees, type Grid } from '../grid'
import type { CellDigit, Technique } from './types'

/**
 * XY-윙: 후보 2개짜리 세 칸 {a,b}(피벗), {a,c}, {b,c}(집게).
 * 집게 두 칸 중 하나는 반드시 c 이므로, 두 집게를 모두 보는 칸에서 c 를 지운다.
 */
export const xyWing: Technique = {
  id: 'xyWing',
  name: 'XY-윙',
  ladder: 5,
  difficulty: 'expert',
  find(grid: Grid) {
    const bivalue = (c: number) => grid.values[c] === 0 && popcount(grid.cands[c]) === 2
    for (let pivot = 0; pivot < 81; pivot++) {
      if (!bivalue(pivot)) continue
      const [a, b] = digitsOf(grid.cands[pivot])
      const wings = PEERS[pivot].filter(bivalue)
      for (const w1 of wings) {
        const m1 = grid.cands[w1]
        // w1 = {a, c} (b 없음)
        if (!(m1 & bit(a)) || m1 & bit(b)) continue
        const c = digitsOf(m1 & ~bit(a))[0]
        for (const w2 of wings) {
          if (w2 === w1 || grid.cands[w2] !== (bit(b) | bit(c))) continue
          const elims: CellDigit[] = []
          for (const t of PEERS[w1]) {
            if (t === pivot || t === w2 || !sees(t, w2)) continue
            if (grid.values[t] === 0 && grid.cands[t] & bit(c)) elims.push({ cell: t, digit: c })
          }
          if (elims.length === 0) continue
          return {
            technique: 'xyWing',
            placements: [],
            eliminations: elims,
            evidence: [
              { cell: pivot, digits: [a, b] },
              { cell: w1, digits: [a, c] },
              { cell: w2, digits: [b, c] },
            ],
            units: [],
            links: [
              [pivot, w1],
              [pivot, w2],
            ],
            description: `피벗 ${cellName(pivot)}{${a},${b}}와 집게 ${cellName(w1)}{${a},${c}}, ${cellName(w2)}{${b},${c}} 중 한 집게는 반드시 ${c}입니다. 두 집게를 모두 보는 ${elims.map((e) => cellName(e.cell)).join(', ')}에서 ${c}를 지웁니다.`,
          }
        }
      }
    }
    return null
  },
}
