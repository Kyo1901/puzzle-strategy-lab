/**
 * 가쿠로 풀이 상태 스토어 (Zustand). 스도쿠 스토어와 같은 구조:
 * 값·메모·실행 취소 기록·힌트 단계·타이머를 관리하고, 바뀔 때마다 IndexedDB 에 저장한다.
 */
import { create } from 'zustand'
import type { Board, KakuroPuzzle } from '../../core/kakuro/board'
import { bit } from '../../core/kakuro/combos'
import { getKakuroHint, type KakuroHint } from '../../core/kakuro/hint'
import { boardOf } from '../../core/kakuro/module'
import { addRecord, clearProgress, loadValue, saveProgress, saveValue } from '../../lib/storage'
import { autoCandidates, moveWhite } from './candidates'

/** 실행 취소 단위 */
interface Snapshot {
  values: number[]
  notes: number[]
}

/** IndexedDB 에 저장하는 진행 상태 */
export interface KakuroProgress {
  puzzle: KakuroPuzzle
  values: number[]
  notes: number[]
  elapsedMs: number
  hintsUsed: number
  /** 마지막 저장 시각 (홈 "이어서 풀기"가 가장 최근 판을 고를 때 사용, plan.md 18.5) */
  updatedAt?: number
}

/** 다 푼 문제 id 목록 저장 키 (세트에서 아직 안 푼 판부터 고르는 데 쓴다) */
export const SOLVED_KEY = 'kakuro:solved'

export type GameStatus = 'idle' | 'loading' | 'playing' | 'solved'

export interface KakuroGameState {
  status: GameStatus
  puzzle: KakuroPuzzle | null
  board: Board | null
  solution: number[]
  values: number[]
  /** 사용자 후보 메모 (0 = 메모 없음) */
  notes: number[]
  selected: number | null
  noteMode: boolean
  /** 숫자판을 길게 눌러 고정한 숫자: 누르는 칸마다 이 숫자(메모 모드면 메모)가 들어간다 */
  lockedDigit: number | null
  autoCandidates: boolean
  past: Snapshot[]
  future: Snapshot[]
  hint: KakuroHint | null
  hintStage: 0 | 1 | 2 | 3
  hintsUsed: number
  elapsedMs: number

  start(puzzle: KakuroPuzzle): void
  resume(progress: KakuroProgress): void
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

const HISTORY_LIMIT = 200

/** cell 이 속한 두 런의 다른 칸 메모에서 digit 을 지운다 */
function clearFromRuns(board: Board, notes: number[], cell: number, digit: number): void {
  for (const id of board.runOf[cell]) for (const c of board.runs[id].cells) if (c !== cell && notes[c]) notes[c] &= ~bit(digit)
}

export const useKakuroGame = create<KakuroGameState>()((set, get) => {
  const commit = (values: number[], notes: number[]) => {
    const prev = { values: get().values, notes: get().notes }
    set({ values, notes, past: [...get().past, prev].slice(-HISTORY_LIMIT), future: [], hint: null, hintStage: 0 })
    afterChange()
  }

  /** 저장 + 완료 판정 */
  const afterChange = () => {
    const s = get()
    if (!s.puzzle || !s.board) return
    const solved = s.board.cells.every((c) => s.values[c] === s.solution[c])
    if (solved && s.status !== 'solved') {
      set({ status: 'solved', selected: null, lockedDigit: null })
      const id = s.puzzle.id
      void addRecord({
        game: 'kakuro',
        difficulty: s.puzzle.difficulty,
        durationMs: s.elapsedMs,
        hintsUsed: s.hintsUsed,
        finishedAt: Date.now(),
        techniques: [...s.puzzle.techniques],
      })
      void loadValue<string[]>(SOLVED_KEY).then((ids = []) => (ids.includes(id) ? undefined : saveValue(SOLVED_KEY, [...ids, id])))
      void clearProgress('kakuro', s.puzzle.difficulty)
      return
    }
    // 난이도별 칸에 저장 (다른 난이도를 열어도 이 판은 남는다)
    void saveProgress<KakuroProgress>('kakuro', s.puzzle.difficulty, {
      puzzle: s.puzzle,
      values: s.values,
      notes: s.notes,
      elapsedMs: s.elapsedMs,
      hintsUsed: s.hintsUsed,
      updatedAt: Date.now(),
    })
  }

  const fresh = (puzzle: KakuroPuzzle, values: number[], notes: number[], elapsedMs: number, hintsUsed: number) => {
    const { board, solution } = boardOf(puzzle)
    set({ status: 'playing', puzzle, board, solution, values, notes, selected: null, lockedDigit: null, past: [], future: [], hint: null, hintStage: 0, hintsUsed, elapsedMs })
  }

  return {
    status: 'idle',
    puzzle: null,
    board: null,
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

    start(puzzle) {
      const n = puzzle.size[0] * puzzle.size[1]
      fresh(puzzle, new Array<number>(n).fill(0), new Array<number>(n).fill(0), 0, 0)
      afterChange()
    },

    resume(p) {
      fresh(p.puzzle, p.values, p.notes, p.elapsedMs, p.hintsUsed)
    },

    setLoading() {
      set({ status: 'loading' })
    },

    select(cell) {
      const { board } = get()
      // 흑칸(단서 칸)은 선택하지 않는다
      if (cell !== null && board && !board.white[cell]) return
      set({ selected: cell })
    },

    tapCell(cell) {
      const s = get()
      // 흑칸(단서 칸)은 누르지 않은 것으로 본다
      if (!s.board?.white[cell]) return
      if (s.lockedDigit === null) {
        set({ selected: s.selected === cell ? null : cell })
        return
      }
      set({ selected: cell })
      get().input(s.lockedDigit)
    },

    toggleLock(digit) {
      if (get().status !== 'playing') return
      set({ lockedDigit: get().lockedDigit === digit ? null : digit })
    },

    moveSelection(dr, dc) {
      const { board, selected } = get()
      if (board) set({ selected: moveWhite(board, selected, dr, dc) })
    },

    input(digit) {
      const s = get()
      const cell = s.selected
      if (s.status !== 'playing' || cell === null || !s.board) return
      const values = [...s.values]
      const notes = [...s.notes]
      if (s.noteMode) {
        if (values[cell]) return
        // 자동 후보를 보는 중이면 화면에 보이는 후보에서 토글을 시작
        const base = notes[cell] || (s.autoCandidates ? autoCandidates(s.board, s.values)[cell] : 0)
        notes[cell] = base ^ bit(digit)
        commit(values, notes)
        return
      }
      if (values[cell] === digit) values[cell] = 0
      else {
        values[cell] = digit
        notes[cell] = 0
        clearFromRuns(s.board, notes, cell, digit)
      }
      commit(values, notes)
    },

    erase() {
      const s = get()
      const cell = s.selected
      if (s.status !== 'playing' || cell === null) return
      if (!s.values[cell] && !s.notes[cell]) return
      const values = [...s.values]
      const notes = [...s.notes]
      values[cell] = 0
      notes[cell] = 0
      commit(values, notes)
    },

    undo() {
      const { past, future, values, notes, status } = get()
      if (status !== 'playing' || !past.length) return
      const prev = past[past.length - 1]
      set({ ...prev, past: past.slice(0, -1), future: [{ values, notes }, ...future], hint: null, hintStage: 0 })
      afterChange()
    },

    redo() {
      const { past, future, values, notes, status } = get()
      if (status !== 'playing' || !future.length) return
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
      if (s.status !== 'playing' || !s.board) return
      if (!s.hint) {
        const hint = getKakuroHint(s.board, s.solution, { values: s.values, candidates: s.notes })
        set({ hint, hintStage: 1, hintsUsed: s.hintsUsed + 1 })
        afterChange()
        return
      }
      if (s.hintStage < 3) set({ hintStage: (s.hintStage + 1) as 2 | 3 })
    },

    applyHint() {
      const s = get()
      const step = s.hint?.step
      if (!step || s.hintStage < 3 || !s.board) return
      const values = [...s.values]
      const notes = [...s.notes]
      // 제거를 메모에 반영: 메모가 없는 칸은 자동 후보로 채운 뒤 지운다
      const auto = autoCandidates(s.board, s.values)
      for (const { cell, digit } of step.eliminations) notes[cell] = (notes[cell] || auto[cell]) & ~bit(digit)
      for (const { cell, digit } of step.placements) {
        values[cell] = digit
        notes[cell] = 0
        clearFromRuns(s.board, notes, cell, digit)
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
      if (Math.floor(elapsedMs / 10_000) !== Math.floor(s.elapsedMs / 10_000)) afterChange()
    },
  }
})
