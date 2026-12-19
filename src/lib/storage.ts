/**
 * IndexedDB 저장소 래퍼 (idb-keyval 기반).
 * 키 이름 규칙과 직렬화 방식을 한 곳에 모아, 게임 코드가 저장 방식에 의존하지 않게 한다.
 */
import { clear, createStore, del, entries, get, keys, set, setMany, type UseStore } from 'idb-keyval'
import type { Difficulty, GameId } from '../core/types'

/** 완료한 풀이 1건의 기록 */
export interface SolveRecord {
  game: GameId
  difficulty: Difficulty
  /** 풀이 소요 시간(ms) */
  durationMs: number
  /** 사용한 힌트 수 */
  hintsUsed: number
  /** 완료 시각 (epoch ms) */
  finishedAt: number
  /**
   * 이 문제를 논리로 풀 때 필요한 기법 id (스도쿠: puzzle.techniques 복사).
   * Phase 4 이전 기록에는 없다.
   */
  techniques?: string[]
}

const DB_NAME = 'puzzle-strategy-lab'

let store: UseStore | undefined

/** DB 연결을 지연 생성한다(테스트·SSR 환경에서 import 만으로 IndexedDB 에 접근하지 않도록). */
function getStore(): UseStore {
  store ??= createStore(DB_NAME, 'kv')
  return store
}

/** 진행 중인 판 저장 키 */
const progressKey = (game: GameId) => `progress:${game}`
/** 기록 키 접두사. 뒤에 완료 시각을 붙여 정렬 가능하게 한다. */
const RECORD_PREFIX = 'record:'

/**
 * 진행 중인 판을 저장한다. 게임당 1개만 유지한다.
 * @param game 게임 id
 * @param state 직렬화 가능한 진행 상태
 */
export function saveProgress<S>(game: GameId, state: S): Promise<void> {
  return set(progressKey(game), state, getStore())
}

/**
 * 진행 중인 판을 불러온다.
 * @returns 저장된 상태, 없으면 undefined
 */
export function loadProgress<S>(game: GameId): Promise<S | undefined> {
  return get<S>(progressKey(game), getStore())
}

/** 진행 중인 판을 삭제한다(완료·포기 시). */
export function clearProgress(game: GameId): Promise<void> {
  return del(progressKey(game), getStore())
}

/**
 * 완료 기록을 추가한다.
 * @param record 풀이 기록
 */
export function addRecord(record: SolveRecord): Promise<void> {
  // 같은 ms 에 2건이 저장될 가능성에 대비해 난수 접미사를 붙인다.
  const key = `${RECORD_PREFIX}${record.finishedAt}:${Math.random().toString(36).slice(2, 8)}`
  return set(key, record, getStore())
}

/**
 * 기록을 조회한다.
 * @param game 지정하면 해당 게임 기록만 반환
 * @returns 완료 시각 오름차순 기록 목록
 */
export async function listRecords(game?: GameId): Promise<SolveRecord[]> {
  const s = getStore()
  const recordKeys = (await keys<string>(s)).filter((k) => k.startsWith(RECORD_PREFIX))
  const records = await Promise.all(recordKeys.map((k) => get<SolveRecord>(k, s)))
  return records
    .filter((r): r is SolveRecord => r !== undefined && (game === undefined || r.game === game))
    .sort((a, b) => a.finishedAt - b.finishedAt)
}

/**
 * 이름 붙은 값을 저장한다 (게임별 통계처럼 키 하나에 묶어 두는 데이터).
 * @param key 저장 키 (예: chess:puzzle-stats)
 * @param value 직렬화 가능한 값
 */
export function saveValue<V>(key: string, value: V): Promise<void> {
  return set(`value:${key}`, value, getStore())
}

/**
 * 이름 붙은 값을 불러온다.
 * @returns 저장된 값, 없으면 undefined
 */
export function loadValue<V>(key: string): Promise<V | undefined> {
  return get<V>(`value:${key}`, getStore())
}

/** 백업 파일 형식 식별자 */
export const BACKUP_FORMAT = 'puzzle-strategy-lab-backup'
/** 백업 파일 형식 버전 */
export const BACKUP_VERSION = 1

/** 기록 백업 (JSON 파일 내용) */
export interface Backup {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  /** 내보낸 시각 (epoch ms) */
  exportedAt: number
  /** 저장소의 [키, 값] 전체 (진행 중인 판·기록·통계) */
  entries: [string, unknown][]
}

/**
 * 저장소 전체를 백업 객체로 내보낸다.
 * @param now 내보낸 시각 (테스트 고정용)
 */
export async function exportAll(now = Date.now()): Promise<Backup> {
  const all = await entries<string, unknown>(getStore())
  // 키 순서를 고정해 같은 데이터면 같은 파일이 나오게 한다
  all.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now, entries: all }
}

/**
 * 값이 올바른 백업인지 검사한다 (가져오기 전 검증).
 * 알려진 키 접두사(progress:, record:, value:)만 허용해 엉뚱한 파일로 저장소가 오염되지 않게 한다.
 */
export function isBackup(value: unknown): value is Backup {
  if (typeof value !== 'object' || value === null) return false
  const b = value as Partial<Backup>
  return (
    b.format === BACKUP_FORMAT &&
    b.version === BACKUP_VERSION &&
    typeof b.exportedAt === 'number' &&
    Array.isArray(b.entries) &&
    b.entries.every(
      (e) => Array.isArray(e) && e.length === 2 && typeof e[0] === 'string' && /^(progress|record|value):/.test(e[0]),
    )
  )
}

/**
 * 백업으로 저장소를 **교체**한다 (병합하지 않음: 기존 기록은 모두 지워진다).
 * @param backup {@link isBackup} 으로 검증한 백업
 */
export async function importAll(backup: Backup): Promise<void> {
  const s = getStore()
  await clear(s)
  await setMany(backup.entries, s)
}

/** 저장소의 기록·진행 상태를 모두 지운다 (되돌릴 수 없음). */
export function clearAll(): Promise<void> {
  return clear(getStore())
}
