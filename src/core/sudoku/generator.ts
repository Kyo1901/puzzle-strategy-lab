import type { Difficulty } from '../types'
import { countSolutions } from './bruteSolver'
import { formatValues } from './grid'
import { harder, solveLogically } from './logicalSolver'
import { createRandom, shuffle } from './random'
import type { TechniqueId } from './techniques'

/** 생성된 퍼즐 */
export interface SudokuPuzzle {
  /** 문제 (81자, 빈칸 '.') */
  givens: string
  /** 정답 (81자) */
  solution: string
  /** 필요한 최고 기법 기준 난이도 */
  difficulty: Difficulty
  /** 논리 풀이에 사용된 기법 (사다리 순) */
  techniques: TechniqueId[]
  /** 생성 시드 (재현용) */
  seed: number
}

/** 생성 옵션 */
export interface GenerateOptions {
  /** 시드. 생략하면 무작위 */
  seed?: number
  /** 목표 난이도에 맞는 퍼즐이 나올 때까지 시도할 최대 횟수 */
  maxAttempts?: number
  /** 시간 제한(ms). 초과하면 null 반환 */
  timeLimitMs?: number
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

/** 무작위 완성판을 만든다. */
export function generateSolution(random: () => number): number[] {
  const { solution } = countSolutions(new Array<number>(81).fill(0), 1, shuffle(DIGITS, random))
  // 빈 판은 항상 해가 있으므로 null 이 될 수 없다
  return solution!
}

/**
 * 완성판에서 180° 대칭 쌍으로 칸을 지워 문제를 만든다.
 * 칸을 지울 때마다 ① 해가 하나뿐인지 ② 목표 난이도 이하 기법으로 풀리는지 확인하고,
 * 둘 중 하나라도 깨지면 그 칸은 남긴다.
 * → 결과 퍼즐은 항상 유일해 + 목표 난이도 이하 기법으로 풀 수 있다.
 */
export function carvePuzzle(solution: readonly number[], target: Difficulty, random: () => number): number[] {
  const puzzle = [...solution]
  // 0~40 칸과 대칭 칸(80-i)을 짝으로 지운다 (40 은 중앙 단독)
  for (const i of shuffle(Array.from({ length: 41 }, (_, k) => k), random)) {
    const j = 80 - i
    const backup = [puzzle[i], puzzle[j]]
    puzzle[i] = 0
    puzzle[j] = 0
    const unique = countSolutions(puzzle, 2).count === 1
    const logical = unique && solveLogically(puzzle, target).solved
    if (!logical) {
      puzzle[i] = backup[0]
      puzzle[j] = backup[1]
    }
  }
  return puzzle
}

/**
 * 목표 난이도의 퍼즐을 만든다.
 * 지우기 단계에서 목표보다 쉬운 퍼즐이 나오면 새 완성판으로 다시 시도한다.
 * @returns 퍼즐. 시도 횟수·시간 제한 안에 못 만들면 null
 */
export function generatePuzzle(target: Difficulty, options: GenerateOptions = {}): SudokuPuzzle | null {
  const seed = options.seed ?? Math.floor(Math.random() * 2 ** 31)
  const maxAttempts = options.maxAttempts ?? 50
  const deadline = options.timeLimitMs ? Date.now() + options.timeLimitMs : Infinity
  const random = createRandom(seed)

  for (let attempt = 0; attempt < maxAttempts && Date.now() < deadline; attempt++) {
    const solution = generateSolution(random)
    const puzzle = carvePuzzle(solution, target, random)
    const result = solveLogically(puzzle)
    // carvePuzzle 이 목표 이하를 보장하므로, 목표보다 쉬운 경우만 거른다
    if (!result.solved || !result.difficulty || harder(target, result.difficulty)) continue
    return {
      givens: formatValues(puzzle),
      solution: formatValues(solution),
      difficulty: result.difficulty,
      techniques: result.techniques,
      seed,
    }
  }
  return null
}

/**
 * 이미 있는 퍼즐 문자열의 난이도를 판정한다.
 * @returns 유일해가 아니면 'invalid', 구현 기법으로 못 풀면 'unsolvable'
 */
export function gradePuzzle(values: readonly number[]): Difficulty | 'invalid' | 'unsolvable' {
  if (countSolutions(values, 2).count !== 1) return 'invalid'
  const result = solveLogically(values)
  return result.solved && result.difficulty ? result.difficulty : 'unsolvable'
}
