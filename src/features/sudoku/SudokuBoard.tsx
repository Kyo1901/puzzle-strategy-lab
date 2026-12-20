import { memo, useMemo } from 'react'
import { bit, boxOf, colOf, rowOf, UNITS } from '../../core/sudoku/grid'
import styles from './Sudoku.module.css'
import { conflictsOf, useSudokuGame, visibleCandidates } from './useSudokuGame'

/** 9×9 보드. 선택·피어·같은 숫자·충돌·힌트 강조를 계산해 칸에 넘긴다. */
export function SudokuBoard() {
  const { values, notes, given, selected, lockedDigit, autoCandidates, hint, hintStage, tapCell } = useSudokuGame()
  const cands = useMemo(() => visibleCandidates({ values, notes, autoCandidates }), [values, notes, autoCandidates])
  const conflicts = useMemo(() => new Set(conflictsOf(values)), [values])

  // 힌트 강조 (가이드 도해 규칙: 근거 = 옅은 강조, 확정 = 채움, 제거 = 빨강 취소선)
  const focus = new Set(hintStage >= 2 ? (hint?.focusCells ?? []) : [])
  const area = new Set(hintStage >= 2 ? (hint?.step?.units ?? []).flatMap((u) => UNITS[u]) : [])
  const elimByCell = new Map<number, number>()
  const placeByCell = new Map<number, number>()
  const evidenceDigits = new Map<number, number>()
  if (hintStage >= 3 && hint?.step) {
    for (const e of hint.step.eliminations) elimByCell.set(e.cell, (elimByCell.get(e.cell) ?? 0) | bit(e.digit))
    for (const p of hint.step.placements) placeByCell.set(p.cell, p.digit)
    for (const ev of hint.step.evidence) evidenceDigits.set(ev.cell, ev.digits.reduce((m, d) => m | bit(d), 0))
  }
  // 힌트 3단계에서 제거 대상 칸은 메모가 없어도 계산 후보를 보여 준다
  const autoAll = useMemo(() => visibleCandidates({ values, notes, autoCandidates: true }), [values, notes])

  // 같은 숫자 강조 기준: 숫자 고정 중이면 고정 숫자, 아니면 선택 칸의 값
  const selectedValue = lockedDigit ?? (selected !== null ? values[selected] : 0)

  return (
    <div className={styles.board} role="grid" aria-label="스도쿠 보드">
      {values.map((v, i) => {
        const isPeer =
          selected !== null &&
          i !== selected &&
          (rowOf(i) === rowOf(selected) || colOf(i) === colOf(selected) || boxOf(i) === boxOf(selected))
        const mask = elimByCell.has(i) ? autoAll[i] | cands[i] : cands[i]
        return (
          <Cell
            key={i}
            index={i}
            value={v}
            candidates={mask}
            given={given[i]}
            selected={i === selected}
            peer={isPeer}
            sameDigit={selectedValue !== 0 && v === selectedValue && i !== selected}
            noteMatch={selectedValue !== 0 && v === 0 && (mask & bit(selectedValue)) !== 0}
            conflict={conflicts.has(i)}
            focus={focus.has(i)}
            area={area.has(i)}
            eliminated={elimByCell.get(i) ?? 0}
            evidence={evidenceDigits.get(i) ?? 0}
            placement={placeByCell.get(i) ?? 0}
            mistake={hintStage >= 2 && (hint?.mistakes ?? []).includes(i)}
            onSelect={tapCell}
          />
        )
      })}
    </div>
  )
}

interface CellProps {
  index: number
  value: number
  candidates: number
  given: boolean
  selected: boolean
  peer: boolean
  sameDigit: boolean
  noteMatch: boolean
  conflict: boolean
  focus: boolean
  area: boolean
  eliminated: number
  evidence: number
  placement: number
  mistake: boolean
  onSelect(cell: number): void
}

/** 칸 하나. 값이 있으면 숫자, 없으면 후보 3×3 미니 그리드 */
const Cell = memo(function Cell(p: CellProps) {
  const r = rowOf(p.index), c = colOf(p.index)
  const cls = [
    styles.cell,
    p.given && styles.given,
    p.peer && styles.peer,
    p.area && styles.area,
    p.sameDigit && styles.same,
    p.focus && styles.focus,
    p.selected && styles.selected,
    (p.conflict || p.mistake) && styles.conflict,
    p.placement && styles.placement,
    (c === 2 || c === 5) && styles.edgeRight,
    (r === 2 || r === 5) && styles.edgeBottom,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      role="gridcell"
      className={cls}
      aria-label={`R${r + 1}C${c + 1} ${p.value || '빈칸'}`}
      aria-selected={p.selected}
      onMouseDown={() => p.onSelect(p.index)}
    >
      {p.value ? (
        <span className={styles.value}>{p.value}</span>
      ) : p.placement ? (
        <span className={styles.value}>{p.placement}</span>
      ) : (
        <span className={styles.notes}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
            const on = (p.candidates & bit(d)) !== 0
            const noteCls = [
              p.eliminated & bit(d) && styles.noteElim,
              p.evidence & bit(d) && styles.noteEvidence,
              p.noteMatch && on && styles.noteMatch,
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <i key={d} className={noteCls || undefined}>
                {on ? d : ''}
              </i>
            )
          })}
        </span>
      )}
    </div>
  )
})
