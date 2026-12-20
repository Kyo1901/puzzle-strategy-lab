/**
 * 대시보드 데이터 읽기와 백업 파일 입출력 (plan.md 12.6).
 * 저장 형식은 각 기능 모듈이 소유하고, 여기서는 한 번에 모아 읽기만 한다.
 */
import { exportAll, isBackup, listRecords, type Backup, type SolveRecord } from '../../lib/storage'
import { loadGameResults, type GameResult } from '../chess/play/gameResults'
import { loadPuzzleLog, loadPuzzleStats, type PuzzleAttempt, type PuzzleStats } from '../chess/puzzles/puzzleStats'

/** 대시보드가 쓰는 기록 전체 */
export interface DashboardData {
  sudoku: SolveRecord[]
  kakuro: SolveRecord[]
  puzzleStats: PuzzleStats
  puzzleLog: PuzzleAttempt[]
  games: GameResult[]
}

/** 모든 출처를 병렬로 읽는다 */
export async function loadDashboardData(): Promise<DashboardData> {
  const [sudoku, kakuro, puzzleStats, puzzleLog, games] = await Promise.all([
    listRecords('sudoku'),
    listRecords('kakuro'),
    loadPuzzleStats(),
    loadPuzzleLog(),
    loadGameResults(),
  ])
  return { sudoku, kakuro, puzzleStats, puzzleLog, games }
}

/** 기록이 하나라도 있는가 */
export function hasAnyData(data: DashboardData): boolean {
  return data.sudoku.length > 0 || data.kakuro.length > 0 || data.puzzleLog.length > 0 || Object.keys(data.puzzleStats).length > 0 || data.games.length > 0
}

/** 백업 파일 이름 (예: puzzle-strategy-lab-2026-12-19.json) */
export function backupFileName(now: number): string {
  return `puzzle-strategy-lab-${new Date(now).toISOString().slice(0, 10)}.json`
}

/** 저장소 전체를 JSON 파일로 내려받게 한다 */
export async function downloadBackup(): Promise<void> {
  const backup = await exportAll()
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = backupFileName(backup.exportedAt)
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * 백업 파일 내용을 읽어 검증한다.
 * @param text 파일 내용
 * @returns 올바른 백업, 아니면 오류 문구
 */
export function parseBackup(text: string): Backup | string {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return 'JSON 파일이 아닙니다.'
  }
  return isBackup(value) ? value : '이 사이트에서 내보낸 기록 파일이 아닙니다.'
}
