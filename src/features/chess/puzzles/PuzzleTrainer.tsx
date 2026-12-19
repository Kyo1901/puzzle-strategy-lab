/**
 * 체스 테마 퍼즐 트레이너 (plan.md 11.5): /chess/puzzles?theme=fork&difficulty=medium
 * 테마·난이도(레이팅 구간)를 고르면 Lichess 퍼즐을 하나씩 낸다.
 * 상대 첫 수는 자동으로 두어진 상태에서 시작하고, 기록은 테마별로 IndexedDB 에 쌓는다.
 */
import { ArrowRight, BookOpen, ExternalLink } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PUZZLE_THEMES, THEME_IDS, type PuzzleRow, type PuzzleTheme } from '../../../core/chess/puzzleData'
import { DIFFICULTIES, type Difficulty } from '../../../core/types'
import { ChessPuzzle, type PuzzleOutcome } from '../learn/ChessPuzzle'
import { loadPuzzles, toTrainerPuzzle } from './puzzleSource'
import { loadPuzzleStats, recordOutcome, type PuzzleStats } from './puzzleStats'
import styles from './Puzzles.module.css'

/** 난이도 표시 이름 (레이팅 구간) */
const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'easy · ~1200',
  medium: 'medium · 1200~1600',
  hard: 'hard · 1600~2000',
  expert: 'expert · 2000~',
}

const isTheme = (v: string | null): v is PuzzleTheme => v !== null && Object.hasOwn(PUZZLE_THEMES, v)
const isDifficulty = (v: string | null): v is Difficulty => DIFFICULTIES.includes(v as Difficulty)

/**
 * 퍼즐 트레이너 화면
 */
export default function PuzzleTrainer() {
  const [search, setSearch] = useSearchParams()
  const themeParam = search.get('theme')
  const difficultyParam = search.get('difficulty')
  const theme: PuzzleTheme = isTheme(themeParam) ? themeParam : 'fork'
  const difficulty: Difficulty = isDifficulty(difficultyParam) ? difficultyParam : 'easy'

  const [stats, setStats] = useState<PuzzleStats>({})

  useEffect(() => {
    loadPuzzleStats().then(setStats)
  }, [])

  const info = PUZZLE_THEMES[theme]
  const themeStats = stats[theme]

  /** 쿼리 하나를 바꾼다 */
  function select(key: 'theme' | 'difficulty', value: string) {
    const next = new URLSearchParams(search)
    next.set(key, value)
    setSearch(next, { replace: true })
  }

  return (
    <>
      <p className={styles.eyebrow}>체스 퍼즐</p>
      <h1 className={styles.title}>테마 퍼즐</h1>

      <div className={styles.controls}>
        <label className={styles.field}>
          <span>테마</span>
          <select value={theme} onChange={(e) => select('theme', e.target.value)}>
            {THEME_IDS.map((id) => (
              <option key={id} value={id}>
                {PUZZLE_THEMES[id].name}
              </option>
            ))}
          </select>
        </label>
        <div className={styles.segment} role="group" aria-label="난이도">
          {DIFFICULTIES.map((d) => (
            <button key={d} type="button" aria-pressed={d === difficulty} onClick={() => select('difficulty', d)}>
              {DIFFICULTY_LABEL[d]}
            </button>
          ))}
        </div>
      </div>

      <p className={styles.stats} aria-live="polite">
        {themeStats
          ? `${info.name}: 정답 ${themeStats.solved}/${themeStats.attempts} · 연속 ${themeStats.streak} (최고 ${themeStats.bestStreak})`
          : `${info.name}: 아직 기록이 없습니다`}
      </p>

      {/* 테마·난이도가 바뀌면 key 로 새로 마운트해 목록·진행 상태를 초기화 */}
      <PuzzleRun key={`${theme}/${difficulty}`} theme={theme} difficulty={difficulty} onStats={setStats} />

      <p className={styles.credit}>
        문제 출처: <a href="https://database.lichess.org/#puzzles">Lichess 퍼즐 데이터베이스</a> (CC0). 상대의 첫 수가 두어진 뒤 내 차례로 시작합니다.
      </p>
    </>
  )
}

/**
 * 한 테마·난이도의 문제를 차례로 내는 부분
 * @param props.onStats 기록이 바뀌면 호출
 */
function PuzzleRun({ theme, difficulty, onStats }: { theme: PuzzleTheme; difficulty: Difficulty; onStats: (s: PuzzleStats) => void }) {
  const [rows, setRows] = useState<PuzzleRow[] | null>(null)
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    let alive = true
    loadPuzzles(theme, difficulty).then((list) => alive && setRows(list))
    return () => {
      alive = false
    }
  }, [theme, difficulty])

  const puzzle = useMemo(() => (rows && rows.length > 0 ? toTrainerPuzzle(rows[index % rows.length]) : undefined), [rows, index])
  const info = PUZZLE_THEMES[theme]
  const isMate = theme.toLowerCase().includes('mate')

  /** 문제를 끝냈을 때 기록 (같은 문제에서 한 번만) */
  function handleFinish(outcome: PuzzleOutcome) {
    if (finished) return
    setFinished(true)
    recordOutcome(theme, outcome, { id: puzzle?.id ?? '', difficulty }).then(onStats)
  }

  function next() {
    setFinished(false)
    setIndex((i) => i + 1)
  }

  return (
    <>
      {rows === null && <p role="status">문제를 불러오는 중…</p>}
      {rows?.length === 0 && <p className={styles.empty}>이 테마·난이도에는 문제가 아직 없습니다. 다른 난이도를 골라 보세요.</p>}

      {puzzle && (
        <div className={styles.trainer}>
          <ChessPuzzle
            key={puzzle.id}
            label={`${(index % rows!.length) + 1}/${rows!.length} · 레이팅 ${puzzle.rating}`}
            fen={puzzle.fen}
            setup={puzzle.setup}
            solution={puzzle.solution}
            goal={isMate ? '체크메이트를 찾으세요' : '가장 좋은 수를 찾으세요'}
            hint={info.name}
            onFinish={handleFinish}
          >
            <p className={styles.links}>
              <a href={`https://lichess.org/training/${puzzle.id}`} target="_blank" rel="noreferrer">
                <ExternalLink size={13} aria-hidden="true" /> Lichess 에서 보기
              </a>
              <Link to={`/chess/learn/${info.doc}`}>
                <BookOpen size={13} aria-hidden="true" /> {info.name} 공부하기
              </Link>
            </p>
          </ChessPuzzle>
          <button type="button" className={finished ? styles.nextPrimary : styles.next} onClick={next}>
            {finished ? '다음 문제' : '건너뛰기'} <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      )}

    </>
  )
}
