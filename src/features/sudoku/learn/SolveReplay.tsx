/**
 * 스도쿠 풀이 재생기 (plan.md 13.3).
 * 퍼즐 한 판을 사람의 풀이 순서(기법 사다리)대로 풀고, 기법 한 번을 한 단계로 넘겨 본다.
 * 각 단계는 ExampleBoard 와 같은 표기(근거 = 채운 원, 확정 = 고리, 제거 = 빨강 취소선, 영역 = 옅은 칠)를 쓴다.
 */
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, FastForward, Pause, Play } from 'lucide-react'
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { cellName, colOf, digitsOf, parseValues, rowOf, UNITS } from '../../../core/sudoku/grid'
import { TECHNIQUE_BY_ID } from '../../../core/sudoku/techniques'
import { EXAMPLE_PUZZLES } from '../../../data/sudoku-examples'
import { center, PAD, SIZE, VIEW } from './boardGeometry'
import { Axis, GridLines } from './BoardParts'
import { docForTechnique } from './docs'
import styles from './Learn.module.css'
import { buildReplay, nextAdvanced, techniqueIndex } from './replay'

/** 자동 재생 간격 (ms) */
const PLAY_MS = 900

/** 칸 안 후보 숫자 d 의 위치 (3×3 작은 격자) */
function candPos(cell: number, d: number) {
  const x0 = PAD + colOf(cell) * SIZE
  const y0 = PAD + rowOf(cell) * SIZE
  return { x: x0 + SIZE / 6 + ((d - 1) % 3) * (SIZE / 3), y: y0 + SIZE / 6 + Math.floor((d - 1) / 3) * (SIZE / 3) }
}

/**
 * 풀이 재생기
 * @param props.example 예제 퍼즐 id (src/data/sudoku-examples.ts)
 * @param props.givens 문제 81자 (빈칸 '.' 또는 '0'). example 보다 우선
 * @param props.title 제목 (기본: 예제 이름)
 */
export function SolveReplay({ example, givens, title }: { example?: string; givens?: string; title?: string }) {
  const source = givens ?? (example ? EXAMPLE_PUZZLES[example]?.givens : undefined)
  const replay = useMemo(() => (source ? buildReplay(parseValues(source)) : null), [source])
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)

  const total = replay?.steps.length ?? 0
  const isPlaying = playing && index < total

  // 자동 재생: 한 단계씩 앞으로 (끝에 닿으면 isPlaying 이 false 가 되어 멈춘다)
  useEffect(() => {
    if (!isPlaying) return
    const id = window.setTimeout(() => setIndex((i) => i + 1), PLAY_MS)
    return () => window.clearTimeout(id)
  }, [isPlaying, index])

  const chips = useMemo(() => (replay ? techniqueIndex(replay.steps) : []), [replay])

  if (!replay) return <p role="alert">퍼즐을 찾을 수 없습니다.</p>

  const go = (i: number) => {
    setIndex(Math.max(0, Math.min(total, i)))
  }
  const step = index < total ? replay.steps[index] : null
  const grid = replay.grids[index]
  const technique = step ? TECHNIQUE_BY_ID[step.technique] : null
  const doc = step ? docForTechnique(step.technique) : undefined

  // 이 단계에서 강조할 후보 (칸 → 숫자 집합)
  const evidence = new Map<number, Set<number>>()
  const elim = new Map<number, Set<number>>()
  for (const e of step?.evidence ?? []) evidence.set(e.cell, new Set(e.digits))
  for (const e of step?.eliminations ?? []) elim.set(e.cell, (elim.get(e.cell) ?? new Set()).add(e.digit))
  const placements = new Map((step?.placements ?? []).map((p) => [p.cell, p.digit]))
  const shaded = new Set((step?.units ?? []).flatMap((u) => UNITS[u]))

  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    const map: Record<string, () => void> = {
      ArrowLeft: () => go(index - 1),
      ArrowRight: () => go(index + 1),
      Home: () => go(0),
      End: () => go(total),
      ' ': () => setPlaying((p) => !p),
    }
    const action = map[e.key]
    if (action) {
      e.preventDefault()
      action()
    }
  }

  return (
    <figure className={`${styles.figure} ${styles.replay}`} tabIndex={0} onKeyDown={onKeyDown} aria-label={`${title ?? '풀이 재생기'}. 방향키로 단계 이동, 스페이스로 자동 재생`}>
      <div className={styles.replayHead}>
        <strong>{title ?? (example ? EXAMPLE_PUZZLES[example]?.title : '풀이 재생')}</strong>
        <span>
          {replay.solved ? `${total}단계로 풀림` : `${total}단계 후 막힘 (구현된 기법 밖)`}
        </span>
      </div>

      {/* 기법 칩: 누르면 그 기법이 처음 나오는 단계로 */}
      <div className={styles.chips} role="group" aria-label="기법으로 이동">
        {chips.map((c) => (
          <button key={c.id} type="button" aria-pressed={step?.technique === c.id} onClick={() => go(c.first)}>
            {TECHNIQUE_BY_ID[c.id].name}
            <span>{c.count}</span>
          </button>
        ))}
      </div>

      <svg className={styles.board} viewBox={`0 0 ${VIEW} ${VIEW}`} role="img" aria-label={step ? `${index + 1}단계: ${step.description}` : '다 푼 판'}>
        {[...shaded].map((cell) => (
          <rect key={`s${cell}`} className={styles.shade} x={PAD + colOf(cell) * SIZE} y={PAD + rowOf(cell) * SIZE} width={SIZE} height={SIZE} />
        ))}
        <GridLines />
        {step?.links.map(([a, b], i) => {
          const p = center(a)
          const q = center(b)
          return <line key={`l${i}`} className={`${styles.strong} ${styles.replayLink}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
        })}
        <Axis />
        {grid.values.map((v, cell) => {
          const { x, y } = center(cell)
          if (v) {
            return (
              <text key={cell} className={`${styles.digit} ${replay.givens[cell] ? styles.tGiven : styles.tCand}`} x={x} y={y + 0.5}>
                {v}
              </text>
            )
          }
          const place = placements.get(cell)
          if (place) {
            // 이 단계에서 확정되는 칸: 고리 + 큰 숫자
            return (
              <g key={cell}>
                <circle className={styles.mRing} cx={x} cy={y} r={15} />
                <text className={`${styles.digit} ${styles.tRing}`} x={x} y={y + 0.5}>
                  {place}
                </text>
              </g>
            )
          }
          // 빈칸: 후보를 3×3 작은 글씨로 (근거·제거 후보는 표시)
          return (
            <g key={cell}>
              {digitsOf(grid.cands[cell]).map((d) => {
                const pos = candPos(cell, d)
                const isEv = evidence.get(cell)?.has(d)
                const isEl = elim.get(cell)?.has(d)
                return (
                  <g key={d}>
                    {isEv && <circle className={styles.mBase} cx={pos.x} cy={pos.y} r={6.2} />}
                    {isEl && <circle className={styles.mElim} cx={pos.x} cy={pos.y} r={6.2} />}
                    <text className={`${styles.mini} ${isEv ? styles.tBase : isEl ? styles.tElim : ''}`} x={pos.x} y={pos.y + 0.5}>
                      {d}
                    </text>
                    {isEl && <line className={styles.strike} x1={pos.x - 5} y1={pos.y + 5} x2={pos.x + 5} y2={pos.y - 5} />}
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>

      {/* 조작: 처음·이전·재생·다음·다음 고급 기법·끝 + 슬라이더 */}
      <div className={styles.replayControls}>
        <button type="button" onClick={() => go(0)} disabled={index === 0} aria-label="처음">
          <ChevronFirst size={16} />
        </button>
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="이전 단계">
          <ChevronLeft size={16} />
        </button>
        <button type="button" onClick={() => setPlaying(!isPlaying)} disabled={index >= total} aria-label={isPlaying ? '일시 정지' : '자동 재생'}>
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button type="button" onClick={() => go(index + 1)} disabled={index >= total} aria-label="다음 단계">
          <ChevronRight size={16} />
        </button>
        <button type="button" onClick={() => go(nextAdvanced(replay.steps, index))} disabled={index >= total} aria-label="다음 고급 기법 (싱글 건너뛰기)" title="싱글을 건너뛰고 다음 고급 기법으로">
          <FastForward size={16} />
        </button>
        <button type="button" onClick={() => go(total)} disabled={index >= total} aria-label="끝">
          <ChevronLast size={16} />
        </button>
        <input
          type="range"
          min={0}
          max={total}
          value={index}
          onChange={(e) => go(Number(e.target.value))}
          aria-label="단계"
          aria-valuetext={step ? `${index + 1}단계 ${technique?.name}` : '완료'}
        />
      </div>

      {/* 설명 패널 */}
      <div className={styles.replayPanel} aria-live="polite">
        {step && technique ? (
          <>
            <p className={styles.replayStep}>
              <span>
                {index + 1} / {total}
              </span>
              {doc ? <Link to={`/sudoku/learn/${doc.slug}`}>{technique.name}</Link> : <strong>{technique.name}</strong>}
            </p>
            <p>{step.description}</p>
            {step.placements.length > 0 && <p className={styles.replayMeta}>확정: {step.placements.map((p) => `${cellName(p.cell)} = ${p.digit}`).join(', ')}</p>}
            {step.eliminations.length > 0 && (
              <p className={styles.replayMeta}>제거: {step.eliminations.map((e) => `${cellName(e.cell)}의 ${e.digit}`).join(', ')}</p>
            )}
          </>
        ) : (
          <p className={styles.replayStep}>
            <span>완료</span>
            {replay.solved ? '모든 칸이 채워졌습니다.' : '여기서부터는 사이트에 구현된 기법으로 진행할 수 없습니다.'}
          </p>
        )}
      </div>
    </figure>
  )
}
