import { Eraser, Lightbulb, PencilLine, Redo2, Sparkles, Undo2 } from 'lucide-react'
import { keepFocus } from '../../lib/keepFocus'
import { useLongPress } from '../../lib/useLongPress'
import { LockHint } from '../sudoku/LockHint'
import styles from '../sudoku/Sudoku.module.css'
import { useKakuroGame } from './useKakuroGame'

/** 숫자 패드 + 도구 버튼 (스도쿠 화면과 같은 배치·단축키) */
export function Controls() {
  const s = useKakuroGame()
  const disabled = s.status !== 'playing'
  // 길게 누르기 = 숫자 고정, 짧게 누르기 = 고정 중이면 고정 옮기기/해제, 아니면 선택 칸에 입력
  const press = useLongPress<number>(
    (d) => useKakuroGame.getState().toggleLock(d),
    (d) => {
      const g = useKakuroGame.getState()
      if (g.lockedDigit !== null) g.toggleLock(d)
      else g.input(d)
    },
  )
  const tools: { label: string; icon: React.ReactNode; onClick(): void; off?: boolean; active?: boolean }[] = [
    { label: '실행 취소 (Ctrl+Z)', icon: <Undo2 size={18} />, onClick: s.undo, off: !s.past.length },
    { label: '다시 실행 (Ctrl+Y)', icon: <Redo2 size={18} />, onClick: s.redo, off: !s.future.length },
    { label: '지우기 (Backspace)', icon: <Eraser size={18} />, onClick: s.erase },
    { label: '메모 모드 (N)', icon: <PencilLine size={18} />, onClick: s.toggleNoteMode, active: s.noteMode },
    { label: '자동 후보 (A)', icon: <Sparkles size={18} />, onClick: s.toggleAutoCandidates, active: s.autoCandidates },
    { label: '힌트 (H)', icon: <Lightbulb size={18} />, onClick: s.nextHintStage },
  ]
  return (
    <div className={styles.controls}>
      <div className={styles.tools}>
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            className={`${styles.tool} ${t.active ? styles.toolActive : ''}`}
            onClick={t.onClick}
            onMouseDown={keepFocus}
            disabled={disabled || t.off}
            aria-label={t.label}
            aria-pressed={t.active}
            title={t.label}
          >
            {t.icon}
            <span className={styles.toolLabel}>{t.label.replace(/ \(.*\)$/, '')}</span>
          </button>
        ))}
      </div>
      <div className={styles.pad} aria-label="숫자 입력">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button
            key={d}
            type="button"
            className={`${styles.padButton} ${s.noteMode ? styles.padNote : ''} ${s.lockedDigit === d ? styles.padLocked : ''}`}
            {...press(d)}
            disabled={disabled}
            aria-label={`${d} ${s.noteMode ? '메모' : '입력'} (길게 누르면 고정)`}
            aria-pressed={s.lockedDigit === d}
          >
            <span>{d}</span>
          </button>
        ))}
      </div>
      <LockHint locked={s.lockedDigit} noteMode={s.noteMode} />
    </div>
  )
}
