import { describe, expect, it } from 'vitest'
import { moveLabel, parseArrows, parseSquares, replay, splitMoves } from '../../src/core/chess/notation'
import { judgeMove, solutionLine } from '../../src/core/chess/puzzle'

describe('notation', () => {
  it('화살표: 색 생략 시 g, 잘못된 표기는 예외', () => {
    expect(parseArrows('c4-f7:g c5-f2:b h4-e1:r a1-a8')).toEqual([
      { from: 'c4', to: 'f7', color: 'g' },
      { from: 'c5', to: 'f2', color: 'b' },
      { from: 'h4', to: 'e1', color: 'r' },
      { from: 'a1', to: 'a8', color: 'g' },
    ])
    expect(parseArrows('')).toEqual([])
    expect(() => parseArrows('c4f7')).toThrow()
    expect(() => parseArrows('c4-f9')).toThrow()
  })

  it('칸 강조', () => {
    expect(parseSquares(' d4 e4  d5 ')).toEqual(['d4', 'e4', 'd5'])
    expect(() => parseSquares('i9')).toThrow()
  })

  it('수 번호·주석 기호를 버린다', () => {
    expect(splitMoves('1.e4 e5 2.Nf3 Nc6 3...a6 Qxf7#! Bb5?!')).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'a6', 'Qxf7#', 'Bb5'])
  })

  it('replay: 위치·SAN·마지막 수', () => {
    const r = replay('1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5')
    expect(r.fens).toHaveLength(7)
    expect(r.sans).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'])
    expect(r.lastMoves[4]).toEqual(['f1', 'c4'])
    expect(r.fens[6]).toMatch(/^r1bqk1nr\/pppp1ppp\/2n5\/2b1p3\/2B1P3\/5N2\/PPPP1PPP\/RNBQK2R w KQkq/)
  })

  it('replay: 캐슬링·메이트 기호 처리, 불법 수는 예외', () => {
    expect(replay('e4 e5 Nf3 Nc6 Bc4 Bc5 O-O').sans.at(-1)).toBe('O-O')
    expect(replay('e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#').sans.at(-1)).toBe('Qxf7#')
    expect(() => replay('e4 e5 Ke3 Ke6 Kd4 Kd5')).toThrow(/불법 수/)
    expect(() => replay('e5')).toThrow(/불법 수: "e5"/)
  })

  it('moveLabel: 백 시작·흑 시작 번호', () => {
    const w = replay('e4 e5 Nf3')
    expect([0, 1, 2].map((i) => moveLabel(w, i))).toEqual(['1.', '', '2.'])
    const b = replay('Ra1#', 'r3k3/8/8/8/8/8/5PPP/6K1 b - - 0 20')
    expect(moveLabel(b, 0)).toBe('20...')
  })
})

describe('puzzle', () => {
  // 백랭크 메이트: 흑 차례, Ra1#
  const backRank = 'r3k3/8/8/8/8/8/5PPP/6K1 b - - 0 1'

  it('정답 수 → solved', () => {
    const v = judgeMove(backRank, 'Ra1#', 0, { from: 'a8', to: 'a1' })
    expect(v).toMatchObject({ kind: 'correct', solved: true, move: { san: 'Ra1#' } })
  })

  it('오답·불법 수', () => {
    expect(judgeMove(backRank, 'Ra1#', 0, { from: 'a8', to: 'a2' })).toEqual({ kind: 'wrong', san: 'Ra2' })
    expect(judgeMove(backRank, 'Ra1#', 0, { from: 'a8', to: 'b7' })).toEqual({ kind: 'illegal' })
  })

  it('다른 메이트 수도 정답', () => {
    // 흑 룩 두 개: Ra1# 과 Rb1# 모두 메이트
    const fen = 'rr2k3/8/8/8/8/8/5PPP/6K1 b - - 0 1'
    expect(judgeMove(fen, 'Ra1#', 0, { from: 'b8', to: 'b1' })).toMatchObject({ kind: 'correct', solved: true })
  })

  it('정답이면 상대 응수를 함께 둔다', () => {
    // 나이트 포크 예: 시작 위치에서 수순만 확인 (e4 → e5 응수 → Nf3)
    const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    const v = judgeMove(start, 'e4 e5 Nf3', 0, { from: 'e2', to: 'e4' })
    expect(v).toMatchObject({ kind: 'correct', solved: false, reply: { san: 'e5', from: 'e7', to: 'e5' } })
  })

  it('solutionLine: 불법 수 검출', () => {
    expect(solutionLine(backRank, 'Ra1#')).toHaveLength(1)
    expect(() => solutionLine(backRank, 'Ra2 Kd1')).toThrow(/퍼즐 정답 수순 오류/)
  })
})

describe('puzzle also', () => {
  it('한 수 문제의 다른 정답 인정', () => {
    const fen = replay('e4 e5 Qh5 Nc6 Bc4').fens.at(-1)!
    expect(judgeMove(fen, 'g6', 0, { from: 'd8', to: 'e7' }, ['Qe7', 'Qf6'])).toMatchObject({ kind: 'correct', solved: true })
    expect(judgeMove(fen, 'g6', 0, { from: 'a7', to: 'a6' }, ['Qe7', 'Qf6'])).toMatchObject({ kind: 'wrong' })
  })
})

describe('replay 표기 검사', () => {
  it('+·# 기호가 실제와 다르면 예외', () => {
    expect(() => replay('f3 e5 g4 Qh4')).toThrow(/표기 불일치/)
    expect(() => replay('e4 e5 Qh5+')).toThrow(/표기 불일치/)
  })
})
