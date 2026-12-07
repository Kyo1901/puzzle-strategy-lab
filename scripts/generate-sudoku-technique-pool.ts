/**
 * 드물게 나오는 기법(소드피시·쿼드·히든 트리플)이 꼭 필요한 퍼즐을 따로 모은다.
 * 난이도별 사전 풀(sudoku-pool.json)에는 이런 퍼즐이 거의 없어서,
 * 학습 문서의 "이 기법이 필요한 문제 풀기" 버튼이 해당 기법을 연습할 수 있도록 보충한다.
 *
 * 실행: npm run pool:sudoku-techniques
 * 출력: src/data/sudoku-technique-pool.json
 */
import { writeFileSync } from 'node:fs'
import { generatePuzzle, type SudokuPuzzle } from '../src/core/sudoku/generator'
import type { TechniqueId } from '../src/core/sudoku/techniques'

/** 기법별 목표 개수 */
const TARGET: Partial<Record<TechniqueId, number>> = { swordfish: 10, nakedQuad: 3, hiddenTriple: 5, hiddenQuad: 1 }
/** 시드 범위 (난이도별 풀의 시드와 겹치지 않게 100000부터) */
const FIRST_SEED = 100_000
const LAST_SEED = 125_000
const OUT = new URL('../src/data/sudoku-technique-pool.json', import.meta.url)

const found: SudokuPuzzle[] = []
const count = (t: TechniqueId) => found.filter((p) => p.techniques.includes(t)).length
const done = () => Object.entries(TARGET).every(([t, n]) => count(t as TechniqueId) >= n!)
const started = Date.now()

for (let seed = FIRST_SEED; seed < LAST_SEED && !done(); seed++) {
  // 드문 기법은 hard(쿼드·트리플)·expert(소드피시) 목표로 깎을 때만 나온다
  for (const difficulty of ['hard', 'expert'] as const) {
    const puzzle = generatePuzzle(difficulty, { seed, maxAttempts: 1 })
    if (!puzzle) continue
    // 아직 목표 개수를 못 채운 드문 기법이 들어 있는 퍼즐만 담는다
    const useful = puzzle.techniques.some((t) => TARGET[t] !== undefined && count(t) < TARGET[t]!)
    if (!useful) continue
    found.push(puzzle)
    // 오래 걸리므로 찾을 때마다 저장(중간에 멈춰도 결과 보존)
    writeFileSync(OUT, JSON.stringify(found))
  }
}

writeFileSync(OUT, JSON.stringify(found))
const summary = Object.keys(TARGET).map((t) => `${t} ${count(t as TechniqueId)}`)
console.log(`${found.length}개 (${summary.join(', ')}), ${((Date.now() - started) / 1000).toFixed(1)}s`)
