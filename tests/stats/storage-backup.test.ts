import { beforeEach, describe, expect, it } from 'vitest'
import { parseBackup } from '../../src/features/stats/loadAll'
import { activityLevel, formatDuration, formatPercent } from '../../src/features/stats/format'
import {
  addRecord,
  BACKUP_FORMAT,
  clearAll,
  exportAll,
  importAll,
  isBackup,
  listRecords,
  loadProgress,
  loadValue,
  saveProgress,
  saveValue,
} from '../../src/lib/storage'

beforeEach(() => clearAll())

describe('기록 백업', () => {
  it('내보낸 백업을 가져오면 같은 상태로 돌아온다 (왕복)', async () => {
    await addRecord({ game: 'sudoku', difficulty: 'hard', durationMs: 5000, hintsUsed: 1, finishedAt: 10, techniques: ['xWing'] })
    await saveValue('chess:game-results', [{ difficulty: 'easy', color: 'white', result: 'win', moves: 30, finishedAt: 20 }])
    await saveProgress('sudoku', { values: [1] })

    const backup = await exportAll(123)
    expect(backup).toMatchObject({ format: BACKUP_FORMAT, version: 1, exportedAt: 123 })
    expect(backup.entries).toHaveLength(3)

    // JSON 으로 직렬화 → 다른 기기에서 읽는 상황
    const parsed = parseBackup(JSON.stringify(backup))
    expect(typeof parsed).not.toBe('string')

    await clearAll()
    expect(await listRecords()).toEqual([])

    await saveValue('chess:puzzle-log', [{ id: 'stale' }]) // 가져오기 전 기록은 교체되어 사라진다
    await importAll(parsed as typeof backup)
    expect((await listRecords('sudoku'))[0].techniques).toEqual(['xWing'])
    expect(await loadValue('chess:game-results')).toHaveLength(1)
    expect(await loadProgress('sudoku')).toEqual({ values: [1] })
    expect(await loadValue('chess:puzzle-log')).toBeUndefined()
  })

  it('형식이 다른 파일은 거절한다', () => {
    expect(parseBackup('not json')).toBe('JSON 파일이 아닙니다.')
    expect(typeof parseBackup('{"format":"other"}')).toBe('string')
    const good = { format: BACKUP_FORMAT, version: 1, exportedAt: 0, entries: [['value:x', 1]] }
    expect(isBackup(good)).toBe(true)
    // 알 수 없는 키 접두사는 거절
    expect(isBackup({ ...good, entries: [['evil', 1]] })).toBe(false)
    expect(isBackup({ ...good, version: 2 })).toBe(false)
  })
})

describe('표시 형식', () => {
  it('시간·비율·활동 단계', () => {
    expect(formatDuration(65_000)).toBe('1:05')
    expect(formatDuration(3_725_000)).toBe('1:02:05')
    expect(formatDuration(undefined)).toBe('–')
    expect(formatPercent(0.734)).toBe('73%')
    expect([0, 1, 2, 3, 5, 6, 9, 10, 40].map(activityLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4])
  })
})
