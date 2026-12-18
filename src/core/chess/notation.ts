/**
 * 체스 학습 문서용 표기 파서 (plan.md 11.3).
 * - 화살표: "c4-f7:g c5-f2:b"  (색 생략 시 g)
 * - 칸 강조: "e4 d5"
 * - 수순: "1.e4 e5 2.Nf3 Nc6" 또는 "e4 e5 Nf3 Nc6" → chess.js 로 한 수씩 두어 위치 목록 생성
 * 잘못된 표기·불법 수는 예외를 던져 문서 렌더링 테스트에서 바로 드러나게 한다.
 */
import { Chess, type Square } from 'chess.js'

/** 화살표 색 의미: g = 내 공격·계획, b = 상대 쪽, r = 체크·위협 */
export type ArrowColor = 'g' | 'b' | 'r'

/** 화살표 하나 */
export interface ArrowSpec {
  from: Square
  to: Square
  color: ArrowColor
}

/** 수순 재생 결과. fens[0] 은 시작 위치, fens[i] 는 i 번째 수(ply)를 둔 뒤 위치 */
export interface Replay {
  fens: string[]
  /** 둔 수의 SAN (chess.js 정규화 형태) */
  sans: string[]
  /** i 번째 수의 [출발 칸, 도착 칸] (마지막 수 강조용) */
  lastMoves: [Square, Square][]
  /** 시작 위치에서 흑 차례였는지 (기보 번호 매기기용) */
  blackFirst: boolean
  /** 시작 위치의 수 번호 */
  startMoveNumber: number
}

const SQUARE = /^[a-h][1-8]$/

/**
 * 칸 이름을 검사한다.
 * @param text "e4" 같은 칸 이름
 * @throws 칸 이름이 아니면
 */
export function toSquare(text: string): Square {
  if (!SQUARE.test(text)) throw new Error(`칸 표기 오류: "${text}"`)
  return text as Square
}

/**
 * 화살표 표기를 읽는다.
 * @param text "c4-f7:g c5-f2:b" (공백 구분, 색 생략 시 g)
 * @returns 화살표 목록 (빈 문자열이면 빈 배열)
 */
export function parseArrows(text = ''): ArrowSpec[] {
  return tokens(text).map((token) => {
    const match = /^([a-h][1-8])-([a-h][1-8])(?::([gbr]))?$/.exec(token)
    if (!match) throw new Error(`화살표 표기 오류: "${token}"`)
    return { from: match[1] as Square, to: match[2] as Square, color: (match[3] ?? 'g') as ArrowColor }
  })
}

/**
 * 칸 강조 표기를 읽는다.
 * @param text "e4 d5 d4 e5"
 */
export function parseSquares(text = ''): Square[] {
  return tokens(text).map(toSquare)
}

/**
 * 수순 문자열을 SAN 토큰으로 나눈다. 수 번호("1." "12..."), 주석 기호(!, ?)는 버린다.
 * @param moves "1.e4 e5 2.Nf3" 또는 "e4 e5 Nf3"
 */
export function splitMoves(moves: string): string[] {
  return tokens(moves)
    .map((token) => token.replace(/^\d+\.+/, '').replace(/[!?]+$/, ''))
    .filter((token) => token !== '')
}

/**
 * SAN 수순을 위치 목록으로 바꾼다. 불법 수나 표기 불일치(+·# 누락 등)가 있으면 예외.
 * @param moves 공백으로 나눈 SAN ("e4 e5 Nf3", 수 번호 허용)
 * @param fen 시작 위치 (생략 시 초기 배치)
 */
export function replay(moves = '', fen?: string): Replay {
  const chess = new Chess(fen)
  const blackFirst = chess.turn() === 'b'
  const startMoveNumber = chess.moveNumber()
  const result: Replay = { fens: [chess.fen()], sans: [], lastMoves: [], blackFirst, startMoveNumber }

  for (const san of splitMoves(moves)) {
    let move
    try {
      move = chess.move(san)
    } catch {
      throw new Error(`불법 수: "${san}" (위치 ${chess.fen()})`)
    }
    // 문서에 적힌 표기(체크·메이트 기호, 출발 칸 구분)가 실제와 다르면 오류
    if (san !== move.san) throw new Error(`표기 불일치: "${san}" → 실제 "${move.san}"`)
    result.fens.push(chess.fen())
    result.sans.push(move.san)
    result.lastMoves.push([move.from, move.to])
  }
  return result
}

/**
 * 기보 표시용 수 번호 라벨. 백 수는 "3.", 흑 수가 줄 처음이면 "3..." 를 붙인다.
 * @param replayed replay() 결과
 * @param ply 0부터 센 수 위치
 * @returns 붙일 번호 라벨 (흑 수 중간이면 빈 문자열)
 */
export function moveLabel(replayed: Replay, ply: number): string {
  // 시작이 흑 차례면 한 칸 밀어서 계산
  const offset = replayed.blackFirst ? 1 : 0
  const index = ply + offset
  const number = replayed.startMoveNumber + Math.floor(index / 2)
  if (index % 2 === 0) return `${number}.`
  return ply === 0 ? `${number}...` : ''
}

/** 공백으로 나눈 토큰 (빈 토큰 제외) */
function tokens(text: string): string[] {
  return text.trim() === '' ? [] : text.trim().split(/\s+/)
}
