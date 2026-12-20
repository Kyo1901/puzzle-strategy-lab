import { RotateCcw } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { TECHNIQUE_BY_ID } from '../../core/sudoku/techniques'
import { DIFFICULTY_NAME } from '../../core/difficulty'
import type { Difficulty } from '../../core/types'
import { EXAMPLE_PUZZLES } from '../../data/sudoku-examples'
import { formatTime, startGame, type PuzzleSource } from './gameActions'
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
 * @param props.source 학습 문서에서 지정한 퍼즐 출처 (기법 연습·예제)
 */
export function SudokuPlay({ difficulty, source = {} }: { difficulty: Difficulty; source?: PuzzleSource }) {
  const { status, elapsedMs, hintsUsed, puzzle } = useSudokuGame()
  const { technique, example } = source
  // 힌트가 열려 있으면 휴대폰에서 판을 줄여 힌트 띠와 숫자판이 함께 보이게 (plan.md 18.4)
  const hintOpen = useSudokuGame((s) => s.hintStage > 0 && s.hint !== null)

  useEffect(() => {
    void startGame(difficulty, false, { technique, example })
  }, [difficulty, technique, example])

  /** 새 퍼즐: 기법 연습 중이면 같은 기법의 다른 퍼즐, 아니면 같은 난이도 */
  const newPuzzle = () => void startGame(difficulty, true, { technique })
  // 출처 표시 (예: "X-윙 연습", "가이드 익스트림 Level 1")
  const sourceLabel = example
    ? EXAMPLE_PUZZLES[example]?.title
    : technique
      ? `${TECHNIQUE_BY_ID[technique].name} 연습`
      : null
  useKeyboard()
  useTimer()

  return (
    <div className={`${styles.layout} ${hintOpen && status === 'playing' ? styles.hintOpen : ''}`}>
      <div className={styles.boardWrap}>
        {status === 'loading' || status === 'idle' ? (
          <div className={styles.loading} role="status">
            퍼즐을 만드는 중… {difficulty === 'hard' && '(중급은 몇 초 걸릴 수 있습니다)'}
          </div>
        ) : (
          <SudokuBoard />
        )}
      </div>

      <aside className={styles.side}>
        <div className={styles.meta}>
          <span className={styles.badge}>{DIFFICULTY_NAME[difficulty]}</span>
          {sourceLabel && <span className={styles.badge}>{sourceLabel}</span>}
          <span className={styles.timer} aria-label="경과 시간">
            {formatTime(elapsedMs)}
          </span>
          <span className={styles.muted}>힌트 {hintsUsed}회</span>
        </div>

        {status === 'solved' ? (
          <div className={`${styles.panelBox} ${styles.solvedBox}`}>
            <h2 className={styles.panelTitle}>완료</h2>
            <p>
              {formatTime(elapsedMs)}, 힌트 {hintsUsed}회
              {puzzle && `, 사용 기법 ${puzzle.techniques.length}종`}
            </p>
            <button type="button" className={styles.primary} onClick={newPuzzle}>
              새 퍼즐
            </button>
            {puzzle && (
              <Link className={styles.replayLink} to={`/sudoku/replay?p=${puzzle.givens}`}>
                풀이 과정 다시 보기
              </Link>
            )}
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
                newPuzzle()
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
