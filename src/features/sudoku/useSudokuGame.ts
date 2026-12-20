/**
 * 스도쿠 풀이 상태 스토어 (Zustand).
 * 값·메모·실행 취소 기록·힌트 단계·타이머를 관리하고, 바뀔 때마다 IndexedDB 에 저장한다.
 */
import { create } from 'zustand'
import type { SudokuPuzzle } from '../../core/sudoku/generator'
import { ALL_CANDIDATES, bit, createGrid, findConflicts, parseValues, PEERS } from '../../core/sudoku/grid'
import { getHint, type SudokuHint } from '../../core/sudoku/hint'
import type { TechniqueId } from '../../core/sudoku/techniques'
import type { Difficulty } from '../../core/types'
import { addRecord, clearProgress, saveProgress, type ProgressSlot } from '../../lib/storage'

/** 실행 취소 단위: 값·메모 스냅숏 */
interface Snapshot {
  values: number[]
  notes: number[]
}

/** 연습 판의 출처 (학습 문서에서 연 기법·예제) */
export interface PracticeSource {
  technique?: TechniqueId
  example?: string
}

/** IndexedDB 에 저장하는 진행 상태 (칸: 난이도별 또는 연습, plan.md 18.5) */
export interface SudokuProgress {
  puzzle: SudokuPuzzle
  values: number[]
  notes: number[]
  elapsedMs: number
  hintsUsed: number
  /** 마지막 저장 시각 (홈 "이어서 풀기"가 가장 최근 판을 고를 때 사용) */
  updatedAt?: number
  /** 연습 칸이면 출처 */
  source?: PracticeSource
}

export type GameStatus = 'idle' | 'loading' | 'playing' | 'solved'

export interface SudokuGameState {
  status: GameStatus
  puzzle: SudokuPuzzle | null
  /** 이 판을 저장하는 칸 (난이도 또는 연습) */
  slot: ProgressSlot
  /** 연습 판이면 출처 */
  source: PracticeSource | undefined
  /** 문제로 주어진 칸 여부 */
  given: boolean[]
  solution: number[]
  values: number[]
  /** 사용자 후보 메모 (0 = 메모 없음) */
  notes: number[]
  selected: number | null
  noteMode: boolean
  /** 숫자판을 길게 눌러 고정한 숫자: 누르는 칸마다 이 숫자(메모 모드면 메모)가 들어간다 */
  lockedDigit: number | null
  /** 자동 후보 표시 (값으로 계산한 후보를 메모 대신 보여 줌) */
  autoCandidates: boolean
  past: Snapshot[]
  future: Snapshot[]
  hint: SudokuHint | null
  /** 현재 힌트의 공개 단계 (0 = 숨김, 1~3) */
  hintStage: 0 | 1 | 2 | 3
  hintsUsed: number
  elapsedMs: number

  /**
   * 새 판 시작
   * @param source 지정하면 연습 칸에 저장 (기법·예제 연습)
   */
  start(puzzle: SudokuPuzzle, source?: PracticeSource): void
  resume(progress: SudokuProgress): void
  setLoading(): void
  select(cell: number | null): void
  /** 칸 누르기: 숫자 고정 중이면 그 칸에 입력, 아니면 선택/해제 토글 */
  tapCell(cell: number): void
  /** 숫자 고정 켜기/옮기기/해제 (같은 숫자면 해제) */
  toggleLock(digit: number): void
  moveSelection(dr: number, dc: number): void
  input(digit: number): void
  erase(): void
  undo(): void
  redo(): void
  toggleNoteMode(): void
  toggleAutoCandidates(): void
  nextHintStage(): void
  applyHint(): void
  closeHint(): void
  tick(ms: number): void
}

/** 메모 표시용 후보: 자동 후보 모드면 계산값 ∩ 메모, 아니면 메모 그대로 */
export function visibleCandidates(state: Pick<SudokuGameState, 'values' | 'notes' | 'autoCandidates'>): number[] {
  if (!state.autoCandidates) return state.notes
  const auto = createGrid(state.values).cands
  return auto.map((m, i) => (state.values[i] ? 0 : state.notes[i] ? m & state.notes[i] : m))
}

/** 현재 상태의 충돌 칸 */
export function conflictsOf(values: readonly number[]): number[] {
  return findConflicts(values)
}

const HISTORY_LIMIT = 200

export const useSudokuGame = create<SudokuGameState>()((set, get) => {
  /** 바뀌기 전 상태를 기록하고 새 값·메모를 반영한다. */
  const commit = (values: number[], notes: number[]) => {
    const { past } = get()
    const prev = { values: get().values, notes: get().notes }
    set({ values, notes, past: [...past, prev].slice(-HISTORY_LIMIT), future: [], hint: null, hintStage: 0 })
    afterChange()
  }

  /** 저장 + 완료 판정 */
  const afterChange = () => {
    const s = get()
    if (!s.puzzle) return
    const solved = s.values.every((v, i) => v === s.solution[i])
    if (solved && s.status !== 'solved') {
      set({ status: 'solved', selected: null, lockedDigit: null })
      void addRecord({
        game: 'sudoku',
        difficulty: s.puzzle.difficulty as Difficulty,
        durationMs: s.elapsedMs,
        hintsUsed: s.hintsUsed,
        finishedAt: Date.now(),
        techniques: [...s.puzzle.techniques],
      })
      void clearProgress('sudoku', s.slot)
      return
    }
    void saveProgress<SudokuProgress>('sudoku', s.slot, {
      puzzle: s.puzzle,
      values: s.values,
      notes: s.notes,
      elapsedMs: s.elapsedMs,
      hintsUsed: s.hintsUsed,
      updatedAt: Date.now(),
      ...(s.source ? { source: s.source } : {}),
    })
  }

  const fresh = (
    puzzle: SudokuPuzzle,
    values: number[],
    notes: number[],
    elapsedMs: number,
    hintsUsed: number,
    source: PracticeSource | undefined,
  ) => {
    const givens = parseValues(puzzle.givens)
    set({
      status: 'playing',
      puzzle,
      // 출처가 있으면 연습 칸, 아니면 그 난이도 칸
      slot: source ? 'practice' : (puzzle.difficulty as Difficulty),
      source,
      given: givens.map((v) => v !== 0),
      solution: parseValues(puzzle.solution),
      values,
      notes,
      selected: null,
      lockedDigit: null,
      past: [],
      future: [],
      hint: null,
      hintStage: 0,
      hintsUsed,
      elapsedMs,
    })
  }

  return {
    status: 'idle',
    puzzle: null,
    slot: 'easy',
    source: undefined,
    given: [],
    solution: [],
    values: [],
    notes: [],
    selected: null,
    noteMode: false,
    lockedDigit: null,
    autoCandidates: false,
    past: [],
    future: [],
    hint: null,
    hintStage: 0,
    hintsUsed: 0,
    elapsedMs: 0,

    start(puzzle, source) {
      fresh(puzzle, parseValues(puzzle.givens), new Array<number>(81).fill(0), 0, 0, source)
      afterChange()
    },

    resume(p) {
      fresh(p.puzzle, p.values, p.notes, p.elapsedMs, p.hintsUsed, p.source)
    },

    setLoading() {
      set({ status: 'loading' })
    },

    select(cell) {
      set({ selected: cell })
    },

    tapCell(cell) {
      const s = get()
      const digit = s.lockedDigit
      if (digit === null) {
        set({ selected: s.selected === cell ? null : cell })
        return
      }
      set({ selected: cell })
      get().input(digit)
      // 값 모드에서 9개를 다 채우면 더 넣을 곳이 없으므로 고정을 푼다
      const after = get()
      if (!after.noteMode && after.values.filter((v) => v === digit).length >= 9) set({ lockedDigit: null })
    },

    toggleLock(digit) {
      if (get().status !== 'playing') return
      set({ lockedDigit: get().lockedDigit === digit ? null : digit })
    },

    moveSelection(dr, dc) {
      const cur = get().selected ?? 40
      const r = (Math.floor(cur / 9) + dr + 9) % 9
      const c = ((cur % 9) + dc + 9) % 9
      set({ selected: r * 9 + c })
    },

    input(digit) {
      const s = get()
      const cell = s.selected
      if (s.status !== 'playing' || cell === null || s.given[cell]) return
      const values = [...s.values]
      const notes = [...s.notes]
      if (s.noteMode) {
        if (values[cell]) return
        // 자동 후보를 보는 중이면 화면에 보이는 후보에서 토글을 시작
        const base = notes[cell] || (s.autoCandidates ? visibleCandidates(s)[cell] : 0)
        notes[cell] = base ^ bit(digit)
        commit(values, notes)
        return
      }
      if (values[cell] === digit) {
        values[cell] = 0 // 같은 숫자를 다시 누르면 지움
      } else {
        values[cell] = digit
        notes[cell] = 0
        // 피어 메모에서 이 숫자를 지운다 (흔한 풀이 앱 동작)
        for (const p of PEERS[cell]) if (notes[p]) notes[p] &= ~bit(digit)
      }
      commit(values, notes)
    },

    erase() {
      const s = get()
      const cell = s.selected
      if (s.status !== 'playing' || cell === null || s.given[cell]) return
      if (!s.values[cell] && !s.notes[cell]) return
      const values = [...s.values]
      const notes = [...s.notes]
      values[cell] = 0
      notes[cell] = 0
      commit(values, notes)
    },

    undo() {
      const { past, future, values, notes, status } = get()
      if (status !== 'playing' || past.length === 0) return
      const prev = past[past.length - 1]
      set({ ...prev, past: past.slice(0, -1), future: [{ values, notes }, ...future], hint: null, hintStage: 0 })
      afterChange()
    },

    redo() {
      const { past, future, values, notes, status } = get()
      if (status !== 'playing' || future.length === 0) return
      const [next, ...rest] = future
      set({ ...next, past: [...past, { values, notes }], future: rest, hint: null, hintStage: 0 })
      afterChange()
    },

    toggleNoteMode() {
      set({ noteMode: !get().noteMode })
    },

    toggleAutoCandidates() {
      set({ autoCandidates: !get().autoCandidates })
    },

    nextHintStage() {
      const s = get()
      if (s.status !== 'playing') return
      if (!s.hint) {
        // 자동 후보 모드면 화면에 보이는 후보 기준, 아니면 값 기준(메모가 있는 칸만 메모 반영)
        const hint = getHint(s.solution, { values: s.values, candidates: s.notes })
        set({ hint, hintStage: 1, hintsUsed: s.hintsUsed + 1 })
        afterChange()
        return
      }
      if (s.hintStage < 3) set({ hintStage: (s.hintStage + 1) as 2 | 3 })
    },

    applyHint() {
      const s = get()
      const step = s.hint?.step
      if (!step || s.hintStage < 3) return
      const values = [...s.values]
      const notes = [...s.notes]
      // 제거를 메모에 반영하려면 메모가 없는 칸은 계산 후보로 채운 뒤 지운다
      const auto = createGrid(s.values).cands
      for (const { cell, digit } of step.eliminations) {
        notes[cell] = (notes[cell] || auto[cell] || ALL_CANDIDATES) & ~bit(digit)
      }
      for (const { cell, digit } of step.placements) {
        values[cell] = digit
        notes[cell] = 0
        for (const p of PEERS[cell]) if (notes[p]) notes[p] &= ~bit(digit)
      }
      commit(values, notes)
    },

    closeHint() {
      set({ hint: null, hintStage: 0 })
    },

    tick(ms) {
      const s = get()
      if (s.status !== 'playing') return
      const elapsedMs = s.elapsedMs + ms
      set({ elapsedMs })
      // 10초마다 진행 시간을 저장 (새로고침해도 시간이 크게 빠지지 않도록)
      if (Math.floor(elapsedMs / 10_000) !== Math.floor(s.elapsedMs / 10_000)) afterChange()
    },
  }
})
