/**
 * 기록 대시보드 (plan.md 12.4): /stats
 * 요약 타일 → 활동 칸 그림 → 스도쿠 → 체스 퍼즐 → PC 대전 → 기록 관리 순으로 한 페이지에 배치한다.
 * 모든 기록은 이 브라우저의 IndexedDB 에만 있으므로, 백업(내보내기·가져오기)을 함께 제공한다.
 */
import { Download, RotateCcw, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router'
import { ENGINE_LEVELS } from '../../core/chess/levels'
import { TECHNIQUE_BY_ID } from '../../core/sudoku/techniques'
import { DIFFICULTIES } from '../../core/types'
import { clearAll, importAll } from '../../lib/storage'
import { docForTechnique } from '../sudoku/learn/docs'
import {
  activityStreak,
  dailyActivity,
  engineRecord,
  puzzleByDifficulty,
  sudokuByDifficulty,
  techniqueMastery,
  themeAccuracy,
  untaggedCount,
  type ThemeRow,
} from './aggregate'
import { formatDecimal, formatDuration, formatPercent } from './format'
import { downloadBackup, hasAnyData, loadDashboardData, parseBackup, type DashboardData } from './loadAll'
import { ActivityGrid } from './parts/ActivityGrid'
import { BarList } from './parts/BarList'
import { SummaryTiles } from './parts/SummaryTiles'
import { WdlBar, WdlLegend } from './parts/WdlBar'
import styles from './Stats.module.css'

/** 활동 그림 주 수 */
const WEEKS = 12
/** "다시 연습" 추천에 필요한 최소 시도 수 (너무 적으면 정답률이 의미 없음) */
const WEAK_MIN_ATTEMPTS = 3
/** 최근 대국 표시 수 */
const RECENT_GAMES = 10

/**
 * 정답률이 낮은 테마 (최대 3개). 최근 정답률이 있으면 그것을, 없으면 누계를 기준으로 한다.
 * @param rows 테마별 정답률
 */
function weakThemes(rows: ThemeRow[]): Set<string> {
  const rate = (r: ThemeRow) => r.recentAccuracy ?? r.accuracy ?? 1
  return new Set(
    rows
      .filter((r) => r.attempts >= WEAK_MIN_ATTEMPTS && rate(r) < 1)
      .sort((a, b) => rate(a) - rate(b))
      .slice(0, 3)
      .map((r) => r.theme),
  )
}

/** 날짜 표시 (M/D) */
const shortDate = (ms: number) => {
  const d = new Date(ms)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

/**
 * 기록 대시보드
 * @param props.now 기준 시각 (테스트 고정용, 기본 현재)
 */
export default function StatsDashboard({ now }: { now?: number }) {
  // 기준 시각은 화면을 연 순간으로 고정한다 (렌더마다 바뀌지 않도록)
  const [today] = useState(() => now ?? Date.now())
  const [data, setData] = useState<DashboardData | null>(null)
  // 가져오기·초기화 뒤 다시 읽기 위한 버전
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let alive = true
    loadDashboardData().then((d) => alive && setData(d))
    return () => {
      alive = false
    }
  }, [version])

  /** 백업 파일 선택 → 검증 → 확인 후 교체 */
  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // 같은 파일을 다시 골라도 change 가 일어나게
    if (!file) return
    const backup = parseBackup(await file.text())
    if (typeof backup === 'string') {
      setMessage(`가져오지 못했습니다: ${backup}`)
      return
    }
    if (!window.confirm('지금 기록을 모두 지우고 파일의 기록으로 바꿉니다. 계속할까요?')) return
    await importAll(backup)
    setMessage(`기록 ${backup.entries.length}건을 가져왔습니다.`)
    setVersion((v) => v + 1)
  }

  async function handleReset() {
    if (!window.confirm('모든 기록과 진행 중인 판을 지웁니다. 되돌릴 수 없습니다. 계속할까요?')) return
    await clearAll()
    setMessage('기록을 모두 지웠습니다.')
    setVersion((v) => v + 1)
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Stats</p>
        <h1>풀이 기록</h1>
        <p className={styles.lead}>이 브라우저에 저장된 스도쿠·체스 기록입니다. 다른 기기로 옮기려면 아래에서 내보내기를 쓰세요.</p>
      </header>

      {data === null ? <p role="status">기록을 불러오는 중…</p> : <Dashboard data={data} now={today} />}

      <section className={styles.section} aria-labelledby="stats-manage">
        <h2 id="stats-manage">기록 관리</h2>
        <div className={styles.actions}>
          <button type="button" onClick={() => void downloadBackup()}>
            <Download size={16} aria-hidden="true" /> 내보내기 (JSON)
          </button>
          <button type="button" onClick={() => fileInput.current?.click()}>
            <Upload size={16} aria-hidden="true" /> 가져오기
          </button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden aria-label="기록 파일 선택" onChange={(e) => void handleImport(e)} />
          <button type="button" className={styles.danger} onClick={() => void handleReset()}>
            <RotateCcw size={16} aria-hidden="true" /> 전체 초기화
          </button>
        </div>
        <p className={styles.note}>가져오기는 지금 기록을 파일 내용으로 바꿉니다 (합치지 않음).</p>
        {message && (
          <p role="status" className={styles.message}>
            {message}
          </p>
        )}
      </section>
    </div>
  )
}

/** 기록이 있을 때의 본문 */
function Dashboard({ data, now }: { data: DashboardData; now: number }) {
  // 마지막 열이 이번 주가 되도록, 첫 날을 (WEEKS-1)주 전 일요일로 맞춘다
  const dayCount = 7 * (WEEKS - 1) + new Date(now).getDay() + 1
  const view = useMemo(
    () => ({
      days: dailyActivity({ sudoku: data.sudoku, puzzles: data.puzzleLog, games: data.games }, dayCount, now),
      byDifficulty: sudokuByDifficulty(data.sudoku),
      mastery: techniqueMastery(data.sudoku).filter((t) => t.solved > 0),
      untagged: untaggedCount(data.sudoku),
      themes: themeAccuracy(data.puzzleStats, data.puzzleLog).filter((t) => t.attempts > 0),
      puzzleDiff: puzzleByDifficulty(data.puzzleLog),
      engine: engineRecord(data.games),
    }),
    [data, now, dayCount],
  )

  if (!hasAnyData(data)) {
    return (
      <div className={styles.empty}>
        <p>아직 기록이 없습니다. 문제를 풀거나 대국을 마치면 여기에 쌓입니다.</p>
        <p className={styles.links}>
          <Link to="/sudoku/play/easy">스도쿠 풀기</Link>
          <Link to="/chess/puzzles">체스 퍼즐</Link>
          <Link to="/chess/play/easy">PC와 대전</Link>
        </p>
      </div>
    )
  }

  const puzzleTotals = view.themes.reduce((a, t) => ({ attempts: a.attempts + t.attempts, solved: a.solved + t.solved }), { attempts: 0, solved: 0 })
  const games = data.games.length
  const wdlTotal = DIFFICULTIES.reduce(
    (a, d) => ({ win: a.win + view.engine[d].win, draw: a.draw + view.engine[d].draw, loss: a.loss + view.engine[d].loss }),
    { win: 0, draw: 0, loss: 0 },
  )
  const weekSolved = data.sudoku.filter((r) => r.finishedAt > now - 7 * 24 * 3600 * 1000).length
  const weak = weakThemes(view.themes)

  return (
    <>
      <SummaryTiles
        tiles={[
          { label: '스도쿠 완료', value: String(data.sudoku.length), sub: `최근 7일 ${weekSolved}` },
          {
            label: '퍼즐 정답률',
            value: formatPercent(puzzleTotals.attempts ? puzzleTotals.solved / puzzleTotals.attempts : undefined),
            sub: `${puzzleTotals.attempts}문제 시도`,
          },
          { label: 'PC 대전', value: `${wdlTotal.win}-${wdlTotal.draw}-${wdlTotal.loss}`, sub: `${games}판 · 승-무-패` },
          { label: '연속 활동', value: `${activityStreak(view.days)}일`, sub: '오늘 또는 어제까지' },
        ]}
      />

      <section className={styles.section} aria-labelledby="stats-activity">
        <h2 id="stats-activity">활동</h2>
        <ActivityGrid days={view.days} />
      </section>

      <section className={styles.section} aria-labelledby="stats-sudoku">
        <h2 id="stats-sudoku">스도쿠</h2>
        {data.sudoku.length === 0 ? (
          <p className={styles.emptyInline}>
            완료한 문제가 없습니다. <Link to="/sudoku/play/easy">easy 문제 풀기</Link>
          </p>
        ) : (
          <>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <caption>난이도별 기록</caption>
                <thead>
                  <tr>
                    <th scope="col">난이도</th>
                    <th scope="col">완료</th>
                    <th scope="col">최고 기록</th>
                    <th scope="col">중앙값</th>
                    <th scope="col">평균 힌트</th>
                  </tr>
                </thead>
                <tbody>
                  {DIFFICULTIES.map((d) => {
                    const s = view.byDifficulty[d]
                    return (
                      <tr key={d}>
                        <th scope="row">{d}</th>
                        <td>{s.count}</td>
                        <td>{formatDuration(s.bestMs)}</td>
                        <td>{formatDuration(s.medianMs)}</td>
                        <td>{formatDecimal(s.avgHints)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <h3>기법별 숙련도 · 힌트 없이 푼 비율</h3>
            {view.mastery.length > 0 ? (
              <BarList
                label="기법별 힌트 없이 푼 비율"
                rows={view.mastery.map((t) => {
                  const doc = docForTechnique(t.id)
                  return {
                    key: t.id,
                    label: t.name,
                    rate: t.noHintRate,
                    valueText: formatPercent(t.noHintRate),
                    meta: `${t.solved}문제 · 평균 ${formatDuration(t.avgMs)}`,
                    action: (
                      <>
                        {doc && <Link to={`/sudoku/learn/${doc.slug}`}>문서</Link>}
                        <Link to={`/sudoku/play/${TECHNIQUE_BY_ID[t.id].difficulty}?technique=${t.id}`}>연습</Link>
                      </>
                    ),
                  }
                })}
              />
            ) : (
              <p className={styles.emptyInline}>기법 정보가 있는 기록이 아직 없습니다.</p>
            )}
            {view.untagged > 0 && <p className={styles.note}>기법 정보가 없는 예전 기록 {view.untagged}건은 숙련도에서 빠집니다.</p>}
            <p className={styles.note}>
              <Link to="/sudoku/learn">기법 사다리 지도에서 보기 →</Link>
            </p>
          </>
        )}
      </section>

      <section className={styles.section} aria-labelledby="stats-puzzles">
        <h2 id="stats-puzzles">체스 퍼즐</h2>
        {view.themes.length === 0 ? (
          <p className={styles.emptyInline}>
            푼 퍼즐이 없습니다. <Link to="/chess/puzzles">퍼즐 트레이너로</Link>
          </p>
        ) : (
          <>
            <h3>난이도별 정답률</h3>
            <dl className={styles.miniTiles}>
              {DIFFICULTIES.map((d) => (
                <div key={d}>
                  <dt>{d}</dt>
                  <dd>{formatPercent(view.puzzleDiff[d].rate)}</dd>
                  <dd className={styles.tileSub}>{view.puzzleDiff[d].attempts}문제</dd>
                </div>
              ))}
            </dl>
            <h3>테마별 정답률</h3>
            <BarList
              label="테마별 정답률"
              rows={view.themes.map((t) => ({
                key: t.theme,
                label: t.name,
                rate: t.accuracy,
                valueText: formatPercent(t.accuracy),
                meta: `${t.solved}/${t.attempts} · 최고 연속 ${t.bestStreak}${t.recentCount ? ` · 최근 ${formatPercent(t.recentAccuracy)}` : ''}`,
                highlight: weak.has(t.theme),
                action: <Link to={`/chess/puzzles?theme=${t.theme}`}>{weak.has(t.theme) ? '다시 연습' : '연습'}</Link>,
              }))}
            />
            <p className={styles.note}>
              <Link to="/chess/learn">체스 학습 지도에서 보기 →</Link>
            </p>
            {weak.size > 0 && <p className={styles.note}>강조된 테마는 정답률이 낮은 순서로 고른 복습 추천입니다 ({WEAK_MIN_ATTEMPTS}문제 이상 시도한 테마).</p>}
          </>
        )}
      </section>

      <section className={styles.section} aria-labelledby="stats-engine">
        <h2 id="stats-engine">PC 대전</h2>
        {games === 0 ? (
          <p className={styles.emptyInline}>
            끝낸 대국이 없습니다. <Link to="/chess/play/easy">입문 엔진과 두기</Link>
          </p>
        ) : (
          <>
            <WdlLegend />
            <ul className={styles.bars} aria-label="난이도별 승무패">
              {DIFFICULTIES.map((d) => (
                <WdlBar key={d} label={`${ENGINE_LEVELS[d].label} (${d})`} wdl={view.engine[d]} />
              ))}
            </ul>
            <h3>최근 대국</h3>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">날짜</th>
                    <th scope="col">상대</th>
                    <th scope="col">내 색</th>
                    <th scope="col">결과</th>
                    <th scope="col">수</th>
                  </tr>
                </thead>
                <tbody>
                  {data.games
                    .slice(-RECENT_GAMES)
                    .reverse()
                    .map((g, i) => (
                      <tr key={`${g.finishedAt}-${i}`}>
                        <td>{shortDate(g.finishedAt)}</td>
                        <td>{ENGINE_LEVELS[g.difficulty].label}</td>
                        <td>{g.color === 'white' ? '백' : '흑'}</td>
                        <td>{g.result === 'win' ? '승' : g.result === 'draw' ? '무' : '패'}</td>
                        <td>{Math.ceil(g.moves / 2)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </>
  )
}
