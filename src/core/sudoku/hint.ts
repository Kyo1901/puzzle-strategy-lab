import { cellName, createGrid, digitsOf, bit, unitName, type Grid } from './grid'
import { nextStep } from './logicalSolver'
import { TECHNIQUE_BY_ID, type Step, type TechniqueId } from './techniques'

/** 풀이 중 상태 */
export interface SudokuState {
  /** 칸 값(문제 숫자 포함). 0 은 빈칸 */
  values: number[]
  /** 사용자 후보 메모 마스크. 0 이면 메모 없음(자동 계산 후보 사용) */
  candidates: number[]
}

/**
 * 3단계 힌트 (가이드의 "찾는 단서" 흐름).
 * 1단계: 기법 이름 → 2단계: 관련 영역 → 3단계: 정확한 확정/제거
 */
export interface SudokuHint {
  kind: 'step' | 'mistake' | 'solved' | 'stuck'
  /** 단계별 문구 (항상 3개) */
  stages: [string, string, string]
  technique?: TechniqueId
  /** kind 'step' 일 때 적용할 단계 */
  step?: Step
  /** kind 'mistake' 일 때 틀린 칸 */
  mistakes?: number[]
  /** 2단계에서 강조할 칸 */
  focusCells: number[]
}

/**
 * 현재 상태에서 다음 힌트를 만든다.
 * 틀린 값이나 정답 후보를 지운 메모가 있으면 그것부터 알려 준다(잘못된 상태에서 논리 힌트를 주면 오답이 나오므로).
 * @param solution 정답 값 배열
 * @param state 현재 상태
 */
export function getHint(solution: readonly number[], state: SudokuState): SudokuHint {
  // 1) 틀린 값
  const wrongValues = state.values.flatMap((v, i) => (v !== 0 && v !== solution[i] ? [i] : []))
  if (wrongValues.length > 0) {
    return {
      kind: 'mistake',
      mistakes: wrongValues,
      focusCells: wrongValues,
      stages: [
        '입력한 값 중 정답과 다른 칸이 있습니다.',
        `확인할 칸: ${wrongValues.map(cellName).join(', ')}`,
        `${wrongValues.map((c) => `${cellName(c)}의 ${state.values[c]}`).join(', ')}이(가) 틀렸습니다. 지우고 다시 풀어 보세요.`,
      ],
    }
  }

  // 2) 정답 숫자를 지운 메모
  const wrongNotes = state.values.flatMap((v, i) =>
    v === 0 && state.candidates[i] !== 0 && !(state.candidates[i] & bit(solution[i])) ? [i] : [],
  )
  if (wrongNotes.length > 0) {
    return {
      kind: 'mistake',
      mistakes: wrongNotes,
      focusCells: wrongNotes,
      stages: [
        '후보 메모에서 지우면 안 되는 숫자를 지운 칸이 있습니다.',
        `확인할 칸: ${wrongNotes.map(cellName).join(', ')}`,
        `${wrongNotes.map((c) => `${cellName(c)}에 ${solution[c]}`).join(', ')}을(를) 후보로 되살리세요.`,
      ],
    }
  }

  if (state.values.every((v) => v !== 0)) {
    return { kind: 'solved', focusCells: [], stages: ['다 풀었습니다!', '다 풀었습니다!', '다 풀었습니다!'] }
  }

  // 3) 다음 논리 단계
  const grid = gridFromState(state)
  const step = nextStep(grid)
  if (!step) {
    return {
      kind: 'stuck',
      focusCells: [],
      stages: [
        '구현된 기법으로는 다음 단계를 찾지 못했습니다.',
        '후보 메모를 모두 지우고(자동 후보) 다시 힌트를 받아 보세요.',
        '이 상태는 가이드 10~11장의 고급 기법이 필요할 수 있습니다.',
      ],
    }
  }

  const tech = TECHNIQUE_BY_ID[step.technique]
  const focusCells = step.evidence.map((e) => e.cell)
  const area =
    step.units.length > 0
      ? `관련 영역: ${step.units.map(unitName).join(', ')}`
      : `관련 칸: ${focusCells.map(cellName).join(', ')}`
  return {
    kind: 'step',
    technique: step.technique,
    step,
    focusCells,
    stages: [`${tech.name}을(를) 찾아보세요. (사다리 ${tech.ladder}단계)`, area, step.description],
  }
}

/**
 * 상태에서 기법 탐색용 그리드를 만든다.
 * 값으로 계산한 후보에 사용자 메모를 교집합한다(메모가 있는 칸만). 메모로 지운 후보를 존중하기 위함.
 */
export function gridFromState(state: SudokuState): Grid {
  const grid = createGrid(state.values)
  for (let i = 0; i < 81; i++) {
    if (grid.values[i] === 0 && state.candidates[i] !== 0) grid.cands[i] &= state.candidates[i]
  }
  return grid
}

/** 후보 마스크를 사람이 읽는 문자열로 (디버그·테스트용) */
export function formatCandidates(mask: number): string {
  return `{${digitsOf(mask).join(',')}}`
}
