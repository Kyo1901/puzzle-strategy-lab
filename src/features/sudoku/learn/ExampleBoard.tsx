import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { colOf, rowOf } from '../../../core/sudoku/grid'
import styles from './Learn.module.css'
import { parseAreas, parseBoxes, parseLinks, parseMarks, type CellMark } from './notation'

/** 예제 판 속성. 모든 칸 목록은 notation.ts 의 표기법을 쓴다. */
export interface ExampleBoardProps {
  /** 스크린 리더용 그림 설명 */
  label: string
  /** 이미 놓인 숫자 (회색) — "R1C1:5" */
  given?: string
  /** 일반 후보 (본문색) — "R1C3:1" */
  cand?: string
  /** 근거가 되는 칸 (채운 원) — "R4C3:2", 숫자 2개 이상이면 후보 쌍 표시 */
  base?: string
  /** 결론을 연결하는 칸 (고리) */
  ring?: string
  /** 지워지는 후보 (빨강 취소선) — 결론 단계에 표시 */
  elim?: string
  /** 확정되는 칸 — 결론 단계에 표시 */
  place?: string
  /** 옅게 칠할 영역 — "r3 c7 b3 R5C5". 겹친 칸은 더 진하게 */
  shade?: string
  /** 겹친 영역을 진하게 칠할지 (기본 true) */
  overlap?: boolean
  /** 테두리를 강조할 박스 — "b1" */
  outline?: string
  /** 강한 연결(실선) — "R3C4-R3C6" */
  strong?: string
  /** 약한 연결·보조선(점선) */
  weak?: string
  /** 범례 표시 (기본 true) */
  legend?: boolean
  /** 그림 아래 설명 */
  children?: ReactNode
}

/** 칸 한 변 길이와 좌표 여백 (축 번호 자리) */
const SIZE = 40
const PAD = 26
const VIEW = PAD + SIZE * 9 + 6

/** 칸 중심 좌표 */
const center = (cell: number) => ({ x: PAD + colOf(cell) * SIZE + SIZE / 2, y: PAD + rowOf(cell) * SIZE + SIZE / 2 })


/**
 * 학습 문서용 읽기 전용 9×9 판 (SVG).
 * 가이드의 도해 규칙(근거 칸=채운 원, 연결 칸=고리, 제거 후보=빨강 취소선, 연결선)을 사이트 색 토큰으로 그린다.
 * 근거·결론이 있으면 "판 상태 → 근거 → 결론" 순서로 한 단계씩 넘겨 볼 수 있다.
 */
export function ExampleBoard(props: ExampleBoardProps) {
  const { label, overlap = true, legend = true, children } = props

  // 문자열 표기 → 좌표 데이터 (props 가 바뀔 때만 다시 계산)
  const data = useMemo(
    () => ({
      given: parseMarks(props.given),
      cand: parseMarks(props.cand),
      base: parseMarks(props.base),
      ring: parseMarks(props.ring),
      elim: parseMarks(props.elim),
      place: parseMarks(props.place),
      shade: parseAreas(props.shade),
      outline: parseBoxes(props.outline),
      strong: parseLinks(props.strong),
      weak: parseLinks(props.weak),
    }),
    [props.given, props.cand, props.base, props.ring, props.elim, props.place, props.shade, props.outline, props.strong, props.weak],
  )

  const hasEvidence = data.base.length + data.ring.length + data.strong.length + data.weak.length > 0
  const hasConclusion = data.elim.length + data.place.length > 0
  // 단계: 판 상태 → (근거) → (결론). 그림에 있는 것만 단계로 만든다.
  const stageNames = ['판 상태', ...(hasEvidence ? ['근거'] : []), ...(hasConclusion ? ['결론'] : [])]
  const lastStage = stageNames.length - 1
  // 기본은 마지막(전체) 단계. 단계가 둘 이상일 때만 넘기기 버튼을 보여 준다.
  const [stage, setStage] = useState(lastStage)
  const showEvidence = hasEvidence && stage >= 1
  const showConclusion = hasConclusion && stage === lastStage && stage > 0

  // 칸마다 칠해진 횟수 → 1 이면 옅게, 2 이상이면 진하게
  const shadeCount = new Map<number, number>()
  for (const cell of data.shade) shadeCount.set(cell, (shadeCount.get(cell) ?? 0) + 1)

  return (
    <figure className={styles.figure}>
      <svg className={styles.board} viewBox={`0 0 ${VIEW} ${VIEW}`} role="img" aria-label={label}>
        {[...shadeCount].map(([cell, count]) => (
          <rect
            key={`s${cell}`}
            className={overlap && count > 1 ? styles.shade2 : styles.shade}
            x={PAD + colOf(cell) * SIZE}
            y={PAD + rowOf(cell) * SIZE}
            width={SIZE}
            height={SIZE}
          />
        ))}
        <GridLines />
        {data.outline.map((box) => (
          <rect
            key={`o${box}`}
            className={styles.outline}
            x={PAD + (box % 3) * SIZE * 3 + 2}
            y={PAD + Math.floor(box / 3) * SIZE * 3 + 2}
            width={SIZE * 3 - 4}
            height={SIZE * 3 - 4}
            rx={4}
          />
        ))}
        {showEvidence && data.strong.map((path, i) => <Path key={`l${i}`} path={path} className={styles.strong} />)}
        {showEvidence && data.weak.map((path, i) => <Path key={`w${i}`} path={path} className={styles.weak} />)}
        <Axis />
        {data.given.map((m) => (
          <Digits key={`g${m.cell}`} mark={m} className={styles.tGiven} />
        ))}
        {data.cand.map((m) => (
          <Digits key={`c${m.cell}`} mark={m} className={styles.tCand} />
        ))}
        {/* 근거 단계 전에는 근거·연결 칸을 일반 후보처럼 보여 준다 */}
        {[...data.base, ...data.ring].map((m) =>
          showEvidence ? null : <Digits key={`p${m.cell}`} mark={m} className={styles.tCand} />,
        )}
        {showEvidence && data.base.map((m) => <Marker key={`b${m.cell}`} mark={m} kind="base" />)}
        {showEvidence && data.ring.map((m) => <Marker key={`k${m.cell}`} mark={m} kind="ring" />)}
        {data.elim.map((m) =>
          showConclusion ? (
            <Marker key={`e${m.cell}`} mark={m} kind="elim" />
          ) : (
            <Digits key={`e${m.cell}`} mark={m} className={styles.tCand} />
          ),
        )}
        {/* 확정 칸은 결론 단계 전에는 비워 둔다 */}
        {showConclusion && data.place.map((m) => <Marker key={`x${m.cell}`} mark={m} kind="place" />)}
      </svg>

      {lastStage > 0 && (
        <div className={styles.stepper}>
          <button type="button" onClick={() => setStage((s) => s - 1)} disabled={stage === 0} aria-label="이전 단계">
            <ChevronLeft size={16} />
          </button>
          <span aria-live="polite">
            {stage + 1}/{lastStage + 1} · {stageNames[stage]}
          </span>
          <button type="button" onClick={() => setStage((s) => s + 1)} disabled={stage === lastStage} aria-label="다음 단계">
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {legend && (
        <Legend
          base={data.base.length > 0}
          ring={data.ring.length > 0}
          place={data.place.length > 0}
          elim={data.elim.length > 0}
          given={data.given.length > 0}
        />
      )}
      {children && <figcaption className={styles.caption}>{children}</figcaption>}
    </figure>
  )
}

/** 칸 선(얇게)과 박스 선(굵게) */
function GridLines() {
  const lines = []
  for (let i = 0; i <= 9; i++) {
    const p = PAD + i * SIZE
    const cls = i % 3 === 0 ? styles.gridBold : styles.gridThin
    lines.push(<line key={`v${i}`} className={cls} x1={p} y1={PAD} x2={p} y2={PAD + SIZE * 9} />)
    lines.push(<line key={`h${i}`} className={cls} x1={PAD} y1={p} x2={PAD + SIZE * 9} y2={p} />)
  }
  return <g>{lines}</g>
}

/** 위쪽 열 번호, 왼쪽 행 번호 */
function Axis() {
  return (
    <g className={styles.axis}>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <text x={PAD + i * SIZE + SIZE / 2} y={15}>
            {i + 1}
          </text>
          <text x={13} y={PAD + i * SIZE + SIZE / 2}>
            {i + 1}
          </text>
        </g>
      ))}
    </g>
  )
}

/** 칸 중앙에 숫자 표시 (여러 개면 작은 글씨로 나란히) */
function Digits({ mark, className }: { mark: CellMark; className: string }) {
  const { x, y } = center(mark.cell)
  const multi = mark.digits.length > 1
  return (
    <text className={`${styles.digit} ${className}`} x={x} y={y + 0.5} style={multi ? { fontSize: 11 } : undefined}>
      {mark.digits.join(' ')}
    </text>
  )
}

/** 근거(채운 원)·연결/확정(고리)·제거(빨강 점선 원 + 사선) 표시 */
function Marker({ mark, kind }: { mark: CellMark; kind: 'base' | 'ring' | 'place' | 'elim' }) {
  const { x, y } = center(mark.cell)
  const multi = mark.digits.length > 1
  const shape = { base: styles.mBase, ring: styles.mRing, place: styles.mRing, elim: styles.mElim }[kind]
  const text = { base: styles.tBase, ring: styles.tRing, place: styles.tRing, elim: styles.tElim }[kind]
  return (
    <g>
      {multi ? (
        // 후보 쌍은 알약 모양
        <rect className={shape} x={x - 17} y={y - 12} width={34} height={24} rx={8} />
      ) : (
        <circle className={shape} cx={x} cy={y} r={15} />
      )}
      <Digits mark={mark} className={text} />
      {kind === 'elim' && <line className={styles.strike} x1={x - 11} y1={y + 11} x2={x + 11} y2={y - 11} />}
    </g>
  )
}

/** 칸 중심을 잇는 선 */
function Path({ path, className }: { path: number[]; className: string }) {
  const points = path.map((cell) => {
    const { x, y } = center(cell)
    return `${x},${y}`
  })
  return <polyline className={className} points={points.join(' ')} />
}

/** 그림에 쓰인 표시만 골라 보여 주는 범례 */
function Legend(p: { base: boolean; ring: boolean; place: boolean; elim: boolean; given: boolean }) {
  const { base, ring, place, elim, given } = p
  if (!base && !ring && !place && !elim) return null
  return (
    <div className={styles.legend}>
      {base && (
        <span>
          <i className={`${styles.dot} ${styles.dotBase}`} />
          근거가 되는 칸
        </span>
      )}
      {ring && (
        <span>
          <i className={`${styles.dot} ${styles.dotRing}`} />
          결론을 연결하는 칸
        </span>
      )}
      {place && (
        <span>
          <i className={`${styles.dot} ${styles.dotRing}`} />
          확정되는 칸
        </span>
      )}
      {elim && (
        <span>
          <i className={`${styles.dot} ${styles.dotElim}`} />
          지워지는 후보
        </span>
      )}
      {given && (
        <span>
          <i className={`${styles.dot} ${styles.dotGiven}`} />
          이미 놓인 숫자
        </span>
      )}
    </div>
  )
}
