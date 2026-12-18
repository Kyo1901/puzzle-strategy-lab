import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import {
  difficultyOf,
  parseCsvLine,
  PER_BUCKET,
  PuzzleSelector,
  RATING_BANDS,
  THEME_IDS,
  type LichessPuzzle,
  type ThemeFile,
} from '../../src/core/chess/puzzleData'
import type { Difficulty } from '../../src/core/types'

/** 추출 결과 (Actions 가 커밋한 파일. 아직 없으면 빈 객체) */
const FILES = import.meta.glob<ThemeFile>('../../src/data/chess-puzzles/*.json', { eager: true, import: 'default' })

const base: LichessPuzzle = { id: 'a', fen: '', moves: '', rating: 1500, deviation: 75, popularity: 90, plays: 5000, themes: ['fork'] }

describe('Lichess CSV 읽기·선별', () => {
  it('CSV 한 줄', () => {
    const p = parseCsvLine('00008,r6k/pp2r2p/4Rp1Q/3p4/8/1N1P2R1/PqP2bPP/7K b - - 0 24,f2g3 e6e7,1891,76,94,6230,crushing hangingPiece long,https://lichess.org/x,')
    expect(p).toMatchObject({ id: '00008', rating: 1891, deviation: 76, popularity: 94, plays: 6230, themes: ['crushing', 'hangingPiece', 'long'] })
    expect(parseCsvLine('PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags')).toBeUndefined()
  })

  it('레이팅 구간 경계', () => {
    expect([1199, 1200, 1599, 1600, 1999, 2000, 2800].map(difficultyOf)).toEqual(['easy', 'medium', 'medium', 'hard', 'hard', 'expert', 'expert'])
  })

  it('품질 미달은 버리고, 칸마다 인기도 상위 N개만 남긴다', () => {
    const s = new PuzzleSelector(2)
    s.add({ ...base, id: 'low', popularity: 70 })
    s.add({ ...base, id: 'few', plays: 10 })
    s.add({ ...base, id: 'rd', deviation: 90 })
    s.add({ ...base, id: 'p91', popularity: 91, rating: 1550 })
    s.add({ ...base, id: 'p95', popularity: 95, rating: 1210 })
    s.add({ ...base, id: 'p93', popularity: 93, rating: 1300, themes: ['fork', 'pin', 'unknownTheme'] })
    const r = s.result()
    // 상위 2개(95·93)를 레이팅 오름차순으로
    expect(r.fork.medium.map((row) => row[0])).toEqual(['p95', 'p93'])
    expect(r.pin.medium.map((row) => row[0])).toEqual(['p93'])
    expect(r.fork.easy).toEqual([])
  })
})

describe('추출된 퍼즐 데이터', () => {
  const entries = Object.entries(FILES)

  it.skipIf(entries.length === 0)('테마 파일이 모두 있고 칸마다 문제가 있다', () => {
    const names = entries.map(([path]) => path.split('/').pop()!.replace('.json', ''))
    expect(names.toSorted()).toEqual(THEME_IDS.toSorted())
    for (const [path, file] of entries) {
      const total = Object.values(file).reduce((n, rows) => n + rows.length, 0)
      expect(total, path).toBeGreaterThan(0)
      for (const rows of Object.values(file)) expect(rows.length, path).toBeLessThanOrEqual(PER_BUCKET)
    }
  })

  it.skipIf(entries.length === 0)('모든 수가 합법이고 레이팅이 구간 안에 있다', () => {
    for (const [path, file] of entries) {
      for (const [difficulty, rows] of Object.entries(file) as [Difficulty, ThemeFile[Difficulty]][]) {
        const [lo, hi] = RATING_BANDS[difficulty]
        for (const [id, fen, moves, rating] of rows) {
          expect(rating >= lo && rating < hi, `${path} ${id}`).toBe(true)
          const chess = new Chess(fen)
          const uci = moves.split(' ')
          expect(uci.length, id).toBeGreaterThanOrEqual(2)
          for (const m of uci) chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
        }
      }
    }
  })
})
