/**
 * 퍼즐 트레이너 데이터 (plan.md 11.5).
 * 테마 JSON 은 테마를 고를 때 지연 로드하고, Lichess 형식(첫 수 = 상대 수, UCI)을
 * 문서 속 문제 컴포넌트가 쓰는 형식(시작 FEN + 준비 수 + 정답 SAN)으로 바꾼다.
 */
import { Chess } from 'chess.js'
import type { PuzzleRow, PuzzleTheme, ThemeFile } from '../../../core/chess/puzzleData'
import type { Difficulty } from '../../../core/types'

/** 테마 → 지연 로드 함수 (파일별 별도 청크) */
const LOADERS = import.meta.glob<ThemeFile>('../../../data/chess-puzzles/*.json', { import: 'default' })

/** 트레이너에 넘길 문제 */
export interface TrainerPuzzle {
  id: string
  rating: number
  /** 상대 첫 수를 두기 전 위치 */
  fen: string
  /** 상대 첫 수 (SAN) */
  setup: string
  /** 사용자 수부터의 정답 수순 (SAN, 공백 구분) */
  solution: string
}

/**
 * 테마·난이도의 문제 목록을 불러온다.
 * @returns 문제 목록 (데이터가 없으면 빈 배열)
 */
export async function loadPuzzles(theme: PuzzleTheme, difficulty: Difficulty): Promise<PuzzleRow[]> {
  const load = LOADERS[`../../../data/chess-puzzles/${theme}.json`]
  if (!load) return []
  return (await load())[difficulty]
}

/**
 * Lichess 한 줄을 트레이너 문제로 바꾼다 (UCI → SAN).
 * @param row [id, fen, uci 수순, rating]
 */
export function toTrainerPuzzle([id, fen, moves, rating]: PuzzleRow): TrainerPuzzle {
  const chess = new Chess(fen)
  const sans = moves.split(' ').map((uci) => chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san)
  return { id, rating, fen, setup: sans[0], solution: sans.slice(1).join(' ') }
}
