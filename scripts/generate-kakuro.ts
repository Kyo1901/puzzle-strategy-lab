/**
 * 난이도별 가쿠로 문제 세트를 미리 만들어 JSON 으로 저장한다 (plan.md 14.4).
 * 시드를 1부터 차례로 쓰므로 다시 실행해도 같은 세트가 나온다.
 *
 * 실행:
 *   npm run puzzles:kakuro -- <difficulty> [개수]            → src/data/kakuro/<difficulty>.json
 *   npm run puzzles:kakuro -- <difficulty> [개수] --shard 1/4 → 시드를 4갈래로 나눈 1번째 조각 (.parts/)
 *   npm run puzzles:kakuro -- <difficulty> [개수] --merge 4   → 조각 4개를 시드 순으로 합쳐 앞 개수만 저장
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { generateKakuro, type ShapeOptions } from '../src/core/kakuro/generator'
import type { KakuroPuzzle } from '../src/core/kakuro/board'
import { DIFFICULTIES, type Difficulty } from '../src/core/types'

/** 난이도별 판 크기 (단서 행·열 포함) */
const KAKURO_SHAPES: Readonly<Record<Difficulty, ShapeOptions>> = {
  easy: { rows: 6, cols: 6, blackRatio: 0.25 },
  medium: { rows: 8, cols: 8, blackRatio: 0.25 },
  hard: { rows: 10, cols: 10, blackRatio: 0.25 },
  expert: { rows: 12, cols: 12, blackRatio: 0.25 },
}

const args = process.argv.slice(2)
const difficulty = args[0] as Difficulty
if (!DIFFICULTIES.includes(difficulty)) throw new Error(`난이도: ${DIFFICULTIES.join('|')}`)
const flag = (name: string) => {
  const i = args.indexOf(name)
  return i < 0 ? undefined : args[i + 1]
}

const DIR = new URL('../src/data/kakuro/', import.meta.url)
const PARTS = new URL('.parts/', DIR)
mkdirSync(DIR, { recursive: true })

/** 시드가 붙은 문제 (조각 합칠 때 순서용) */
type Seeded = { seed: number; puzzle: KakuroPuzzle }

const mergeCount = flag('--merge')
const count = Number(args[1] && !args[1].startsWith('--') ? args[1] : 40)
if (mergeCount) {
  const all: Seeded[] = []
  for (let i = 1; i <= Number(mergeCount); i++) all.push(...(JSON.parse(readFileSync(new URL(`${difficulty}-${i}.json`, PARTS), 'utf8')) as Seeded[]))
  all.sort((a, b) => a.seed - b.seed)
  // 조각마다 올림으로 만들었으므로 시드 순 앞에서 count 개만
  save(all.slice(0, count).map((s) => s.puzzle))
  rmSync(PARTS, { recursive: true, force: true })
} else {
  const [shard, shards] = (flag('--shard') ?? '1/1').split('/').map(Number)
  const started = Date.now()
  const found: Seeded[] = []
  const seen = new Set<string>()
  // 조각마다 shard, shard+shards, ... 시드를 쓴다 → 조각끼리 시드가 겹치지 않는다
  for (let seed = shard; found.length < Math.ceil(count / shards); seed += shards) {
    const { puzzle } = generateKakuro(difficulty, KAKURO_SHAPES[difficulty], seed, 400)
    if (!puzzle) continue
    const key = puzzle.grid.flat().join(' ')
    if (seen.has(key)) continue
    seen.add(key)
    found.push({ seed, puzzle })
    console.log(`${difficulty} #${found.length} seed=${seed} ${((Date.now() - started) / 1000).toFixed(1)}s ${puzzle.techniques.join(',')}`)
  }
  if (shards === 1) save(found.map((s) => s.puzzle))
  else {
    mkdirSync(PARTS, { recursive: true })
    writeFileSync(new URL(`${difficulty}-${shard}.json`, PARTS), JSON.stringify(found))
  }
  console.log(`${difficulty}: ${found.length}개, ${((Date.now() - started) / 1000).toFixed(1)}s`)
}

/** 최종 세트 저장 (id 는 난이도-순번) */
function save(puzzles: KakuroPuzzle[]): void {
  const out = puzzles.map((p, i) => ({ ...p, id: `${difficulty}-${String(i + 1).padStart(2, '0')}` }))
  writeFileSync(new URL(`${difficulty}.json`, DIR), JSON.stringify(out))
  console.log(`저장: src/data/kakuro/${difficulty}.json (${out.length}개)`)
}
