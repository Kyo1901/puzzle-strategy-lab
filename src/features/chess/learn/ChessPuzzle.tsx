/**
 * MDX 용 문서 속 문제 (plan.md 11.3): 판에서 직접 두어 푼다.
 * 틀리면 "다시", 맞으면 상대 응수를 자동으로 두고, 끝나면 해설을 연다.
 * 힌트 1단계 = 모티프 이름, 2단계 = 움직일 기물 강조.
 * @example
 * <ChessPuzzle fen="r3k3/8/8/8/8/8/5PPP/6K1 b - - 0 1" solution="Ra1#" goal="한 수로 체크메이트" hint="백랭크 메이트">해설</ChessPuzzle>
 */
import type { Square } from 'chess.js'
import { CheckCircle2, Eye, Lightbulb, RotateCcw, XCircle } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { moveLabel, replay, splitMoves } from '../../../core/chess/notation'
import { expectedMove, judgeMove } from '../../../core/chess/puzzle'
import { ChessBoard } from '../ChessBoard'
import styles from '../Chess.module.css'

/** 상대 응수를 두기 전 잠깐 기다리는 시간 (내 수를 먼저 보여 주기 위함) */
const REPLY_DELAY_MS = 400

/** ChessPuzzle props */
export interface ChessPuzzleProps {
  /** 문제 위치 (둘 차례 = 푸는 사람). 생략 시 초기 배치 */
  fen?: string
  /** fen 에서 이 수순을 먼저 두고 시작 (오프닝 문제를 FEN 없이 쓰기 위함) */
  setup?: string
  /** 한 수짜리 문제에서 함께 정답으로 인정할 수 ("Qe7 Qf6") */
  also?: string
  /** 정답 수순 SAN: 내 수, 상대 응수, 내 수 … */
  solution: string
  /** 목표 (예: 2수 만에 체크메이트) */
  goal: string
  /** 힌트 1단계: 모티프 이름 */
  hint?: string
  /** 제목 */
  label?: string
  /** 해설 (풀거나 정답 보기 후 공개) */
  children?: ReactNode
  /** 풀었거나 정답을 본 순간 한 번 호출 (퍼즐 트레이너 기록용) */
  onFinish?: (outcome: PuzzleOutcome) => void
}

type Status = 'playing' | 'wrong' | 'solved' | 'revealed'

/** 문제 하나를 끝낸 결과 */
export interface PuzzleOutcome {
  /** 정답 보기 없이 풀었는가 */
  solved: boolean
  /** 틀린 수 횟수 */
  mistakes: number
  /** 쓴 힌트 단계 (0~2) */
  hints: number
}

/**
 * 직접 두는 체스 문제
 */
export function ChessPuzzle({ fen: startFen, setup, also, solution, goal, hint, label, children, onFinish }: ChessPuzzleProps) {
  // 시작 위치·정답 수순 검증 (불법 수면 예외 → 문서 테스트에서 드러남)
  const start = useMemo(() => replay(setup, startFen), [setup, startFen])
  const fen = start.fens.at(-1)!
  // 준비 수순의 마지막 수(상대가 방금 둔 수)를 처음부터 표시
  const setupLast = start.lastMoves.at(-1)
  const line = useMemo(() => replay(solution, fen), [solution, fen])
  const alsoList = useMemo(() => {
    const list = splitMoves(also ?? '')
    for (const san of list) replay(san, line.fens[line.fens.length - 2]) // 다른 정답도 합법인지 확인
    return list
  }, [also, line])
  const orientation = fen.split(' ')[1] === 'b' ? 'black' : 'white'
  const side = orientation === 'white' ? '백' : '흑'

  const [position, setPosition] = useState(fen)
  const [ply, setPly] = useState(0)
  const [lastMove, setLastMove] = useState<[Square, Square] | undefined>(setupLast)
  const [status, setStatus] = useState<Status>('playing')
  const [hintLevel, setHintLevel] = useState(0)
  const [waiting, setWaiting] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // 기록용: 이번 시도에서 틀린 횟수·쓴 힌트 단계
  const mistakes = useRef(0)
  const hintsUsed = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const finished = status === 'solved' || status === 'revealed'
  const nextFrom = hintLevel >= 2 && !finished ? expectedMove(position, line.sans[ply])?.from : undefined

  /** 판에서 둔 수 판정 */
  function handleMove(from: Square, to: Square): boolean {
    if (finished || waiting) return false
    const verdict = judgeMove(position, line.sans, ply, { from, to }, alsoList)
    if (verdict.kind === 'illegal') return false
    if (verdict.kind === 'wrong') {
      mistakes.current += 1
      setStatus('wrong')
      return false
    }
    setStatus('playing')
    setPosition(verdict.move.fen)
    setLastMove([verdict.move.from, verdict.move.to])
    setHintLevel(0)
    if (verdict.solved) {
      setStatus('solved')
      onFinish?.({ solved: true, mistakes: mistakes.current, hints: hintsUsed.current })
      return true
    }
    const { reply } = verdict
    if (reply) {
      setWaiting(true)
      timer.current = setTimeout(() => {
        setPosition(reply.fen)
        setLastMove([reply.from, reply.to])
        setPly((p) => p + 2)
        setWaiting(false)
      }, REPLY_DELAY_MS)
    }
    return true
  }

  /** 처음부터 다시 */
  function reset() {
    clearTimeout(timer.current)
    setPosition(fen)
    setPly(0)
    setLastMove(setupLast)
    setStatus('playing')
    setHintLevel(0)
    setWaiting(false)
  }

  /** 정답 수순 끝 위치를 보여 준다 */
  function reveal() {
    clearTimeout(timer.current)
    setWaiting(false)
    setPosition(line.fens.at(-1)!)
    setLastMove(line.lastMoves.at(-1))
    setStatus('revealed')
    onFinish?.({ solved: false, mistakes: mistakes.current, hints: hintsUsed.current })
  }

  return (
    <figure className={`${styles.figure} ${styles.puzzle}`}>
      {label && <figcaption className={styles.figLabel}>{label}</figcaption>}
      <p className={styles.goal}>
        <b>{side} 차례</b> · {goal}
      </p>
      <ChessBoard
        fen={position}
        orientation={orientation}
        lastMove={lastMove}
        highlight={nextFrom ? [nextFrom] : []}
        onMove={finished ? undefined : handleMove}
        label={`${label ?? '문제'} 보드, ${side} 차례`}
      />

      <div className={styles.puzzleBar}>
        <p className={styles.status} role="status">
          {status === 'playing' && (waiting ? '상대가 두는 중…' : ply > 0 ? '좋습니다. 계속 두세요.' : '보드에서 직접 두어 보세요.')}
          {status === 'wrong' && (
            <span className={styles.wrong}>
              <XCircle size={15} aria-hidden="true" /> 다시 생각해 보세요.
            </span>
          )}
          {status === 'solved' && (
            <span className={styles.right}>
              <CheckCircle2 size={15} aria-hidden="true" /> 정답입니다!
            </span>
          )}
          {status === 'revealed' && '정답 수순을 보여 드렸습니다.'}
        </p>
        <div className={styles.puzzleButtons}>
          {!finished && (
            <button type="button" onClick={() => {
                const next = Math.min(hintLevel + 1, 2)
                hintsUsed.current = Math.max(hintsUsed.current, next)
                setHintLevel(next)
              }} disabled={hintLevel >= 2}>
              <Lightbulb size={14} aria-hidden="true" /> 힌트
            </button>
          )}
          <button type="button" onClick={reset}>
            <RotateCcw size={14} aria-hidden="true" /> 다시
          </button>
          {!finished && (
            <button type="button" onClick={reveal}>
              <Eye size={14} aria-hidden="true" /> 정답 보기
            </button>
          )}
        </div>
      </div>

      {hintLevel >= 1 && !finished && (
        <p className={styles.hint}>
          힌트: {hint ?? '상대 킹과 지켜지지 않은 기물을 먼저 보세요.'}
          {hintLevel >= 2 && ' · 움직일 기물을 표시했습니다.'}
        </p>
      )}

      {finished && (
        <div className={styles.caption}>
          <p className={styles.solution}>
            정답:{' '}
            {line.sans.map((san, i) => (
              <span key={i}>
                {moveLabel(line, i)}
                {san}{' '}
              </span>
            ))}
          </p>
          {alsoList.length > 0 && <p>함께 정답으로 인정: {alsoList.join(', ')}</p>}
          {children}
        </div>
      )}
    </figure>
  )
}
