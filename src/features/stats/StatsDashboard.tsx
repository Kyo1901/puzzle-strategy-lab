/**
 * 기록 대시보드 (plan.md 12.4): /stats
 * 요약 타일 → 활동 칸 그림 → 스도쿠 → 체스 퍼즐 → PC 대전 → 기록 관리 순으로 한 페이지에 배치한다.
 * 모든 기록은 이 브라우저의 IndexedDB 에만 있으므로, 백업(내보내기·가져오기)을 함께 제공한다.
 */
import { Download, RotateCcw, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router'
import { ENGINE_LEVELS } from '../../core/chess/levels'
import { DIFFICULTY_NAME, difficultyLabel } from '../../core/difficulty'
import { K_TECHNIQUE_BY_ID } from '../../core/kakuro/techniques'
import { TECHNIQUE_BY_ID } from '../../core/sudoku/techniques'
import { DIFFICULTIES, type Difficulty } from '../../core/types'
import { clearAll, importAll } from '../../lib/storage'
import { docForTechnique } from '../sudoku/learn/docs'
import { DifficultyTable } from './parts/DifficultyTable'
import {
  activityStreak,
  dailyActivity,
  engineRecord,
  MIN_WEEKLY_ATTEMPTS,
  periodRange,
  statsFromLog,
  weeklyPuzzleAccuracy,
  weeklySudokuMedian,
  withinPeriod,
  type Period,
  puzzleByDifficulty,
  solveByDifficulty,
  kakuroMastery,
  techniqueMastery,
  themeAccuracy,
  untaggedCount,
  type ThemeRow,
} from './aggregate'
import { formatDuration, formatPercent } from './format'
import { downloadBackup, hasAnyData, loadDashboardData, parseBackup, type DashboardData } from './loadAll'
import { ActivityGrid } from './parts/ActivityGrid'
import { BarList } from './parts/BarList'
import { SummaryTiles } from './parts/SummaryTiles'
import { WdlLegend, WdlList } from './parts/WdlBar'
import { ChartCard } from './parts/ChartCard'
import { LineChart, type LineSeries } from './parts/LineChart'
import { PeriodFilter } from './parts/PeriodFilter'
import styles from './Stats.module.css'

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
        <h1>풀이 기록</h1>
        <p className={styles.lead}>이 브라우저에 저장된 스도쿠·가쿠로·체스 기록입니다. 다른 기기로 옮기려면 아래에서 내보내기를 쓰세요.</p>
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

/** 난이도별 추이 선 색·점 모양 (dataviz 검증: 라이트·다크 인접 쌍 통과, 색 외에 점 모양으로도 구분) */
const DIFFICULTY_LINE: Record<Difficulty, { color: string; marker: LineSeries['marker'] }> = {
  easy: { color: 'var(--chart-easy)', marker: 'circle' },
  medium: { color: 'var(--chart-medium)', marker: 'square' },
  hard: { color: 'var(--chart-hard)', marker: 'triangle' },
  expert: { color: 'var(--chart-expert)', marker: 'diamond' },
}

/** 기간 이름 */
const PERIOD_TEXT: Record<Period, string> = { w4: '최근 4주', w12: '최근 12주', all: '전체' }

/**
 * 스도쿠 시간 축: 5분(1시간 넘으면 15분) 단위로 올림, 눈금은 6개 이하.
 * @param maxMs 가장 큰 값
 */
function minutesAxis(maxMs: number): { yMax: number; ticks: number[] } {
  const unit = maxMs > 60 * 60_000 ? 15 : 5
  let top = Math.max(10, Math.ceil(maxMs / 60_000 / unit) * unit)
  let tick = unit
  // 눈금이 너무 많으면 4칸으로 나누되, 눈금이 단위의 배수가 되도록 위를 맞춘다
  if (top / unit > 6) {
    top = Math.ceil(top / (4 * unit)) * 4 * unit
    tick = top / 4
  }
  const ticks: number[] = []
  for (let m = 0; m <= top; m += tick) ticks.push(m * 60_000)
  return { yMax: top * 60_000, ticks }
}

/** 기록이 있을 때의 본문 */
function Dashboard({ data: all, now }: { data: DashboardData; now: number }) {
  const [period, setPeriod] = useState<Period>('w12')

  // 가장 오래된 기록 시각 ('전체' 기간의 주 수 계산용)
  const oldest = useMemo(() => {
    const times = [...all.sudoku.map((r) => r.finishedAt), ...all.kakuro.map((r) => r.finishedAt), ...all.puzzleLog.map((a) => a.at), ...all.games.map((g) => g.finishedAt)]
    return times.length ? Math.min(...times) : undefined
  }, [all])
  const { since, weeks } = periodRange(period, now, oldest)

  // 기간 안의 기록 (아래 모든 영역이 같은 조각을 쓴다)
  const data = useMemo<DashboardData>(() => {
    const puzzleLog = withinPeriod(all.puzzleLog, (a) => a.at, since)
    return {
      sudoku: withinPeriod(all.sudoku, (r) => r.finishedAt, since),
      kakuro: withinPeriod(all.kakuro, (r) => r.finishedAt, since),
      // 누계에는 시각이 없으므로, 기간을 좁히면 로그로 다시 만든다
      puzzleStats: since === undefined ? all.puzzleStats : statsFromLog(puzzleLog),
      puzzleLog,
      games: withinPeriod(all.games, (g) => g.finishedAt, since),
    }
  }, [all, since])

  // 마지막 열이 이번 주가 되도록, 첫 날을 (weeks-1)주 전 월요일로 맞춘다
  const dayCount = 7 * (weeks - 1) + ((new Date(now).getDay() + 6) % 7) + 1
  const view = useMemo(
    () => ({
      days: dailyActivity({ sudoku: data.sudoku, kakuro: data.kakuro, puzzles: data.puzzleLog, games: data.games }, dayCount, now),
      // 연속 활동은 기간과 무관하게 최근 1년으로 센다
      streak: activityStreak(dailyActivity({ sudoku: all.sudoku, kakuro: all.kakuro, puzzles: all.puzzleLog, games: all.games }, 366, now)),
      byDifficulty: solveByDifficulty(data.sudoku),
      kakuroByDifficulty: solveByDifficulty(data.kakuro),
      kakuroMastery: kakuroMastery(data.kakuro).filter((t) => t.solved > 0),
      mastery: techniqueMastery(data.sudoku).filter((t) => t.solved > 0),
      untagged: untaggedCount(data.sudoku),
      themes: themeAccuracy(data.puzzleStats, data.puzzleLog).filter((t) => t.attempts > 0),
      puzzleDiff: puzzleByDifficulty(data.puzzleLog),
      engine: engineRecord(data.games),
      puzzleTrend: weeklyPuzzleAccuracy(data.puzzleLog, weeks, now),
      sudokuTrend: weeklySudokuMedian(data.sudoku, weeks, now),
    }),
    [data, all, now, dayCount, weeks],
  )

  if (!hasAnyData(all)) {
    return (
      <div className={styles.empty}>
        <p>아직 기록이 없습니다. 문제를 풀거나 대국을 마치면 여기에 쌓입니다.</p>
        <p className={styles.links}>
          <Link to="/sudoku/play/easy">스도쿠 풀기</Link>
          <Link to="/kakuro/play/easy">가쿠로 풀기</Link>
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
  const weak = weakThemes(view.themes)
  const sudokuAxis = minutesAxis(
    Math.max(0, ...DIFFICULTIES.flatMap((d) => view.sudokuTrend[d].map((p) => p.value ?? 0))),
  )
  const hasSudokuTrend = DIFFICULTIES.some((d) => view.sudokuTrend[d].some((p) => p.value !== undefined))
  const hasPuzzleTrend = view.puzzleTrend.some((p) => p.value !== undefined)

  return (
    <>
      <PeriodFilter value={period} onChange={setPeriod} />
      <SummaryTiles
        tiles={[
          { label: '스도쿠 완료', value: String(data.sudoku.length), sub: PERIOD_TEXT[period] },
          { label: '가쿠로 완료', value: String(data.kakuro.length), sub: PERIOD_TEXT[period] },
          {
            label: '퍼즐 정답률',
            value: formatPercent(puzzleTotals.attempts ? puzzleTotals.solved / puzzleTotals.attempts : undefined),
            sub: `${puzzleTotals.attempts}문제 시도`,
          },
          { label: 'PC 대전', value: `${wdlTotal.win}-${wdlTotal.draw}-${wdlTotal.loss}`, sub: `${games}판 · 승-무-패` },
          { label: '연속 활동', value: `${view.streak}일`, sub: '오늘 또는 어제까지 (기간 무관)' },
        ]}
      />

      <section className={styles.section} aria-labelledby="stats-activity">
        <h2 id="stats-activity">활동</h2>
        <ActivityGrid key={period} days={view.days} />
      </section>

      <section className={styles.section} aria-labelledby="stats-trend">
        <h2 id="stats-trend">추이 (주 단위)</h2>
        <div className={styles.chartGrid}>
          <ChartCard
            title="퍼즐 정답률"
            chart={
              hasPuzzleTrend ? (
                <LineChart
                  label="주별 체스 퍼즐 정답률"
                  series={[{ key: 'accuracy', label: '정답률', color: 'var(--chart-value)', marker: 'circle', points: view.puzzleTrend }]}
                  yMax={1}
                  yTicks={[0, 0.25, 0.5, 0.75, 1]}
                  format={(v) => formatPercent(v)}
                  nLabel="문제"
                />
              ) : (
                <p className={styles.emptyInline}>한 주에 {MIN_WEEKLY_ATTEMPTS}문제 이상 풀면 점이 찍힙니다.</p>
              )
            }
            table={
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">주 (월요일)</th>
                    <th scope="col">시도</th>
                    <th scope="col">정답률</th>
                  </tr>
                </thead>
                <tbody>
                  {view.puzzleTrend.map((p) => (
                    <tr key={p.week}>
                      <td>{p.week}</td>
                      <td>{p.n}</td>
                      <td>{formatPercent(p.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />
          <ChartCard
            title="스도쿠 풀이 시간 (중앙값)"
            chart={
              hasSudokuTrend ? (
                <LineChart
                  label="주별 난이도별 스도쿠 풀이 시간 중앙값"
                  series={DIFFICULTIES.map((d) => ({ key: d, label: DIFFICULTY_NAME[d], ...DIFFICULTY_LINE[d], points: view.sudokuTrend[d] }))}
                  yMax={sudokuAxis.yMax}
                  yTicks={sudokuAxis.ticks}
                  format={(v) => formatDuration(v)}
                  nLabel="판"
                />
              ) : (
                <p className={styles.emptyInline}>이 기간에 완료한 스도쿠가 없습니다.</p>
              )
            }
            table={
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">주 (월요일)</th>
                    {DIFFICULTIES.map((d) => (
                      <th key={d} scope="col">
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {view.sudokuTrend.easy.map((p, i) => (
                    <tr key={p.week}>
                      <td>{p.week}</td>
                      {DIFFICULTIES.map((d) => {
                        const q = view.sudokuTrend[d][i]
                        return <td key={d}>{q.n ? `${formatDuration(q.value)} (${q.n})` : '–'}</td>
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="stats-sudoku">
        <h2 id="stats-sudoku">스도쿠</h2>
        {data.sudoku.length === 0 ? (
          <p className={styles.emptyInline}>
            완료한 문제가 없습니다. <Link to="/sudoku/play/easy">easy 문제 풀기</Link>
          </p>
        ) : (
          <>
            <DifficultyTable rows={view.byDifficulty} />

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
              <Link to="/sudoku/learn">기법 사다리 지도에서 보기</Link>
            </p>
          </>
        )}
      </section>

      <section className={styles.section} aria-labelledby="stats-kakuro">
        <h2 id="stats-kakuro">가쿠로</h2>
        {data.kakuro.length === 0 ? (
          <p className={styles.emptyInline}>
            완료한 문제가 없습니다. <Link to="/kakuro/play/easy">easy 문제 풀기</Link>
          </p>
        ) : (
          <>
            <DifficultyTable rows={view.kakuroByDifficulty} />
            <h3>기법별 숙련도 · 힌트 없이 푼 비율</h3>
            <BarList
              label="가쿠로 기법별 힌트 없이 푼 비율"
              rows={view.kakuroMastery.map((t) => ({
                key: t.id,
                label: t.name,
                rate: t.noHintRate,
                valueText: formatPercent(t.noHintRate),
                meta: `${t.solved}문제 · 평균 ${formatDuration(t.avgMs)}`,
                action: <Link to={`/kakuro/play/${K_TECHNIQUE_BY_ID[t.id].difficulty}`}>연습</Link>,
              }))}
            />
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
                  <dt>{difficultyLabel(d)}</dt>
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
              <Link to="/chess/learn">체스 학습 지도에서 보기</Link>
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
            <WdlList label="난이도별 승무패" rows={DIFFICULTIES.map((d) => ({ key: d, label: `${ENGINE_LEVELS[d].label} (${d})`, wdl: view.engine[d] }))} />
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
