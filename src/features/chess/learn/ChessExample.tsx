/**
 * MDX 용 체스 예제 (plan.md 11.3): 위치 또는 수순을 보드에 그리고 한 수씩 넘겨 본다.
 * @example
 * <ChessExample label="이탈리안 게임" moves="e4 e5 Nf3 Nc6 Bc4 Bc5" arrows="c4-f7:g c5-f2:b">설명</ChessExample>
 */
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { moveLabel, parseArrows, parseSquares, replay, type ArrowColor } from '../../../core/chess/notation'
import { ARROW_COLORS, ARROW_LABELS } from '../arrowColors'
import { ChessBoard } from '../ChessBoard'
import styles from '../Chess.module.css'

/** ChessExample props (모두 문자열 → MDX 에서 쓰기 쉬움) */
export interface ChessExampleProps {
  /** 예제 제목 */
  label?: string
  /** 시작 위치 FEN (생략 시 초기 배치) */
  fen?: string
  /** SAN 수순 ("1.e4 e5 2.Nf3", 수 번호 생략 가능) */
  moves?: string
  /** 마지막 위치에 그릴 화살표 ("c4-f7:g c5-f2:b") */
  arrows?: string
  /** 마지막 위치에서 테두리로 강조할 칸 ("d4 e4 d5 e5") */
  highlight?: string
  /** 아래쪽 색 */
  orientation?: 'white' | 'black'
  /** 처음 보여 줄 위치: end(기본, 수순 끝) | start */
  initial?: 'start' | 'end'
  /** 보드 아래 설명 */
  children?: ReactNode
}

/**
 * 수순 재생 보드. 화살표·강조는 수순 끝 위치에서만 보인다 (가이드 그림 = 최종 위치).
 */
export function ChessExample({ label, fen, moves, arrows, highlight, orientation, initial = 'end', children }: ChessExampleProps) {
  // 표기 오류·불법 수는 여기서 예외 → 문서 렌더링 테스트가 잡는다
  const replayed = useMemo(() => replay(moves, fen), [moves, fen])
  const arrowList = useMemo(() => parseArrows(arrows), [arrows])
  const squares = useMemo(() => parseSquares(highlight), [highlight])
  const last = replayed.sans.length
  const [ply, setPly] = useState(initial === 'end' ? last : 0)
  const atEnd = ply === last
  const usedColors = [...new Set(arrowList.map((a) => a.color))] as ArrowColor[]

  return (
    <figure className={styles.figure}>
      {label && <figcaption className={styles.figLabel}>{label}</figcaption>}
      <ChessBoard
        fen={replayed.fens[ply]}
        orientation={orientation}
        arrows={atEnd ? arrowList : []}
        highlight={atEnd ? squares : []}
        lastMove={ply > 0 ? replayed.lastMoves[ply - 1] : undefined}
        label={label ? `${label} 보드` : undefined}
      />

      {last > 0 && (
        <>
          <div className={styles.stepper}>
            <button type="button" onClick={() => setPly(0)} disabled={ply === 0} aria-label="처음 위치">
              <ChevronsLeft size={16} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setPly(ply - 1)} disabled={ply === 0} aria-label="이전 수">
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span aria-live="polite">
              {ply}/{last}
            </span>
            <button type="button" onClick={() => setPly(ply + 1)} disabled={atEnd} aria-label="다음 수">
              <ChevronRight size={16} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setPly(last)} disabled={atEnd} aria-label="마지막 위치">
              <ChevronsRight size={16} aria-hidden="true" />
            </button>
          </div>

          <ol className={styles.moveList} aria-label="기보">
            {replayed.sans.map((san, i) => (
              <li key={i}>
                {moveLabel(replayed, i) && <span className={styles.moveNo}>{moveLabel(replayed, i)}</span>}
                <button type="button" aria-current={ply === i + 1 ? 'step' : undefined} onClick={() => setPly(i + 1)}>
                  {san}
                </button>
              </li>
            ))}
          </ol>
        </>
      )}

      {usedColors.length > 0 && <ArrowLegend colors={usedColors} />}
      {children && <div className={styles.caption}>{children}</div>}
    </figure>
  )
}

/**
 * 화살표 색 범례 (쓰인 색만)
 * @param props.colors 표시할 색
 */
export function ArrowLegend({ colors }: { colors: readonly ArrowColor[] }) {
  return (
    <p className={styles.legend}>
      {colors.map((c) => (
        <span key={c}>
          <i className={styles.legendArrow} style={{ background: ARROW_COLORS[c] }} aria-hidden="true" />
          {ARROW_LABELS[c]}
        </span>
      ))}
    </p>
  )
}
