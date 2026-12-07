/**
 * 난이도별 스도쿠 퍼즐 풀을 미리 만들어 JSON 으로 저장한다.
 * 실시간 생성이 제한 시간 안에 실패할 때(주로 hard·expert) 이 풀에서 꺼내 쓴다.
 *
 * 실행: npm run pool:sudoku [-- 개수]
 * 출력: src/data/sudoku-pool.json
 */
import { writeFileSync } from 'node:fs'
import { generatePuzzle, type SudokuPuzzle } from '../src/core/sudoku/generator'
import { DIFFICULTIES, type Difficulty } from '../src/core/types'

const COUNT = Number(process.argv[2] ?? 200)
const OUT = new URL('../src/data/sudoku-pool.json', import.meta.url)

const pool: Record<Difficulty, SudokuPuzzle[]> = { easy: [], medium: [], hard: [], expert: [] }
const seen = new Set<string>()

for (const difficulty of DIFFICULTIES) {
  const started = Date.now()
  let seed = 1
  while (pool[difficulty].length < COUNT) {
    // 시드를 1부터 차례로 써서 다시 실행해도 같은 풀이 나오게 한다
    const puzzle = generatePuzzle(difficulty, { seed: seed++, maxAttempts: 5000 })
    if (!puzzle || seen.has(puzzle.givens)) continue
    seen.add(puzzle.givens)
    pool[difficulty].push(puzzle)
  }
  console.log(`${difficulty}: ${COUNT}개, ${((Date.now() - started) / 1000).toFixed(1)}s`)
}

writeFileSync(OUT, JSON.stringify(pool))
console.log(`저장: ${OUT.pathname}`)
