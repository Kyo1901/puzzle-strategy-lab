/**
 * 가쿠로 3단계 힌트 (plan.md 14.5): 기법 이름 → 관련 런 → 정확한 확정·제거.
 * 스도쿠 힌트와 같은 흐름이며, 틀린 값·틀린 메모를 먼저 알려 준다.
 */
import { cellName, runName, type Board, type KakuroTechniqueId } from './board'
import { bit, digitsOf } from './combos'
import { createGrid, type KGrid, type KStep } from './grid'
import { nextStep } from './logicalSolver'
import { K_TECHNIQUE_BY_ID } from './techniques'

/** 풀이 중 상태 (배열 길이 = 행 × 열, 흑칸은 0) */
export interface KakuroState {
  /** 칸 값. 0 은 빈칸 */
  values: number[]
  /** 사용자 후보 메모 마스크. 0 이면 메모 없음(자동 후보 사용) */
  candidates: number[]
}

/** 힌트 */
export interface KakuroHint {
  kind: 'step' | 'mistake' | 'solved' | 'stuck'
  /** 단계별 문구 (항상 3개) */
  stages: [string, string, string]
  technique?: KakuroTechniqueId
  step?: KStep
  mistakes?: number[]
  /** 2단계에서 강조할 칸 */
  focusCells: number[]
  /** 2단계에서 강조할 런 id */
  focusRuns: number[]
}

/**
 * 현재 상태에서 다음 힌트를 만든다.
 * @param board 판
 * @param solution 정답 값 배열 (전체 격자)
 * @param state 현재 상태
 */
export function getKakuroHint(board: Board, solution: readonly number[], state: KakuroState): KakuroHint {
  const name = (c: number) => cellName(board, c)
  // 1) 틀린 값
  const wrongValues = board.cells.filter((c) => state.values[c] !== 0 && state.values[c] !== solution[c])
  if (wrongValues.length) {
    return {
      kind: 'mistake',
      mistakes: wrongValues,
      focusCells: wrongValues,
      focusRuns: [],
      stages: [
        '입력한 값 중 정답과 다른 칸이 있습니다.',
        `확인할 칸: ${wrongValues.map(name).join(', ')}`,
        `${wrongValues.map((c) => `${name(c)}의 ${state.values[c]}`).join(', ')}이(가) 틀렸습니다. 지우고 다시 풀어 보세요.`,
      ],
    }
  }
  // 2) 정답 숫자를 지운 메모
  const wrongNotes = board.cells.filter((c) => state.values[c] === 0 && state.candidates[c] !== 0 && !(state.candidates[c] & bit(solution[c])))
  if (wrongNotes.length) {
    return {
      kind: 'mistake',
      mistakes: wrongNotes,
      focusCells: wrongNotes,
      focusRuns: [],
      stages: [
        '후보 메모에서 지우면 안 되는 숫자를 지운 칸이 있습니다.',
        `확인할 칸: ${wrongNotes.map(name).join(', ')}`,
        `${wrongNotes.map((c) => `${name(c)}에 ${solution[c]}`).join(', ')}을(를) 후보로 되살리세요.`,
      ],
    }
  }
  if (board.cells.every((c) => state.values[c] !== 0)) {
    return { kind: 'solved', focusCells: [], focusRuns: [], stages: ['다 풀었습니다!', '다 풀었습니다!', '다 풀었습니다!'] }
  }
  // 3) 다음 논리 단계
  const step = nextStep(board, kakuroGridFromState(board, state))
  if (!step) {
    return {
      kind: 'stuck',
      focusCells: [],
      focusRuns: [],
      stages: ['구현된 기법으로는 다음 단계를 찾지 못했습니다.', '후보 메모를 모두 지우고(자동 후보) 다시 힌트를 받아 보세요.', '그래도 막히면 학습 문서의 영역 합 기법을 참고하세요.'],
    }
  }
  const tech = K_TECHNIQUE_BY_ID[step.technique]
  const focusCells = step.region.length ? step.region : step.evidence.map((e) => e.cell)
  const area = step.runs.length
    ? `관련 런: ${step.runs.map((id) => `${runName(board, board.runs[id])} 합 ${board.runs[id].sum}`).join(', ')}`
    : `관련 칸: ${focusCells.map(name).join(', ')}`
  return {
    kind: 'step',
    technique: step.technique,
    step,
    focusCells,
    focusRuns: step.runs,
    stages: [`${tech.name}을(를) 찾아보세요. (사다리 ${tech.ladder}단계)`, area, step.description],
  }
}

/**
 * 상태 → 기법 탐색용 그리드. 값으로 계산한 후보에 사용자 메모를 교집합한다(메모가 있는 칸만).
 */
export function kakuroGridFromState(board: Board, state: KakuroState): KGrid {
  const grid = createGrid(board, state.values)
  for (const c of board.cells) if (!grid.values[c] && state.candidates[c]) grid.cands[c] &= state.candidates[c]
  return grid
}

/** 후보 마스크 → "{1,3}" (디버그·테스트용) */
export function formatKakuroCandidates(mask: number): string {
  return `{${digitsOf(mask).join(',')}}`
}
