import { memo, useMemo } from 'react'
import { bit } from '../../core/kakuro/combos'
import { findConflicts } from '../../core/kakuro/board'
import { visibleCandidates } from './candidates'
import styles from './Kakuro.module.css'
import { useKakuroGame } from './useKakuroGame'

/**
 * 가쿠로 보드 (CSS Grid). 단서 칸은 대각선으로 나눠 왼쪽 아래 = 세로 합, 오른쪽 위 = 가로 합.
 * 선택 칸의 가로·세로 런, 규칙 위반, 힌트(런 강조 → 확정·제거)를 칸에 넘긴다.
 */
export function KakuroBoard() {
  const { board, values, notes, selected, lockedDigit, autoCandidates, hint, hintStage, tapCell } = useKakuroGame()
  const cands = useMemo(() => (board ? visibleCandidates(board, values, notes, autoCandidates) : []), [board, values, notes, autoCandidates])
  const autoAll = useMemo(() => (board ? visibleCandidates(board, values, notes, true) : []), [board, values, notes])
  const conflicts = useMemo(() => new Set(board ? findConflicts(board, values) : []), [board, values])
  if (!board) return null

  // 선택 칸이 속한 두 런
  const runCells = new Set(selected !== null ? board.runOf[selected].flatMap((id) => board.runs[id].cells) : [])
  const runClues = new Set(selected !== null ? board.runOf[selected].map((id) => board.runs[id].clue) : [])
  // 힌트 2단계: 관련 런·영역, 3단계: 확정·제거
  const focus = new Set(hintStage >= 2 ? [...(hint?.focusCells ?? []), ...(hint?.focusRuns ?? []).flatMap((id) => board.runs[id].cells)] : [])
  const focusClues = new Set(hintStage >= 2 ? (hint?.focusRuns ?? []).map((id) => board.runs[id].clue) : [])
  const elim = new Map<number, number>()
  const place = new Map<number, number>()
  if (hintStage >= 3 && hint?.step) {
    for (const e of hint.step.eliminations) elim.set(e.cell, (elim.get(e.cell) ?? 0) | bit(e.digit))
    for (const p of hint.step.placements) place.set(p.cell, p.digit)
  }
  const mistakes = new Set(hintStage >= 2 ? (hint?.mistakes ?? []) : [])

  return (
    <div className={styles.board} style={{ '--cols': board.cols } as React.CSSProperties} role="grid" aria-label="가쿠로 보드">
      {board.white.map((white, i) => {
        const name = `R${Math.floor(i / board.cols) + 1}C${(i % board.cols) + 1}`
        if (!white) {
          const [down, across] = board.clues[i]
          return <Clue key={i} name={name} down={down} across={across} active={runClues.has(i)} focus={focusClues.has(i)} />
        }
        return (
          <Cell
            key={i}
            index={i}
            name={name}
            value={values[i]}
            candidates={elim.has(i) ? autoAll[i] | cands[i] : cands[i]}
            selected={i === selected}
            same={lockedDigit !== null && values[i] === lockedDigit && i !== selected}
            inRun={runCells.has(i)}
            conflict={conflicts.has(i) || mistakes.has(i)}
            focus={focus.has(i)}
            eliminated={elim.get(i) ?? 0}
            placement={place.get(i) ?? 0}
            onSelect={tapCell}
          />
        )
      })}
    </div>
  )
}

/** 단서 칸 (합이 없는 흑칸 포함) */
const Clue = memo(function Clue(p: { name: string; down: number; across: number; active: boolean; focus: boolean }) {
  const has = p.down > 0 || p.across > 0
  const cls = [styles.black, has && styles.clue, p.active && styles.clueActive, p.focus && styles.clueFocus].filter(Boolean).join(' ')
  const label = has ? `${p.name} 단서${p.down ? ` 세로 합 ${p.down}` : ''}${p.across ? ` 가로 합 ${p.across}` : ''}` : `${p.name} 검은 칸`
  return (
    <div role="gridcell" className={cls} aria-label={label}>
      {p.across > 0 && <span className={styles.across}>{p.across}</span>}
      {p.down > 0 && <span className={styles.down}>{p.down}</span>}
    </div>
  )
})

interface CellProps {
  index: number
  name: string
  value: number
  candidates: number
  selected: boolean
  /** 고정 숫자와 같은 값 */
  same: boolean
  inRun: boolean
  conflict: boolean
  focus: boolean
  eliminated: number
  placement: number
  onSelect(cell: number): void
}

/** 백칸: 값이 있으면 숫자, 없으면 후보 3×3 */
const Cell = memo(function Cell(p: CellProps) {
  const cls = [styles.cell, p.inRun && styles.inRun, p.same && styles.same, p.focus && styles.focus, p.selected && styles.selected, p.conflict && styles.conflict, p.placement && styles.placement]
    .filter(Boolean)
    .join(' ')
  return (
    <div role="gridcell" className={cls} aria-label={`${p.name} ${p.value || '빈칸'}`} aria-selected={p.selected} onMouseDown={() => p.onSelect(p.index)}>
      {p.value ? (
        <span className={styles.value}>{p.value}</span>
      ) : p.placement ? (
        <span className={styles.value}>{p.placement}</span>
      ) : (
        <span className={styles.notes}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
            <i key={d} className={p.eliminated & bit(d) ? styles.noteElim : undefined}>
              {p.candidates & bit(d) ? d : ''}
            </i>
          ))}
        </span>
      )}
    </div>
  )
})
