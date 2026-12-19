/**
 * PC(Stockfish) 대전 화면 (plan.md 11.6): /chess/play/:difficulty
 * 색 선택 → 대국 → 결과. 되돌리기·기권·PGN 복사/저장, 진행 자동 저장(새로고침 후 이어 두기).
 * 엔진 Worker 는 대국을 시작할 때 처음 만들어진다 (다른 화면에는 엔진 파일이 로드되지 않음).
 */
import type { Square } from 'chess.js'
import { Copy, Download, Flag, RotateCcw, Swords, Undo2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { StockfishEngine } from '../../../core/chess/engine'
import { ENGINE_LEVELS } from '../../../core/chess/levels'
import { DIFFICULTIES, type Difficulty } from '../../../core/types'
import { clearProgress, loadProgress, loadValue, saveProgress, saveValue } from '../../../lib/storage'
import { ChessBoard } from '../ChessBoard'
import { rebuild, takeBack, toPgn, viewOf, type Outcome, type SavedGame, type Side } from './gameState'
import styles from './Play.module.css'

/** 엔진 대국에 필요한 최소 기능 (테스트에서 가짜 엔진을 넣기 위함) */
export interface GameEngine {
  newGame(): Promise<void>
  bestMove(fen: string, level: (typeof ENGINE_LEVELS)[Difficulty]): Promise<{ from: string; to: string; promotion?: string } | undefined>
  stop(): void
  dispose(): void
}

/** 끝난 대국 기록 (Phase 4 대시보드용) */
export interface GameResult {
  difficulty: Difficulty
  color: Side
  result: 'win' | 'loss' | 'draw'
  moves: number
  finishedAt: number
}

const RESULTS_KEY = 'chess:game-results'

/** 결과 문구 */
function outcomeText(outcome: Outcome, color: Side): string {
  if (outcome.kind === 'draw') return `무승부 (${outcome.reason})`
  const win = outcome.winner === color
  const how = outcome.kind === 'checkmate' ? '체크메이트' : '기권'
  return `${win ? '승리' : '패배'} (${how})`
}

/**
 * 엔진 대국 화면
 * @param props.difficulty 난이도
 * @param props.createEngine 엔진 생성 함수 (기본: Stockfish Worker)
 */
export default function EngineGame({
  difficulty,
  createEngine = () => new StockfishEngine(),
}: {
  difficulty: Difficulty
  createEngine?: () => GameEngine
}) {
  const level = ENGINE_LEVELS[difficulty]
  const engineName = `Stockfish 19 (${level.label})`
  const [game, setGame] = useState<SavedGame | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState('')
  const [engineError, setEngineError] = useState(false)
  const engine = useRef<GameEngine | null>(null)
  // 되돌리기·새 대국 뒤 늦게 도착한 엔진 수를 버리기 위한 세대 번호
  const generation = useRef(0)
  const recorded = useRef(false)

  // 저장된 진행 대국 불러오기 (같은 난이도일 때만 이어 두기)
  useEffect(() => {
    loadProgress<SavedGame>('chess').then((saved) => {
      if (saved && saved.difficulty === difficulty) setGame(saved)
      setLoaded(true)
    })
  }, [difficulty])

  // 화면을 떠나면 엔진 종료
  useEffect(() => () => engine.current?.dispose(), [])

  const view = useMemo(() => (game ? viewOf(game) : undefined), [game])
  const myTurn = Boolean(game && view && !view.outcome && view.turn === game.color)
  // 엔진 차례면 생각 중 (엔진 오류 시에는 안내 문구로 대신)
  const thinking = Boolean(game && view && !view.outcome && view.turn !== game.color && !engineError)

  // 진행 자동 저장, 끝나면 결과 기록
  useEffect(() => {
    if (!game || !view) return
    void saveProgress('chess', game)
    if (view.outcome && !recorded.current) {
      recorded.current = true
      const result: GameResult = {
        difficulty,
        color: game.color,
        result: view.outcome.kind === 'draw' ? 'draw' : view.outcome.winner === game.color ? 'win' : 'loss',
        moves: game.moves.length,
        finishedAt: Date.now(),
      }
      void loadValue<GameResult[]>(RESULTS_KEY).then((list) => saveValue(RESULTS_KEY, [...(list ?? []), result]))
    }
  }, [game, view, difficulty])

  const getEngine = useCallback(() => {
    engine.current ??= createEngine()
    return engine.current
  }, [createEngine])

  // 엔진 차례면 엔진에게 수를 묻는다
  useEffect(() => {
    if (!game || !view || view.outcome || view.turn === game.color) return
    const gen = generation.current
    getEngine()
      .bestMove(view.fen, level)
      .then((move) => {
        if (gen !== generation.current || !move) return
        setGame((g) => {
          if (!g) return g
          const chess = rebuild(g.moves)
          const played = chess.move({ from: move.from, to: move.to, promotion: move.promotion })
          return { ...g, moves: [...g.moves, played.san] }
        })
      })
      .catch(() => {
        setEngineError(true)
        setNotice('엔진을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.')
      })
  }, [game, view, level, getEngine])

  /** 새 대국 시작 */
  function start(choice: Side | 'random') {
    generation.current += 1
    engine.current?.stop()
    recorded.current = false
    const color: Side = choice === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : choice
    void getEngine().newGame()
    setNotice('')
    setGame({ difficulty, color, moves: [], startedAt: Date.now() })
  }

  /** 사용자 수 (승급은 퀸으로) */
  function handleMove(from: Square, to: Square): boolean {
    if (!game || !myTurn) return false
    const chess = rebuild(game.moves)
    try {
      const played = chess.move({ from, to, promotion: 'q' })
      setGame({ ...game, moves: [...game.moves, played.san] })
      return true
    } catch {
      return false
    }
  }

  function undo() {
    if (!game) return
    generation.current += 1
    engine.current?.stop()
    recorded.current = false
    setGame({ ...game, moves: takeBack(game), resigned: undefined })
  }

  function resign() {
    if (game && view && !view.outcome) setGame({ ...game, resigned: game.color })
  }

  async function newGame() {
    generation.current += 1
    engine.current?.stop()
    await clearProgress('chess')
    setGame(null)
  }

  async function copyPgn() {
    if (!game) return
    await navigator.clipboard?.writeText(toPgn(game, engineName))
    setNotice('PGN 을 복사했습니다.')
  }

  function downloadPgn() {
    if (!game) return
    const blob = new Blob([toPgn(game, engineName)], { type: 'application/x-chess-pgn' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `puzzle-strategy-lab-${new Date(game.startedAt).toISOString().slice(0, 10)}.pgn`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const header = (
    <>
      <p className={styles.eyebrow}>체스 · PC 대전</p>
      <h1 className={styles.title}>{engineName}</h1>
      <nav className={styles.levels} aria-label="난이도">
        {DIFFICULTIES.map((d) => (
          <Link key={d} to={`/chess/play/${d}`} aria-current={d === difficulty ? 'page' : undefined}>
            {ENGINE_LEVELS[d].label}
          </Link>
        ))}
      </nav>
    </>
  )

  if (!loaded) return header

  // 색 고르기
  if (!game || !view) {
    return (
      <>
        {header}
        <section className={styles.setup}>
          <h2>색을 고르세요</h2>
          <div className={styles.colorButtons}>
            <button type="button" onClick={() => start('white')}>
              백 (먼저 둠)
            </button>
            <button type="button" onClick={() => start('black')}>
              흑
            </button>
            <button type="button" onClick={() => start('random')}>
              무작위
            </button>
          </div>
          <p className={styles.hint}>
            난이도: 입문(Skill 0, 0.1초) · 초급(5, 0.3초) · 중급(12, 0.7초) · 최강(20, 1.5초). 엔진 파일(약 1.9MB)은 대국을 시작할 때 한
            번 내려받습니다.
          </p>
        </section>
      </>
    )
  }

  const status = view.outcome
    ? outcomeText(view.outcome, game.color)
    : thinking
      ? '엔진이 생각하는 중…'
      : myTurn
        ? `내 차례${view.inCheck ? ' · 체크!' : ''}`
        : '엔진 차례'

  return (
    <>
      {header}
      <div className={styles.layout}>
        <div className={styles.boardCol}>
          <ChessBoard
            fen={view.fen}
            orientation={game.color}
            lastMove={view.lastMove}
            onMove={myTurn && !thinking ? handleMove : undefined}
            label={`대국 보드, 나는 ${game.color === 'white' ? '백' : '흑'}`}
          />
        </div>

        <aside className={styles.panel}>
          <p className={view.outcome ? styles.result : styles.status} role="status">
            {status}
          </p>
          {notice && <p className={styles.notice}>{notice}</p>}

          <ol className={styles.moves} aria-label="기보">
            {Array.from({ length: Math.ceil(game.moves.length / 2) }, (_, i) => (
              <li key={i}>
                <span>{i + 1}.</span>
                <span>{game.moves[i * 2]}</span>
                <span>{game.moves[i * 2 + 1] ?? ''}</span>
              </li>
            ))}
          </ol>

          <div className={styles.actions}>
            <button type="button" onClick={undo} disabled={game.moves.length === 0}>
              <Undo2 size={14} aria-hidden="true" /> 되돌리기
            </button>
            <button type="button" onClick={resign} disabled={Boolean(view.outcome)}>
              <Flag size={14} aria-hidden="true" /> 기권
            </button>
            <button type="button" onClick={copyPgn}>
              <Copy size={14} aria-hidden="true" /> PGN 복사
            </button>
            <button type="button" onClick={downloadPgn}>
              <Download size={14} aria-hidden="true" /> PGN 저장
            </button>
            <button type="button" onClick={newGame} className={styles.primary}>
              {view.outcome ? <Swords size={14} aria-hidden="true" /> : <RotateCcw size={14} aria-hidden="true" />} 새 대국
            </button>
          </div>
          <p className={styles.hint}>폰이 끝 칸에 닿으면 퀸으로 승급합니다. 진행 중인 대국은 자동으로 저장됩니다.</p>
        </aside>
      </div>
    </>
  )
}
