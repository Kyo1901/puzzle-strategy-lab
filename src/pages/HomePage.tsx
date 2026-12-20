import { gameColor } from '../core/gameColor'
import { Link } from 'react-router'
import { PaperSudoku } from '../components/PaperSudoku'
import { DIFFICULTY_NAME } from '../core/difficulty'
import { findGame } from '../core/games'
import { CHESS_DOCS } from '../features/chess/learn/docs'
import { KAKURO_DOCS } from '../features/kakuro/learn/docs'
import { SUDOKU_DOCS } from '../features/sudoku/learn/docs'
import { useResume, type ResumeInfo } from '../lib/resume'
import styles from './pages.module.css'

/** 진행 판이 없을 때 보여 줄 예시 판: 주어진 숫자 + 잉크로 쓴 몇 칸 */
const EXAMPLE_GIVENS = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
const EXAMPLE_VALUES = Array.from({ length: 81 }, (_, i) => ({ 2: 4, 3: 6, 10: 7, 11: 2, 18: 1 })[i] ?? 0)

/** 목차 한 줄: 게임과 바로가기 */
interface TocEntry {
  id: 'sudoku' | 'chess' | 'kakuro'
  detail: string
  links: { to: string; label: string }[]
}

const TOC: readonly TocEntry[] = [
  {
    id: 'sudoku',
    detail: `기법 문서 ${SUDOKU_DOCS.length}편, 난이도 4단계, 풀이 재생`,
    links: [
      { to: '/sudoku/learn', label: '배우기' },
      { to: '/sudoku', label: '풀기' },
    ],
  },
  {
    id: 'chess',
    detail: `학습 문서 ${CHESS_DOCS.length}편, 테마 퍼즐, PC 대전 4단계`,
    links: [
      { to: '/chess/learn', label: '배우기' },
      { to: '/chess/puzzles', label: '퍼즐' },
      { to: '/chess', label: 'PC 대전' },
    ],
  },
  {
    id: 'kakuro',
    detail: `기법 문서 ${KAKURO_DOCS.length}편, 조합 탐색기, 난이도 4단계`,
    links: [
      { to: '/kakuro/learn', label: '배우기' },
      { to: '/kakuro', label: '풀기' },
    ],
  },
]

/**
 * 경과 시간을 "12분 40초" 형태로
 * @param ms 경과 시간(ms)
 */
function formatElapsed(ms: number): string {
  const total = Math.floor(ms / 1000)
  const min = Math.floor(total / 60)
  const sec = total % 60
  return min > 0 ? `${min}분 ${sec}초` : `${sec}초`
}

/**
 * 히어로의 주 버튼과 안내 한 줄.
 * @param resume 진행 판 (읽는 중이면 undefined)
 */
function HeroAction({ resume }: { resume: ResumeInfo | null | undefined }) {
  if (resume === undefined) return <div className={styles.heroActionPlaceholder} />
  if (resume === null) {
    return (
      <div className={styles.heroAction}>
        <div className={styles.heroButtons}>
          <Link to="/sudoku/play/easy" className={styles.primaryButton}>
            스도쿠 입문 풀기
          </Link>
          <Link to="/sudoku/learn">기법부터 읽기</Link>
        </div>
      </div>
    )
  }
  const name = findGame(resume.game)?.name ?? resume.game
  return (
    <div className={styles.heroAction}>
      <div className={styles.heroButtons}>
        <Link to={resume.href} className={styles.primaryButton}>
          이어서 풀기
        </Link>
        <Link to={`/${resume.game}/learn`}>기법 목록 보기</Link>
      </div>
      <p className={styles.note}>
        풀던 판: {name} {DIFFICULTY_NAME[resume.difficulty]}
        {resume.practice && ' 연습'}, {formatElapsed(resume.elapsedMs)}째
      </p>
    </div>
  )
}

/** 홈: 이어서 풀기 + 목차 (plan.md 15.4) */
export function HomePage() {
  const resume = useResume()
  const board = resume?.givens
    ? { givens: resume.givens, values: resume.values, label: '풀던 스도쿠 판' }
    : { givens: EXAMPLE_GIVENS, values: EXAMPLE_VALUES, label: '예시 스도쿠 판' }

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <h1 className={styles.heroTitle}>
            판을 읽는
            <br />
            연습장
          </h1>
          <p className={styles.lead}>
            기법 문서로 원리를 익히고, 그 기법이 실제로 나오는 문제에서 바로 확인합니다. 막히면 힌트가 여백에 단계별로
            적힙니다.
          </p>
          <HeroAction resume={resume} />
        </div>
        <PaperSudoku {...board} />
      </section>

      <section aria-labelledby="toc-title">
        <h2 id="toc-title" className={styles.sectionTitle}>
          목차
        </h2>
        <ul className={styles.toc}>
          {TOC.map((entry) => {
            const game = findGame(entry.id)
            if (!game) return null
            return (
              <li key={entry.id} className={styles.tocRow} style={gameColor(entry.id)}>
                <h3 className={styles.tocName}>
                  <Link to={`/${entry.id}`}>{game.name}</Link>
                </h3>
                <div className={styles.tocText}>
                  <p>{game.summary}</p>
                  <p className={styles.note}>{entry.detail}</p>
                </div>
                <nav className={styles.tocLinks} aria-label={`${game.name} 바로가기`}>
                  {entry.links.map((l) => (
                    <Link key={l.to + l.label} to={l.to}>
                      {l.label}
                    </Link>
                  ))}
                </nav>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
