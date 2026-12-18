/**
 * Lichess 퍼즐 DB(CSV)에서 트레이너용 문제를 골라 테마별 JSON 으로 저장한다 (plan.md 11.5).
 * 압축 해제는 바깥에서 하고 CSV 를 표준 입력으로 받는다.
 *
 * 실행 (GitHub Actions: .github/workflows/extract-puzzles.yml):
 *   curl -sL https://database.lichess.org/lichess_db_puzzle.csv.zst | zstd -dc | npm run puzzles:extract
 * 출력: src/data/chess-puzzles/{theme}.json
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { parseCsvLine, PuzzleSelector, THEME_IDS } from '../src/core/chess/puzzleData'

const OUT_DIR = new URL('../src/data/chess-puzzles/', import.meta.url)
const selector = new PuzzleSelector()
let lines = 0

for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  const puzzle = parseCsvLine(line)
  if (puzzle) selector.add(puzzle)
  if (++lines % 500_000 === 0) console.error(`${lines.toLocaleString()}줄 처리`)
}

mkdirSync(OUT_DIR, { recursive: true })
const result = selector.result()
for (const theme of THEME_IDS) {
  const file = result[theme]
  // 한 줄에 문제 하나: diff 가 읽기 쉽고 파일도 작다
  const body = Object.entries(file)
    .map(([d, rows]) => (rows.length ? `  "${d}": [\n${rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]` : `  "${d}": []`))
    .join(',\n')
  writeFileSync(new URL(`${theme}.json`, OUT_DIR), `{\n${body}\n}\n`)
  const counts = Object.values(file).map((rows) => rows.length).join('/')
  console.error(`${theme}: ${counts}`)
}
console.error(`완료: ${lines.toLocaleString()}줄`)
