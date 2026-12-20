import { beforeEach, describe, expect, it } from 'vitest'
import { loadResume } from '../src/lib/resume'
import { clearProgress, saveProgress } from '../src/lib/storage'

const GIVENS = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79'

describe('loadResume', () => {
  beforeEach(async () => {
    await clearProgress('sudoku')
    await clearProgress('kakuro')
  })

  it('진행 판이 없으면 null', async () => {
    expect(await loadResume()).toBeNull()
  })

  it('스도쿠 진행 판을 먼저 돌려주고 미리보기용 판을 포함한다', async () => {
    const values = new Array<number>(81).fill(0)
    values[2] = 4
    await saveProgress('kakuro', { puzzle: { difficulty: 'easy' }, values: [], elapsedMs: 1000 })
    await saveProgress('sudoku', { puzzle: { difficulty: 'medium', givens: GIVENS }, values, elapsedMs: 760_000 })

    const r = await loadResume()
    expect(r).toMatchObject({ game: 'sudoku', difficulty: 'medium', elapsedMs: 760_000, givens: GIVENS })
    expect(r?.values?.[2]).toBe(4)
  })

  it('스도쿠가 없으면 가쿠로 진행 판 (판 미리보기 없음)', async () => {
    await saveProgress('kakuro', { puzzle: { difficulty: 'hard' }, values: [1, 2], elapsedMs: 5000 })
    const r = await loadResume()
    expect(r).toEqual({ game: 'kakuro', difficulty: 'hard', elapsedMs: 5000 })
  })

  it('난이도가 없는 손상된 저장값은 건너뛴다', async () => {
    await saveProgress('sudoku', { values: [] })
    expect(await loadResume()).toBeNull()
  })
})
