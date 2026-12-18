/**
 * 체스 퍼즐 정답 판정 (plan.md 11.3·11.5).
 * 정답 수순은 SAN 목록으로, 사용자 수와 상대 응수가 번갈아 온다: [내 수, 상대 응수, 내 수, …].
 * - 정답 수순과 출발·도착 칸(+승급 기물)이 같으면 정답
 * - 체크메이트를 만드는 수는 정답 수순과 달라도 정답 (메이트 퍼즐에서 메이트가 여러 개인 경우)
 * - 정답이면 상대 응수를 함께 돌려줘 화면이 자동으로 둔다
 */
import { Chess, type Square } from 'chess.js'
import { splitMoves } from './notation'

/** 판에서 받은 사용자 수 */
export interface MoveInput {
  from: Square
  to: Square
  /** 승급 기물 (생략 시 퀸) */
  promotion?: 'q' | 'r' | 'b' | 'n'
}

/** 판에 실제로 둔 수 */
export interface PlayedMove {
  san: string
  from: Square
  to: Square
  /** 둔 뒤 위치 */
  fen: string
}

/** 판정 결과 */
export type Verdict =
  | { kind: 'illegal' }
  | { kind: 'wrong'; san: string }
  | { kind: 'correct'; move: PlayedMove; reply?: PlayedMove; solved: boolean }

/**
 * 사용자 수를 판정한다.
 * @param fen 지금 위치 (사용자 차례)
 * @param solution 정답 수순 SAN (문자열이면 공백 구분)
 * @param ply 지금 둘 차례의 정답 수순 위치 (0, 2, 4…)
 * @param input 사용자 수
 * @param also 한 수짜리 문제에서 함께 정답으로 인정할 수 (SAN, 예: 스콜라 메이트 방어 g6·Qe7·Qf6)
 */
export function judgeMove(
  fen: string,
  solution: string | readonly string[],
  ply: number,
  input: MoveInput,
  also: readonly string[] = [],
): Verdict {
  const line = typeof solution === 'string' ? splitMoves(solution) : solution
  const chess = new Chess(fen)

  let move
  try {
    move = chess.move({ from: input.from, to: input.to, promotion: input.promotion ?? 'q' })
  } catch {
    return { kind: 'illegal' }
  }
  const played: PlayedMove = { san: move.san, from: move.from, to: move.to, fen: chess.fen() }

  // 체크메이트는 수순과 달라도 정답이며 퍼즐 끝
  if (chess.isCheckmate()) return { kind: 'correct', move: played, solved: true }

  // 한 수짜리 문제의 다른 정답 (마지막 수에서만)
  if (ply === line.length - 1 && also.some((san) => sameSan(san, move.san))) return { kind: 'correct', move: played, solved: true }

  const expected = expectedMove(fen, line[ply])
  const same = expected && expected.from === move.from && expected.to === move.to && (expected.promotion ?? null) === (move.promotion ?? null)
  if (!same) return { kind: 'wrong', san: move.san }

  // 정답 → 상대 응수가 남아 있으면 이어서 둔다
  const replySan = line[ply + 1]
  if (replySan === undefined) return { kind: 'correct', move: played, solved: true }
  const reply = chess.move(replySan)
  return {
    kind: 'correct',
    move: played,
    reply: { san: reply.san, from: reply.from, to: reply.to, fen: chess.fen() },
    solved: ply + 2 >= line.length,
  }
}

/**
 * 정답 수순의 한 수를 출발·도착 칸으로 풀어 준다 (힌트 2단계: 움직일 기물 강조).
 * @param fen 지금 위치
 * @param san 정답 수 (없으면 undefined)
 */
export function expectedMove(fen: string, san: string | undefined) {
  if (!san) return undefined
  const chess = new Chess(fen)
  const move = chess.move(san)
  return { from: move.from, to: move.to, promotion: move.promotion, san: move.san }
}

/**
 * 퍼즐 수순 전체가 합법인지 확인하고 단계별 위치를 돌려준다 (정답 보기·문서 검증용).
 * @param fen 시작 위치
 * @param solution 정답 수순
 * @throws 불법 수가 있으면
 */
export function solutionLine(fen: string, solution: string | readonly string[]): PlayedMove[] {
  const line = typeof solution === 'string' ? splitMoves(solution) : solution
  const chess = new Chess(fen)
  return line.map((san) => {
    let move
    try {
      move = chess.move(san)
    } catch {
      throw new Error(`퍼즐 정답 수순 오류: "${san}" (위치 ${chess.fen()})`)
    }
    return { san: move.san, from: move.from, to: move.to, fen: chess.fen() }
  })
}

/** "+" "#" 같은 꼬리 기호를 빼고 SAN 비교 */
function sameSan(a: string, b: string): boolean {
  const strip = (san: string) => san.replace(/[+#!?]+$/, '')
  return strip(a) === strip(b)
}
