import { describe, expect, it } from 'vitest'
import {
  addRecord,
  clearProgress,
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
