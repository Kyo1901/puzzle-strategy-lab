import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { KakuroTechniqueId } from '../../../core/kakuro/board'
import { K_TECHNIQUE_BY_ID } from '../../../core/kakuro/techniques'
import learn from '../../sudoku/learn/Learn.module.css'
import { KakuroSvg } from './KakuroSvg'
import styles from './KakuroLearn.module.css'
import { cropFor, maskMap, traceSolve } from './trace'
import { usePuzzle } from './usePuzzle'

/** 예제 판 속성 */
export interface KakuroExampleProps {
  /** 문제 id (예: "hard-06") */
  puzzle: string
  /** 논리 풀이의 몇 번째 단계인가 (0부터) */
  step: number
  /** 그 단계의 기법 — 데이터가 바뀌어 어긋나면 알려 주기 위한 확인용 */
  technique: KakuroTechniqueId
  /** 스크린 리더용 그림 설명 */
  label: string
  children?: ReactNode
}

const STAGES = ['판 상태', '근거', '결론'] as const

/**
 * 학습 문서용 가쿠로 예제 판: 실제 문제의 논리 풀이 기록에서 한 단계를 골라
 * "판 상태 → 근거(런·영역 강조) → 결론(확정·제거)" 순서로 넘겨 본다.
 */
export function KakuroExample({ puzzle: id, step: index, technique, label, children }: KakuroExampleProps) {
  const puzzle = usePuzzle(id)
  const trace = useMemo(() => (puzzle ? traceSolve(puzzle) : null), [puzzle])
  const [stage, setStage] = useState(2)
  if (puzzle === undefined) return <figure className={learn.figure} aria-busy="true" />
  const step = trace?.steps[index]
  if (!trace || !step || step.technique !== technique) {
    return (
      <p role="alert">
        예제를 찾을 수 없습니다: {id} {index}단계 ({technique})
      </p>
    )
  }
  const { board } = trace
  const grid = trace.grids[index]
  const crop = cropFor(board, step)
  // 후보는 보이는 범위의 빈칸 모두에 표시
  const cands = new Map<number, number>()
  for (let r = crop.r[0]; r <= crop.r[1]; r++)
    for (let c = crop.c[0]; c <= crop.c[1]; c++) {
      const i = r * board.cols + c
      if (board.white[i] && !grid.values[i]) cands.set(i, grid.cands[i])
    }
  const hi = new Set(step.runs.flatMap((id) => [board.runs[id].clue, ...board.runs[id].cells]))
  const showEvidence = stage >= 1
  const showConclusion = stage === 2
  const tech = K_TECHNIQUE_BY_ID[technique]

  return (
    <figure className={learn.figure}>
      <KakuroSvg
        board={board}
        r={crop.r}
        c={crop.c}
        values={grid.values}
        cands={cands}
        hi={showEvidence ? hi : undefined}
        region={showEvidence ? new Set(step.region) : undefined}
        place={showConclusion ? new Map(step.placements.map((p) => [p.cell, p.digit])) : undefined}
        elim={showConclusion ? maskMap(step.eliminations) : undefined}
        label={label}
      />
      <div className={learn.stepper}>
        <button type="button" onClick={() => setStage((s) => s - 1)} disabled={stage === 0} aria-label="이전 단계">
          <ChevronLeft size={16} />
        </button>
        <span aria-live="polite">
          {stage + 1}/3 · {STAGES[stage]}
        </span>
        <button type="button" onClick={() => setStage((s) => s + 1)} disabled={stage === 2} aria-label="다음 단계">
          <ChevronRight size={16} />
        </button>
      </div>
      <div className={styles.legend}>
        <span>
          <i className={`${styles.sw} ${styles.swHi}`} />
          살펴보는 런
        </span>
        {step.region.length > 0 && (
          <span>
            <i className={`${styles.sw} ${styles.swRegion}`} />
            영역
          </span>
        )}
        {step.placements.length > 0 && (
          <span>
            <i className={`${styles.sw} ${styles.swPlace}`} />
            확정
          </span>
        )}
        {step.eliminations.length > 0 && (
          <span>
            <i className={`${styles.sw} ${styles.swElim}`} />
            지우는 후보
          </span>
        )}
      </div>
      <figcaption className={styles.caption}>
        {showConclusion && (
          <p>
            <b>
              {tech.name} · 엔진 기록 ({id}, {index + 1}단계)
            </b>{' '}
            {step.description}
          </p>
        )}
        {children}
      </figcaption>
    </figure>
  )
}
