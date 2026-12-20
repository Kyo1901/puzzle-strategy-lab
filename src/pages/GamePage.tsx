import { gameColor } from '../core/gameColor'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { MiniPreview } from '../components/MiniPreview'
import { DIFFICULTY_NAME } from '../core/difficulty'
import { findGame } from '../core/games'
import { DIFFICULTIES, type Difficulty, type GameId } from '../core/types'
import { CHESS_DOCS } from '../features/chess/learn/docs'
import { KAKURO_DOCS } from '../features/kakuro/learn/docs'
import { SUDOKU_DOCS } from '../features/sudoku/learn/docs'
import { loadProgressByDifficulty } from '../lib/resume'
import { listRecords } from '../lib/storage'
import { NotFoundPage } from './NotFoundPage'
import styles from './pages.module.css'

/** 허브 왼쪽 "배우기"에 먼저 보여 줄 문서 수 */
const DOC_PREVIEW_COUNT = 5

/** 게임별 문서 목록 (번호·제목·슬러그만 사용) */
const DOCS: Record<GameId, readonly { slug: string; no: number; title: string }[]> = {
  sudoku: SUDOKU_DOCS,
  chess: CHESS_DOCS,
  kakuro: KAKURO_DOCS,
}

/** 난이도별 완료 기록 요약 */
interface DifficultySummary {
  count: number
  bestMs: number
}

/**
 * 경과 시간을 m:ss 로
 * @param ms 시간(ms)
 */
function formatTime(ms: number): string {
  const total = Math.round(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/**
 * 게임의 난이도별 완료 횟수·최고 기록을 읽는다 (체스는 퍼즐·대전 기록이 따로 있어 쓰지 않는다).
 * @param game 게임 id
 * @returns 읽는 중이면 undefined
 */
function useDifficultySummary(game: GameId | undefined) {
  const [summary, setSummary] = useState<Partial<Record<Difficulty, DifficultySummary>>>()
  useEffect(() => {
    if (!game || game === 'chess') return
    let alive = true
    listRecords(game)
      .catch(() => [])
      .then((records) => {
        const next: Partial<Record<Difficulty, DifficultySummary>> = {}
        for (const r of records) {
          const s = (next[r.difficulty] ??= { count: 0, bestMs: Infinity })
          s.count++
          s.bestMs = Math.min(s.bestMs, r.durationMs)
        }
        if (alive) setSummary(next)
      })
    return () => {
      alive = false
    }
  }, [game])
  return summary
}

/**
 * 난이도별 진행 판(풀던 판)의 경과 시간을 읽는다 (plan.md 18.5, 체스 제외).
 * @param game 게임 id
 * @returns 난이도 → 경과 시간(ms), 읽는 중이면 undefined
 */
function useInProgress(game: GameId | undefined) {
  const [progress, setProgress] = useState<Partial<Record<Difficulty, number>>>()
  useEffect(() => {
    if (game !== 'sudoku' && game !== 'kakuro') return
    let alive = true
    // IndexedDB 를 쓸 수 없는 환경에서는 "진행 판 없음"으로 본다
    loadProgressByDifficulty(game)
      .catch(() => ({}))
      .then((p) => {
        if (alive) setProgress(p)
      })
    return () => {
      alive = false
    }
  }, [game])
  return progress
}

/** 게임 허브: 배우기(문서 목차) | 풀기(난이도 줄) 두 단 (plan.md 15.4) */
export function GamePage() {
  const game = findGame(useParams().gameId)
  const summary = useDifficultySummary(game?.id)
  const inProgress = useInProgress(game?.id)
  if (!game) return <NotFoundPage />

  const docs = DOCS[game.id]
  const isChess = game.id === 'chess'

  return (
    <>
      <header className={styles.hubHead} style={gameColor(game.id)}>
        <div>
          <h1 className={styles.title}>{game.name}</h1>
          <p className={styles.lead}>{game.summary}</p>
        </div>
        <div className={styles.hubPreview}>
          <MiniPreview game={game.id} />
        </div>
      </header>

      <div className={styles.hubColumns}>
        <section aria-labelledby="learn-title">
          <h2 id="learn-title" className={styles.sectionTitle}>
            배우기
          </h2>
          <ol className={styles.ruledList}>
            {docs.slice(0, DOC_PREVIEW_COUNT).map((d) => (
              <li key={d.slug}>
                <Link to={`/${game.id}/learn/${d.slug}`} className={styles.ruledRow}>
                  <span className={styles.rowNo}>{d.no}</span>
                  <span className={styles.rowMain}>{d.title}</span>
                </Link>
              </li>
            ))}
          </ol>
          <p className={styles.more}>
            <Link to={`/${game.id}/learn`}>문서 {docs.length}편 전체 보기</Link>
          </p>
        </section>

        <section aria-labelledby="play-title">
          <h2 id="play-title" className={styles.sectionTitle}>
            {isChess ? '풀기와 대국' : '풀기'}
          </h2>
          {isChess && (
            <ul className={styles.ruledList}>
              <li>
                <Link to="/chess/puzzles" className={styles.ruledRow}>
                  <span className={styles.rowMain}>테마 퍼즐</span>
                  <span className={styles.rowMeta}>테마·난이도 골라 풀기</span>
                </Link>
              </li>
            </ul>
          )}
          {isChess && <h3 className={styles.subTitle}>PC와 대전</h3>}
          <ul className={styles.ruledList}>
            {DIFFICULTIES.map((d) => {
              const s = summary?.[d]
              const playing = inProgress?.[d]
              const record = s ? `${s.count}회 완료, 최고 ${formatTime(s.bestMs)}` : '아직 기록 없음'
              return (
                <li key={d}>
                  <Link to={`/${game.id}/play/${d}`} className={styles.ruledRow}>
                    <span className={styles.rowMain}>
                      {DIFFICULTY_NAME[d]} <span className={styles.rowEn}>{d}</span>
                    </span>
                    {!isChess && (
                      <span className={styles.rowMeta}>
                        {/* 풀던 판이 있으면 앞에 표시: "풀던 판 12:34 · 3회 완료, 최고 4:10" */}
                        {playing !== undefined ? `풀던 판 ${formatTime(playing)} · ${s ? record : '기록 없음'}` : record}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </>
  )
}
