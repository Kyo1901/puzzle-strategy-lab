import { RotateCcw } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { DIFFICULTY_NAME } from '../../core/difficulty'
import type { Difficulty } from '../../core/types'
import { formatTime } from '../sudoku/gameActions'
import styles from '../sudoku/Sudoku.module.css'
import { ComboHelper } from './ComboHelper'
import { Controls } from './Controls'
import { startKakuro } from './gameActions'
import { HintPanel } from './HintPanel'
import { KakuroBoard } from './KakuroBoard'
import { useKakuroGame } from './useKakuroGame'

/** 키보드 조작: 방향키(백칸만)·1~9·Backspace·N·A·H·Ctrl+Z/Y·Esc */
function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const g = useKakuroGame.getState()
      if (e.target instanceof HTMLInputElement) return
      const key = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y')) {
        e.preventDefault()
        if (key === 'y' || e.shiftKey) g.redo()
        else g.undo()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const moves: Record<string, [number, number]> = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }
      if (moves[key]) {
        e.preventDefault()
        g.moveSelection(...moves[key])
      } else if (/^[1-9]$/.test(key)) g.input(Number(key))
      else if (key === 'backspace' || key === 'delete' || key === '0') g.erase()
      else if (key === 'n') g.toggleNoteMode()
      else if (key === 'a') g.toggleAutoCandidates()
      else if (key === 'h') g.nextHintStage()
      else if (key === 'escape') {
        // 숫자 고정 중이면 고정부터 풀고, 아니면 선택 해제
        if (g.lockedDigit !== null) g.toggleLock(g.lockedDigit)
        else g.select(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** 1초마다 타이머 증가 (탭이 보일 때만) */
function useTimer() {
  const tick = useKakuroGame((s) => s.tick)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') tick(1000)
    }, 1000)
    return () => window.clearInterval(id)
  }, [tick])
}

/**
 * 가쿠로 풀이 화면: 보드 | 사이드 패널(타이머·도구·조합 도우미·힌트)
 * @param props.difficulty 난이도
 */
export function KakuroPlay({ difficulty }: { difficulty: Difficulty }) {
  const { status, elapsedMs, hintsUsed, puzzle } = useKakuroGame()
  // 힌트가 열려 있으면 휴대폰에서 판을 줄여 힌트 띠와 숫자판이 함께 보이게 (plan.md 18.4)
  const hintOpen = useKakuroGame((s) => s.hintStage > 0 && s.hint !== null)
  useEffect(() => {
    void startKakuro(difficulty)
  }, [difficulty])
  useKeyboard()
  useTimer()
  const newPuzzle = () => void startKakuro(difficulty, true)

  return (
    <div className={`${styles.layout} ${hintOpen && status === 'playing' ? styles.hintOpen : ''}`}>
      <div className={styles.boardWrap}>
        {status === 'loading' || status === 'idle' ? (
          <div className={styles.loading} role="status">
            문제를 불러오는 중…
          </div>
        ) : (
          <KakuroBoard />
        )}
      </div>

      <aside className={styles.side}>
        <div className={styles.meta}>
          <span className={styles.badge}>{DIFFICULTY_NAME[difficulty]}</span>
          {puzzle && <span className={styles.badge}>{puzzle.id}</span>}
          <span className={styles.timer} aria-label="경과 시간">
            {formatTime(elapsedMs)}
          </span>
          <span className={styles.muted}>힌트 {hintsUsed}회</span>
        </div>

        {status === 'solved' ? (
          <div className={`${styles.panelBox} ${styles.solvedBox}`}>
            <h2 className={styles.panelTitle}>완료</h2>
            <p>
              {formatTime(elapsedMs)}, 힌트 {hintsUsed}회{puzzle && `, 사용 기법 ${puzzle.techniques.length}종`}
            </p>
            <button type="button" className={styles.primary} onClick={newPuzzle}>
              다음 문제
            </button>
            {puzzle && (
              <Link className={styles.replayLink} to={`/kakuro/replay?p=${puzzle.id}`}>
                풀이 과정 다시 보기
              </Link>
            )}
          </div>
        ) : (
          <>
            <Controls />
            <ComboHelper />
            <HintPanel />
          </>
        )}

        <div className={styles.footerActions}>
          <button
            type="button"
            className={styles.secondary}
            onClick={() => {
              const inProgress = status === 'playing' && useKakuroGame.getState().past.length > 0
              if (!inProgress || window.confirm('지금 풀던 문제를 버리고 다음 문제로 넘어갈까요?')) newPuzzle()
            }}
          >
            <RotateCcw size={14} /> 다음 문제
          </button>
          <Link to="/kakuro/learn" className={styles.learnLink}>
            기법 배우기
          </Link>
        </div>
      </aside>
    </div>
  )
}
