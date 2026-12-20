/**
 * 가쿠로 풀이 재생기 (plan.md 14.6): 문제 한 판을 기법 사다리 순서대로 풀고, 기법 한 번을 한 단계로 넘겨 본다.
 * 스도쿠 재생기(SolveReplay)와 같은 조작: 처음·이전·재생·다음·다음 고급 기법·끝, 슬라이더, 기법 칩, 방향키·스페이스.
 */
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, FastForward, Pause, Play } from 'lucide-react'
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { cellName } from '../../../core/kakuro/board'
import { K_TECHNIQUE_BY_ID } from '../../../core/kakuro/techniques'
import learn from '../../sudoku/learn/Learn.module.css'
import { docForKakuroTechnique } from './docs'
import { KakuroSvg } from './KakuroSvg'
import { maskMap, nextAdvanced, techniqueIndex, traceSolve } from './trace'
import { usePuzzle } from './usePuzzle'

/** 자동 재생 간격 (ms) */
const PLAY_MS = 900

/**
 * @param props.puzzle 문제 id (예: "easy-05")
 * @param props.title 제목
 */
export function KakuroReplay({ puzzle: id, title }: { puzzle: string; title?: string }) {
  const puzzle = usePuzzle(id)
  const trace = useMemo(() => (puzzle ? traceSolve(puzzle) : null), [puzzle])
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const total = trace?.steps.length ?? 0
  const isPlaying = playing && index < total

  useEffect(() => {
    if (!isPlaying) return
    const t = window.setTimeout(() => setIndex((i) => i + 1), PLAY_MS)
    return () => window.clearTimeout(t)
  }, [isPlaying, index])

  const chips = useMemo(() => (trace ? techniqueIndex(trace.steps) : []), [trace])
  if (puzzle === undefined) return <figure className={learn.figure} aria-busy="true" />
  if (!trace) return <p role="alert">문제를 찾을 수 없습니다: {id}</p>

  const { board } = trace
  const go = (i: number) => setIndex(Math.max(0, Math.min(total, i)))
  const step = index < total ? trace.steps[index] : null
  const grid = trace.grids[index]
  const tech = step ? K_TECHNIQUE_BY_ID[step.technique] : null
  const doc = step ? docForKakuroTechnique(step.technique) : undefined
  const cands = new Map(board.cells.filter((c) => !grid.values[c]).map((c) => [c, grid.cands[c]]))
  const name = (c: number) => cellName(board, c)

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
    <figure className={`${learn.figure} ${learn.replay}`} tabIndex={0} onKeyDown={onKeyDown} aria-label={`${title ?? '풀이 재생기'}. 방향키로 단계 이동, 스페이스로 자동 재생`}>
      <div className={learn.replayHead}>
        <strong>{title ?? `${id} 풀이 재생`}</strong>
        <span>{trace.solved ? `${total}단계로 풀림` : `${total}단계 후 막힘`}</span>
      </div>
      <div className={learn.chips} role="group" aria-label="기법으로 이동">
        {chips.map((c) => (
          <button key={c.id} type="button" aria-pressed={step?.technique === c.id} onClick={() => go(c.first)}>
            {K_TECHNIQUE_BY_ID[c.id].name}
            <span>{c.count}</span>
          </button>
        ))}
      </div>
      <KakuroSvg
        board={board}
        values={grid.values}
        cands={cands}
        hi={new Set(step ? step.runs.flatMap((r) => [board.runs[r].clue, ...board.runs[r].cells]) : [])}
        region={new Set(step?.region ?? [])}
        place={new Map((step?.placements ?? []).map((p) => [p.cell, p.digit]))}
        elim={maskMap(step?.eliminations ?? [])}
        label={step ? `${index + 1}단계: ${step.description}` : '다 푼 판'}
      />
      <div className={learn.replayControls}>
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
        <button type="button" onClick={() => go(nextAdvanced(trace.steps, index))} disabled={index >= total} aria-label="다음 고급 기법 (1단계 건너뛰기)" title="1단계 기법을 건너뛰고 다음 기법으로">
          <FastForward size={16} />
        </button>
        <button type="button" onClick={() => go(total)} disabled={index >= total} aria-label="끝">
          <ChevronLast size={16} />
        </button>
        <input type="range" min={0} max={total} value={index} onChange={(e) => go(Number(e.target.value))} aria-label="단계" aria-valuetext={step ? `${index + 1}단계 ${tech?.name}` : '완료'} />
      </div>
      <div className={learn.replayPanel} aria-live="polite">
        {step && tech ? (
          <>
            <p className={learn.replayStep}>
              <span>
                {index + 1} / {total}
              </span>
              {doc ? <Link to={`/kakuro/learn/${doc.slug}`}>{tech.name}</Link> : <strong>{tech.name}</strong>}
            </p>
            <p>{step.description}</p>
            {step.placements.length > 0 && <p className={learn.replayMeta}>확정: {step.placements.map((p) => `${name(p.cell)} = ${p.digit}`).join(', ')}</p>}
            {step.eliminations.length > 0 && <p className={learn.replayMeta}>제거: {step.eliminations.map((e) => `${name(e.cell)}의 ${e.digit}`).join(', ')}</p>}
          </>
        ) : (
          <p className={learn.replayStep}>
            <span>완료</span>
            {trace.solved ? '모든 칸이 채워졌습니다. 가로·세로 런의 합이 모두 단서와 같습니다.' : '여기서부터는 구현된 기법으로 진행할 수 없습니다.'}
          </p>
        )}
      </div>
    </figure>
  )
}
