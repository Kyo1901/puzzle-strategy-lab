/**
 * 학습 문서(MDX)에서 예제 판을 짧게 적기 위한 표기법 파서.
 *
 * 가이드의 칸 표기 `R3C7` 을 그대로 쓴다.
 * - 칸 목록:      "R3C7 R5C2"
 * - 칸 + 숫자:    "R3C7:8 R5C2:47"   (숫자 여러 개 = 후보 쌍 표시)
 * - 영역:         "r3 c7 b3"          (행·열·박스 전체, 소문자)
 * - 연결선:       "R3C4-R3C6 R5C8-R5C2-R8C2" (꺾인 선은 칸을 이어 적음)
 */
import { boxOf, colOf, rowOf } from '../../../core/sudoku/grid'

/** 칸 + 표시할 숫자 */
export interface CellMark {
  cell: number
  /** 표시할 숫자들 (없으면 빈 배열) */
  digits: number[]
}

const CELL_RE = /^R([1-9])C([1-9])$/

/**
 * "R3C7" → 칸 index(0~80)
 * @throws 형식이 틀리면 예외 (문서 작성 실수를 빌드·테스트에서 바로 드러내기 위해)
 */
export function parseCell(token: string): number {
  const m = CELL_RE.exec(token.trim())
  if (!m) throw new Error(`잘못된 칸 표기: "${token}"`)
  return (Number(m[1]) - 1) * 9 + Number(m[2]) - 1
}

/** 공백으로 나눈 토큰 목록 (빈 문자열·undefined 는 빈 배열) */
function tokens(text: string | undefined): string[] {
  return text ? text.trim().split(/\s+/).filter(Boolean) : []
}

/**
 * "R3C7:8 R5C2:47 R1C1" → CellMark[]
 * 숫자를 생략하면 digits 는 빈 배열.
 */
export function parseMarks(text: string | undefined): CellMark[] {
  return tokens(text).map((token) => {
    const [cell, digits = ''] = token.split(':')
    if (!/^[1-9]*$/.test(digits)) throw new Error(`잘못된 숫자 표기: "${token}"`)
    return { cell: parseCell(cell), digits: [...digits].map(Number) }
  })
}

/**
 * "r3 c7 b3 R5C5" → 해당 영역에 속한 칸 index 목록 (중복 포함: 겹침 횟수 계산용)
 * 행·열·박스 번호는 1부터.
 */
export function parseAreas(text: string | undefined): number[] {
  const cells: number[] = []
  for (const token of tokens(text)) {
    const m = /^([rcb])([1-9])$/.exec(token)
    if (!m) {
      cells.push(parseCell(token))
      continue
    }
    const n = Number(m[2]) - 1
    // 81칸 중 조건에 맞는 칸을 모은다
    for (let i = 0; i < 81; i++) {
      const hit = m[1] === 'r' ? rowOf(i) === n : m[1] === 'c' ? colOf(i) === n : boxOf(i) === n
      if (hit) cells.push(i)
    }
  }
  return cells
}

/** "R3C4-R3C6 R5C8-R5C2-R8C2" → 칸 index 경로 목록 */
export function parseLinks(text: string | undefined): number[][] {
  return tokens(text).map((token) => {
    const path = token.split('-').map(parseCell)
    if (path.length < 2) throw new Error(`연결선은 칸이 2개 이상이어야 합니다: "${token}"`)
    return path
  })
}

/** "b1 b4" → 박스 index(0~8) 목록 */
export function parseBoxes(text: string | undefined): number[] {
  return tokens(text).map((token) => {
    const m = /^b([1-9])$/.exec(token)
    if (!m) throw new Error(`잘못된 박스 표기: "${token}"`)
    return Number(m[1]) - 1
  })
}

/** 후보 칸 하나 (CandidateCells 용) */
export interface CandidateCell {
  label: string
  /** 확정된 값 (있으면 후보 대신 큰 숫자로 표시) */
  value: number | null
  /** 후보 숫자 */
  digits: number[]
  /** 강조할 후보 */
  highlight: number[]
  /** 지워지는 후보 */
  remove: number[]
}

/**
 * 후보 칸 표기 파서.
 * - "R5=3"        확정 칸
 * - "R1:126~"     후보 1·2·6, 6 은 지워짐(~)
 * - "R3:5*6*"     후보 5·6 강조(*)
 */
export function parseCandidateCells(text: string): CandidateCell[] {
  return tokens(text).map((token) => {
    const placed = /^([^=:]+)=([1-9])$/.exec(token)
    if (placed) return { label: placed[1], value: Number(placed[2]), digits: [], highlight: [], remove: [] }
    const m = /^([^=:]+):((?:[1-9][*~]?)+)$/.exec(token)
    if (!m) throw new Error(`잘못된 후보 칸 표기: "${token}"`)
    const cell: CandidateCell = { label: m[1], value: null, digits: [], highlight: [], remove: [] }
    // 숫자 뒤의 표시(* 강조, ~ 제거)를 하나씩 읽는다
    for (const [, d, flag] of m[2].matchAll(/([1-9])([*~]?)/g)) {
      const digit = Number(d)
      cell.digits.push(digit)
      if (flag === '*') cell.highlight.push(digit)
      if (flag === '~') cell.remove.push(digit)
    }
    return cell
  })
}
