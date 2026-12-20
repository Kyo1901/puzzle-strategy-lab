import { describe, expect, it } from 'vitest'
import {
  addRecord,
  clearAll,
  clearProgress,
  listProgress,
  listRecords,
  loadProgress,
  saveProgress,
  type SolveRecord,
} from '../src/lib/storage'

describe('storage', () => {
  it('진행 상태를 저장·조회·삭제한다', async () => {
    await saveProgress('sudoku', { cells: [1, 2, 3] })
    expect(await loadProgress('sudoku')).toEqual({ cells: [1, 2, 3] })

    await clearProgress('sudoku')
    expect(await loadProgress('sudoku')).toBeUndefined()
  })

  it('칸별로 따로 저장하고, 옛 키는 그 판 난이도 칸으로 옮긴다 (plan.md 18.5)', async () => {
    await clearAll()
    await saveProgress('sudoku', 'easy', { puzzle: { difficulty: 'easy' }, n: 1 })
    await saveProgress('sudoku', 'practice', { puzzle: { difficulty: 'hard' }, n: 2 })
    // 옛 형식(게임당 1칸) — 이전 버전에서 저장했거나 옛 백업에서 가져온 판
    await saveProgress('sudoku', { puzzle: { difficulty: 'medium' }, n: 3 })
    expect(await loadProgress('sudoku', 'medium')).toEqual({ puzzle: { difficulty: 'medium' }, n: 3 })
    expect(await loadProgress('sudoku')).toBeUndefined()
    const slots = (await listProgress<{ n: number }>('sudoku')).map(([slot, v]) => [slot, v.n]).sort()
    expect(slots).toEqual([['easy', 1], ['medium', 3], ['practice', 2]])
  })

  it('옛 키를 옮길 때 그 칸에 판이 있으면 칸의 판을 남긴다', async () => {
    await clearAll()
    await saveProgress('kakuro', 'easy', { puzzle: { difficulty: 'easy' }, n: 'new' })
    await saveProgress('kakuro', { puzzle: { difficulty: 'easy' }, n: 'old' })
    expect(await loadProgress('kakuro', 'easy')).toMatchObject({ n: 'new' })
    expect(await loadProgress('kakuro')).toBeUndefined()
  })

  it('체스 대국은 옛 형식 1칸을 그대로 쓴다', async () => {
    await clearAll()
    await saveProgress('chess', { fen: 'x' })
    expect(await listProgress('chess')).toEqual([])
    expect(await loadProgress('chess')).toEqual({ fen: 'x' })
  })

  it('기록을 시간순으로 반환하고 게임별로 거른다', async () => {
    const base: Omit<SolveRecord, 'game' | 'finishedAt'> = {
      difficulty: 'easy',
      durationMs: 1000,
      hintsUsed: 0,
    }
    await addRecord({ ...base, game: 'chess', finishedAt: 300 })
    await addRecord({ ...base, game: 'sudoku', finishedAt: 100 })
    await addRecord({ ...base, game: 'sudoku', finishedAt: 200 })
    // 같은 시각 기록도 덮어쓰지 않아야 한다
    await addRecord({ ...base, game: 'sudoku', finishedAt: 200 })

    const all = await listRecords()
    expect(all.map((r) => r.finishedAt)).toEqual([100, 200, 200, 300])

    const sudoku = await listRecords('sudoku')
    expect(sudoku).toHaveLength(3)
    expect(sudoku.every((r) => r.game === 'sudoku')).toBe(true)
  })
})
