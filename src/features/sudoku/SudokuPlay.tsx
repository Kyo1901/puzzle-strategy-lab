import { PartyPopper, RotateCcw } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import type { Difficulty } from '../../core/types'
import { formatTime, startGame } from './gameActions'
import { Controls } from './Controls'
import { HintPanel } from './HintPanel'
import styles from './Sudoku.module.css'
import { SudokuBoard } from './SudokuBoard'
import { useSudokuGame } from './useSudokuGame'

/** 키보드 조작: 방향키·1~9·Backspace·N·A·H·Ctrl+Z/Y */
function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const g = useSudokuGame.getState()
      if (e.target instanceof HTMLInputElement) return
      const key = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault()
        if (e.shiftKey) g.redo()
        else g.undo()
        return
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault()
        g.redo()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const moves: Record<string, [number, number]> = {
        arrowup: [-1, 0],
        arrowdown: [1, 0],
        arrowleft: [0, -1],
        arrowright: [0, 1],
      }
      if (moves[key]) {
        e.preventDefault()
        g.moveSelection(...moves[key])
      } else if (/^[1-9]$/.test(key)) g.input(Number(key))
      else if (key === 'backspace' || key === 'delete' || key === '0') g.erase()
      else if (key === 'n') g.toggleNoteMode()
      else if (key === 'a') g.toggleAutoCandidates()
      else if (key === 'h') g.nextHintStage()
      else if (key === 'escape') g.select(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** 1초마다 타이머 증가 (탭이 보일 때만) */
function useTimer() {
  const tick = useSudokuGame((s) => s.tick)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') tick(1000)
    }, 1000)
    return () => window.clearInterval(id)
  }, [tick])
}

/**
 * 스도쿠 풀이 화면: 보드 | 사이드 패널(타이머·힌트·도구)
 * @param props.difficulty 난이도
 */
export function SudokuPlay({ difficulty }: { difficulty: Difficulty }) {
  const { status, elapsedMs, hintsUsed, puzzle } = useSudokuGame()

  useEffect(() => {
    void startGame(difficulty)
  }, [difficulty])
  useKeyboard()
  useTimer()

  return (
    <div className={styles.layout}>
      <div className={styles.boardWrap}>
        {status === 'loading' || status === 'idle' ? (
          <div className={styles.loading} role="status">
            퍼즐을 만드는 중… {difficulty === 'hard' && '(hard 는 몇 초 걸릴 수 있습니다)'}
          </div>
        ) : (
          <SudokuBoard />
        )}
      </div>

      <aside className={styles.side}>
        <div className={styles.meta}>
          <span className={styles.badge}>{difficulty}</span>
          <span className={styles.timer} aria-label="경과 시간">
            {formatTime(elapsedMs)}
          </span>
          <span className={styles.muted}>힌트 {hintsUsed}회</span>
        </div>

        {status === 'solved' ? (
          <div className={`${styles.panelBox} ${styles.solvedBox}`}>
            <PartyPopper size={22} />
            <h2 className={styles.panelTitle}>완료!</h2>
            <p>
              {formatTime(elapsedMs)} · 힌트 {hintsUsed}회
              {puzzle && ` · 사용 기법 ${puzzle.techniques.length}종`}
            </p>
            <button type="button" className={styles.primary} onClick={() => void startGame(difficulty, true)}>
              새 퍼즐
            </button>
          </div>
        ) : (
          <>
            <Controls />
            <HintPanel />
          </>
        )}

        <div className={styles.footerActions}>
          <button
            type="button"
            className={styles.secondary}
            onClick={() => {
              // 풀던 판을 버리기 전에 확인
              const inProgress = status === 'playing' && useSudokuGame.getState().past.length > 0
              if (!inProgress || window.confirm('지금 풀던 퍼즐을 버리고 새 퍼즐을 시작할까요?')) {
                void startGame(difficulty, true)
              }
            }}
          >
            <RotateCcw size={14} /> 새 퍼즐
          </button>
          <Link to="/sudoku/learn" className={styles.learnLink}>
            기법 배우기
          </Link>
        </div>
      </aside>
    </div>
  )
}
