/**
 * 엔진 대국 상태 계산 (순수 함수: 테스트 쉬움).
 * 대국은 SAN 수 목록 하나로 저장하고, 화면에 필요한 값은 chess.js 로 다시 계산한다.
 */
import { Chess, type Square } from 'chess.js'
import type { Difficulty } from '../../../core/types'

export type Side = 'white' | 'black'

/** 저장되는 대국 (IndexedDB progress:chess) */
export interface SavedGame {
  difficulty: Difficulty
  /** 사용자 색 */
  color: Side
  /** 둔 수 (SAN) */
  moves: string[]
  /** 기권했으면 기권한 쪽 */
  resigned?: Side
  startedAt: number
}

/** 대국 결과 */
export type Outcome =
  | { kind: 'checkmate'; winner: Side }
  | { kind: 'resign'; winner: Side }
  | { kind: 'draw'; reason: '스테일메이트' | '기물 부족' | '3회 반복' | '50수 규칙' }

/** 화면에 필요한 파생 값 */
export interface GameView {
  fen: string
  turn: Side
  inCheck: boolean
  lastMove?: [Square, Square]
  outcome?: Outcome
}

/**
 * 수 목록으로 위치를 다시 만든다.
 * @throws 저장된 수가 불법이면
 */
export function rebuild(moves: readonly string[]): Chess {
  const chess = new Chess()
  for (const san of moves) chess.move(san)
  return chess
}

/**
 * 대국 상태를 계산한다.
 * @param game 저장 대국
 */
export function viewOf(game: SavedGame): GameView {
  const chess = rebuild(game.moves)
  const turn: Side = chess.turn() === 'w' ? 'white' : 'black'
  const last = chess.history({ verbose: true }).at(-1)
  return {
    fen: chess.fen(),
    turn,
    inCheck: chess.inCheck(),
    lastMove: last ? [last.from, last.to] : undefined,
    outcome: outcomeOf(chess, game.resigned),
  }
}

/** 끝났으면 결과, 아니면 undefined */
export function outcomeOf(chess: Chess, resigned?: Side): Outcome | undefined {
  if (resigned) return { kind: 'resign', winner: resigned === 'white' ? 'black' : 'white' }
  if (chess.isCheckmate()) return { kind: 'checkmate', winner: chess.turn() === 'w' ? 'black' : 'white' }
  if (chess.isStalemate()) return { kind: 'draw', reason: '스테일메이트' }
  if (chess.isInsufficientMaterial()) return { kind: 'draw', reason: '기물 부족' }
  if (chess.isThreefoldRepetition()) return { kind: 'draw', reason: '3회 반복' }
  if (chess.isDrawByFiftyMoves()) return { kind: 'draw', reason: '50수 규칙' }
  return undefined
}

/**
 * 되돌리기: 내 수까지 되돌린다 (엔진 수 + 내 수 한 쌍, 엔진이 아직 안 뒀으면 내 수 하나).
 * @returns 되돌린 수 목록
 */
export function takeBack(game: SavedGame): string[] {
  const mine = game.color === 'white' ? 0 : 1 // 내 수의 ply 홀짝
  // 마지막 내 수 바로 앞까지 자른다 (내 수가 아직 없으면 그대로)
  for (let i = game.moves.length - 1; i >= 0; i--) if (i % 2 === mine) return game.moves.slice(0, i)
  return [...game.moves]
}

/** PGN 결과 표기 */
export function resultTag(outcome: Outcome | undefined): string {
  if (!outcome) return '*'
  if (outcome.kind === 'draw') return '1/2-1/2'
  return outcome.winner === 'white' ? '1-0' : '0-1'
}

/**
 * PGN 문자열을 만든다.
 * @param game 저장 대국
 * @param engineName 엔진 쪽 이름 (예: Stockfish 19 (초급))
 */
export function toPgn(game: SavedGame, engineName: string): string {
  const chess = rebuild(game.moves)
  const date = new Date(game.startedAt)
  const pad = (n: number) => String(n).padStart(2, '0')
  chess.setHeader('Event', 'Puzzle Strategy Lab')
  chess.setHeader('Date', `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`)
  chess.setHeader('White', game.color === 'white' ? '나' : engineName)
  chess.setHeader('Black', game.color === 'black' ? '나' : engineName)
  chess.setHeader('Result', resultTag(outcomeOf(chess, game.resigned)))
  return chess.pgn()
}
