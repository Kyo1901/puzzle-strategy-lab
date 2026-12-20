/**
 * 가쿠로 화면 공용 계산: 자동 후보(조합 교차), 선택 이동, 런 조합 상태.
 * 컴포넌트 파일과 분리해 Fast Refresh 를 유지하고 테스트하기 쉽게 한다.
 */
import type { Board, Run } from '../../core/kakuro/board'
import { bit, combosFor, popcount, unionOf } from '../../core/kakuro/combos'
import { comboFits, createGrid } from '../../core/kakuro/grid'

/**
 * 자동 후보: 값으로 계산한 후보(같은 런에 놓인 숫자 제외)에
 * 가로·세로 런의 가능한 조합 합집합을 교차한다 (사다리 1~2단계를 한 번 적용한 상태).
 * @param board 판
 * @param values 칸 값
 * @returns 칸별 후보 마스크 (값이 있거나 흑칸이면 0)
 */
export function autoCandidates(board: Board, values: readonly number[]): number[] {
  const { cands } = createGrid(board, values)
  for (const run of board.runs) {
    let placed = 0
    let sum = 0
    const empty: number[] = []
    for (const c of run.cells) {
      if (values[c]) {
        placed |= bit(values[c])
        sum += values[c]
      } else empty.push(c)
    }
    if (!empty.length) continue
    const union = unionOf(combosFor(empty.length, run.sum - sum).filter((m) => !(m & placed)))
    for (const c of empty) cands[c] &= union
  }
  return cands
}

/**
 * 화면에 보일 후보: 자동 후보 모드면 계산값 ∩ 메모(메모가 있는 칸만), 아니면 메모 그대로.
 */
export function visibleCandidates(board: Board, values: readonly number[], notes: readonly number[], auto: boolean): number[] {
  if (!auto) return [...notes]
  const a = autoCandidates(board, values)
  return a.map((m, i) => (values[i] || !board.white[i] ? 0 : notes[i] ? m & notes[i] : m))
}

/**
 * 방향키 이동: (dr, dc) 방향으로 가장 가까운 백칸. 없으면 그대로.
 * @param board 판
 * @param from 현재 칸 (null 이면 첫 백칸)
 */
export function moveWhite(board: Board, from: number | null, dr: number, dc: number): number {
  if (from === null) return board.cells[0]
  let r = Math.floor(from / board.cols) + dr
  let c = (from % board.cols) + dc
  while (r >= 0 && c >= 0 && r < board.rows && c < board.cols) {
    const i = r * board.cols + c
    if (board.white[i]) return i
    r += dr
    c += dc
  }
  return from
}

/** 조합 도우미의 조합 한 줄 */
export interface ComboRow {
  /** 조합 마스크 */
  mask: number
  digits: number[]
  /** 놓인 숫자·후보와 맞는가 */
  fits: boolean
}

/** 조합 도우미의 런 하나 */
export interface RunCombos {
  run: Run
  /** 놓인 숫자 마스크 */
  placed: number
  /** 빈칸 수 */
  empty: number
  rows: ComboRow[]
  /** 맞는 조합들의 합집합 / 교집합 */
  union: number
  common: number
}

/**
 * 런의 전체 조합(길이·합 기준)을 나열하고, 놓인 숫자와 빈칸 후보로 채울 수 있는지 표시한다.
 * @param run 런
 * @param values 칸 값
 * @param cands 칸 후보 (값으로 계산한 후보 ∩ 메모)
 */
export function runCombos(run: Run, values: readonly number[], cands: readonly number[]): RunCombos {
  let placed = 0
  const empties: number[] = []
  for (const c of run.cells) {
    if (values[c]) placed |= bit(values[c])
    else empties.push(c)
  }
  const rows = combosFor(run.cells.length, run.sum).map((mask) => {
    // 놓인 숫자를 모두 포함하고, 남은 숫자를 빈칸에 하나씩 배정할 수 있어야 한다
    const rest = mask & ~placed
    const fits = (mask & placed) === placed && popcount(rest) === empties.length && comboFits(empties.map((c) => cands[c]), rest)
    return { mask, digits: digitsFromMask(mask), fits }
  })
  const ok = rows.filter((r) => r.fits).map((r) => r.mask)
  return {
    run,
    placed,
    empty: empties.length,
    rows,
    union: ok.reduce((m, x) => m | x, 0),
    common: ok.length ? ok.reduce((m, x) => m & x, 0x1ff) : 0,
  }
}

/** 마스크 → 숫자 배열 */
export function digitsFromMask(mask: number): number[] {
  const out: number[] = []
  for (let d = 1; d <= 9; d++) if (mask & bit(d)) out.push(d)
  return out
}
