/**
 * 체스 공통 보드 (plan.md 11.2): react-chessboard 래퍼.
 * 학습 예제·문서 속 문제·퍼즐 트레이너·엔진 대국이 모두 이 컴포넌트를 쓴다.
 * - 칸 색은 사이트 토큰(--board-light/--board-dark) → 다크/라이트 자동
 * - 화살표 3색(g/b/r), 칸 강조, 마지막 수, 체크 표시
 * - 드래그 외에 "기물 클릭 → 도착 칸 클릭" 으로도 둘 수 있다 (터치·접근성)
 */
import { Chess, type Square } from 'chess.js'
import { useId, useMemo, useState, type CSSProperties } from 'react'
import { Chessboard, type PieceDropHandlerArgs, type SquareHandlerArgs } from 'react-chessboard'
import type { ArrowSpec } from '../../core/chess/notation'
import { ARROW_COLORS } from './arrowColors'
import styles from './Chess.module.css'

const LAST_MOVE: CSSProperties = { backgroundColor: 'var(--board-last)' }
const HIGHLIGHT: CSSProperties = { boxShadow: 'inset 0 0 0 4px var(--color-accent)' }
const SELECTED: CSSProperties = { backgroundColor: 'color-mix(in srgb, var(--color-accent) 45%, transparent)' }
const CHECK: CSSProperties = {
  background: 'radial-gradient(circle, var(--board-check) 0%, color-mix(in srgb, var(--board-check) 45%, transparent) 45%, transparent 75%)',
}

/** ChessBoard props */
export interface ChessBoardProps {
  /** 표시할 위치 */
  fen: string
  /** 아래쪽 색 (기본 백) */
  orientation?: 'white' | 'black'
  arrows?: readonly ArrowSpec[]
  /** 테두리로 강조할 칸 */
  highlight?: readonly Square[]
  /** 마지막 수 [출발, 도착] */
  lastMove?: readonly [Square, Square]
  /**
   * 사용자가 수를 두면 호출. true 를 돌려주면 수를 받아들인 것으로 본다.
   * 생략하면 보기 전용 보드.
   */
  onMove?: (from: Square, to: Square) => boolean
  /** 접근성 이름 */
  label?: string
}

/**
 * 체스 보드
 */
export function ChessBoard({ fen, orientation = 'white', arrows = [], highlight = [], lastMove, onMove, label }: ChessBoardProps) {
  const id = useId()
  const [selected, setSelected] = useState<Square | null>(null)
  const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w'

  // 체크 중이면 둘 차례 킹 칸을 찾는다
  const checkSquare = useMemo(() => {
    const chess = new Chess(fen)
    if (!chess.inCheck()) return undefined
    return chess.findPiece({ type: 'k', color: chess.turn() })[0]
  }, [fen])

  const squareStyles: Record<string, CSSProperties> = {}
  if (lastMove) for (const sq of lastMove) squareStyles[sq] = LAST_MOVE
  for (const sq of highlight) squareStyles[sq] = { ...squareStyles[sq], ...HIGHLIGHT }
  if (checkSquare) squareStyles[checkSquare] = { ...squareStyles[checkSquare], ...CHECK }
  if (selected) squareStyles[selected] = { ...squareStyles[selected], ...SELECTED }

  /** 드래그로 둔 수 */
  function handleDrop({ sourceSquare, targetSquare }: PieceDropHandlerArgs): boolean {
    setSelected(null)
    if (!onMove || !targetSquare || sourceSquare === targetSquare) return false
    return onMove(sourceSquare as Square, targetSquare as Square)
  }

  /** 클릭으로 두기: 내 기물 선택 → 도착 칸 */
  function handleSquareClick({ piece, square }: SquareHandlerArgs) {
    if (!onMove) return
    const own = piece?.pieceType.startsWith(turn) ?? false
    if (selected && !own) {
      onMove(selected, square as Square)
      setSelected(null)
      return
    }
    setSelected(own && selected !== square ? (square as Square) : null)
  }

  return (
    <div className={styles.board} role={onMove ? 'group' : 'img'} aria-label={label ?? '체스 보드'} data-fen={fen}>
      <Chessboard
        options={{
          id,
          position: fen,
          boardOrientation: orientation,
          allowDragging: Boolean(onMove),
          canDragPiece: ({ piece }) => piece.pieceType.startsWith(turn),
          onPieceDrop: handleDrop,
          onSquareClick: handleSquareClick,
          allowDrawingArrows: false,
          arrows: arrows.map((a) => ({ startSquare: a.from, endSquare: a.to, color: ARROW_COLORS[a.color] })),
          squareStyles,
          lightSquareStyle: { backgroundColor: 'var(--board-light)' },
          darkSquareStyle: { backgroundColor: 'var(--board-dark)' },
          // 좌표 글자는 반대편 칸 색으로 (기본값 갈색은 사이트 톤과 어긋남)
          darkSquareNotationStyle: { color: 'var(--board-light)', fontWeight: 600 },
          lightSquareNotationStyle: { color: 'var(--board-dark)', fontWeight: 600 },
          boardStyle: { borderRadius: 'var(--radius-sm)', overflow: 'hidden' },
          animationDurationInMs: 200,
        }}
      />
    </div>
  )
}
