import { Eraser, Lightbulb, PencilLine, Redo2, Sparkles, Undo2 } from 'lucide-react'
import { keepFocus } from '../../lib/keepFocus'
import { useLongPress } from '../../lib/useLongPress'
import { remainingCounts } from './gameActions'
import { LockHint } from './LockHint'
import styles from './Sudoku.module.css'
import { useSudokuGame } from './useSudokuGame'

/** 숫자 패드 + 도구 버튼 */
export function Controls() {
  const s = useSudokuGame()
  const remaining = remainingCounts(s.values)
  const disabled = s.status !== 'playing'
  // 길게 누르기 = 숫자 고정, 짧게 누르기 = 고정 중이면 고정 옮기기/해제, 아니면 선택 칸에 입력
  const press = useLongPress<number>(
    (d) => useSudokuGame.getState().toggleLock(d),
    (d) => {
      const g = useSudokuGame.getState()
      if (g.lockedDigit !== null) g.toggleLock(d)
      else g.input(d)
    },
  )

  return (
    <div className={styles.controls}>
      <div className={styles.tools}>
        <ToolButton label="실행 취소 (Ctrl+Z)" onClick={s.undo} disabled={disabled || s.past.length === 0}>
          <Undo2 size={18} />
        </ToolButton>
        <ToolButton label="다시 실행 (Ctrl+Y)" onClick={s.redo} disabled={disabled || s.future.length === 0}>
          <Redo2 size={18} />
        </ToolButton>
        <ToolButton label="지우기 (Backspace)" onClick={s.erase} disabled={disabled}>
          <Eraser size={18} />
        </ToolButton>
        <ToolButton label="메모 모드 (N)" onClick={s.toggleNoteMode} active={s.noteMode} disabled={disabled}>
          <PencilLine size={18} />
        </ToolButton>
        <ToolButton label="자동 후보 (A)" onClick={s.toggleAutoCandidates} active={s.autoCandidates} disabled={disabled}>
          <Sparkles size={18} />
        </ToolButton>
        <ToolButton label="힌트 (H)" onClick={s.nextHintStage} disabled={disabled}>
          <Lightbulb size={18} />
        </ToolButton>
      </div>

      <div className={styles.pad} aria-label="숫자 입력">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button
            key={d}
            type="button"
            className={`${styles.padButton} ${s.noteMode ? styles.padNote : ''} ${s.lockedDigit === d ? styles.padLocked : ''}`}
            {...press(d)}
            disabled={disabled || remaining[d] === 0}
            aria-label={`${d} 입력 (남은 ${remaining[d]}개, 길게 누르면 고정)`}
            aria-pressed={s.lockedDigit === d}
          >
            <span>{d}</span>
            <small>{remaining[d]}</small>
          </button>
        ))}
      </div>
      <LockHint locked={s.lockedDigit} noteMode={s.noteMode} />
    </div>
  )
}

/** 아이콘 도구 버튼 */
function ToolButton(props: {
  label: string
  onClick(): void
  disabled?: boolean
  active?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className={`${styles.tool} ${props.active ? styles.toolActive : ''}`}
      onClick={props.onClick}
      onMouseDown={keepFocus}
      disabled={props.disabled}
      aria-label={props.label}
      aria-pressed={props.active}
      title={props.label}
    >
      {props.children}
      <span className={styles.toolLabel}>{props.label.replace(/ \(.*\)$/, '')}</span>
    </button>
  )
}
