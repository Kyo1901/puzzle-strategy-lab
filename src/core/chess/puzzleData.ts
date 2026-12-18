/**
 * Lichess 퍼즐 DB(CC0) 추출·표현 (plan.md 11.5).
 * CSV 열: PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
 * - FEN 은 상대가 첫 수를 두기 **전** 위치, Moves 의 첫 수는 상대 수 (UCI 표기)
 * - 사이트에는 테마별 JSON 으로 나눠 담고, 트레이너가 테마를 고를 때 지연 로드한다
 */
import type { Difficulty } from '../types'

/** 트레이너에서 다루는 테마 (Lichess 테마 키 → 한글 이름, 학습 문서 slug) */
export const PUZZLE_THEMES = {
  mateIn1: { name: '1수 메이트', doc: 'mates' },
  mateIn2: { name: '2수 메이트', doc: 'mates' },
  backRankMate: { name: '백랭크 메이트', doc: 'mates' },
  smotheredMate: { name: '스머더드 메이트', doc: 'mates' },
  anastasiaMate: { name: '아나스타시아 메이트', doc: 'mates' },
  arabianMate: { name: '아라비안 메이트', doc: 'mates' },
  fork: { name: '포크', doc: 'tactics' },
  pin: { name: '핀', doc: 'pins' },
  skewer: { name: '스큐어', doc: 'pins' },
  discoveredAttack: { name: '디스커버드 어택', doc: 'pins' },
  doubleCheck: { name: '더블 체크', doc: 'pins' },
  hangingPiece: { name: '떠 있는 기물', doc: 'tactics' },
  deflection: { name: '끌어내기', doc: 'motifs' },
  attraction: { name: '유인', doc: 'motifs' },
  interference: { name: '개입', doc: 'motifs' },
  intermezzo: { name: '중간 수', doc: 'motifs' },
  xRayAttack: { name: 'X-레이', doc: 'motifs' },
  trappedPiece: { name: '갇힌 기물', doc: 'motifs' },
  pawnEndgame: { name: '폰 엔드게임', doc: 'endgame' },
  rookEndgame: { name: '룩 엔드게임', doc: 'endgame' },
} as const satisfies Record<string, { name: string; doc: string }>

export type PuzzleTheme = keyof typeof PUZZLE_THEMES

/** 테마 목록 (표시 순서) */
export const THEME_IDS = Object.keys(PUZZLE_THEMES) as PuzzleTheme[]

/** 난이도 = 레이팅 구간 [하한, 상한) */
export const RATING_BANDS: Record<Difficulty, readonly [number, number]> = {
  easy: [0, 1200],
  medium: [1200, 1600],
  hard: [1600, 2000],
  expert: [2000, 10_000],
}

/** 품질 필터 기준 */
export const QUALITY = { minPopularity: 80, minPlays: 1000, maxDeviation: 80 } as const

/** 테마·구간마다 담을 문제 수 */
export const PER_BUCKET = 30

/** 사이트에 담는 퍼즐 1개: [id, fen, moves(UCI, 공백 구분), rating] */
export type PuzzleRow = [id: string, fen: string, moves: string, rating: number]

/** 테마 파일 내용: 난이도별 퍼즐 목록 */
export type ThemeFile = Record<Difficulty, PuzzleRow[]>

/** CSV 한 줄을 읽은 결과 */
export interface LichessPuzzle {
  id: string
  fen: string
  moves: string
  rating: number
  deviation: number
  popularity: number
  plays: number
  themes: string[]
}

/**
 * CSV 한 줄을 읽는다 (Lichess CSV 는 따옴표·쉼표 포함 필드가 없다).
 * @returns 열 수가 맞지 않거나 머리글이면 undefined
 */
export function parseCsvLine(line: string): LichessPuzzle | undefined {
  const cols = line.split(',')
  if (cols.length < 8 || cols[0] === 'PuzzleId') return undefined
  const [id, fen, moves, rating, deviation, popularity, plays, themes] = cols
  return {
    id,
    fen,
    moves,
    rating: Number(rating),
    deviation: Number(deviation),
    popularity: Number(popularity),
    plays: Number(plays),
    themes: themes.split(' ').filter(Boolean),
  }
}

/** 품질 필터 통과 여부 */
export function passesQuality(p: LichessPuzzle): boolean {
  return p.popularity >= QUALITY.minPopularity && p.plays >= QUALITY.minPlays && p.deviation <= QUALITY.maxDeviation
}

/** 레이팅 → 난이도 */
export function difficultyOf(rating: number): Difficulty {
  return (Object.keys(RATING_BANDS) as Difficulty[]).find((d) => rating < RATING_BANDS[d][1]) ?? 'expert'
}

/**
 * 테마×난이도 칸마다 점수 상위 N개를 유지하는 선별기.
 * 점수 = 인기도 → 플레이 수 순. 같은 입력이면 항상 같은 결과(재현 가능).
 */
export class PuzzleSelector {
  private readonly buckets = new Map<string, LichessPuzzle[]>()
  private readonly perBucket: number

  /** @param perBucket 칸마다 담을 문제 수 */
  constructor(perBucket = PER_BUCKET) {
    this.perBucket = perBucket
  }

  /** 한 문제를 넣어 본다 (테마가 여러 개면 해당 칸 모두에 후보로) */
  add(p: LichessPuzzle): void {
    if (!passesQuality(p)) return
    const difficulty = difficultyOf(p.rating)
    for (const theme of p.themes) {
      if (!Object.hasOwn(PUZZLE_THEMES, theme)) continue
      const key = `${theme}/${difficulty}`
      const list = this.buckets.get(key) ?? []
      // 정렬 상태를 유지하며 삽입 (칸당 30개라 선형 삽입으로 충분)
      let i = list.findIndex((q) => better(p, q))
      if (i === -1) i = list.length
      if (i >= this.perBucket) continue
      list.splice(i, 0, p)
      if (list.length > this.perBucket) list.pop()
      this.buckets.set(key, list)
    }
  }

  /** 테마별 파일 내용 (레이팅 오름차순) */
  result(): Record<PuzzleTheme, ThemeFile> {
    const out = {} as Record<PuzzleTheme, ThemeFile>
    for (const theme of THEME_IDS) {
      const file = {} as ThemeFile
      for (const d of Object.keys(RATING_BANDS) as Difficulty[]) {
        file[d] = (this.buckets.get(`${theme}/${d}`) ?? [])
          .toSorted((a, b) => a.rating - b.rating || a.id.localeCompare(b.id))
          .map((p): PuzzleRow => [p.id, p.fen, p.moves, p.rating])
      }
      out[theme] = file
    }
    return out
  }
}

/** a 가 b 보다 먼저 담길 문제인가 */
function better(a: LichessPuzzle, b: LichessPuzzle): boolean {
  if (a.popularity !== b.popularity) return a.popularity > b.popularity
  if (a.plays !== b.plays) return a.plays > b.plays
  return a.id < b.id
}
