import { useParams, useSearchParams } from 'react-router'
import { findGame } from '../core/games'
import { TECHNIQUE_BY_ID, type TechniqueId } from '../core/sudoku/techniques'
import { DIFFICULTIES, type Difficulty } from '../core/types'
import { SudokuPlay } from '../features/sudoku/SudokuPlay'
import { ChessPlayPage } from './ChessPlayPage'
import { ComingSoon } from './ComingSoon'
import { NotFoundPage } from './NotFoundPage'

/** 문자열이 유효한 난이도인지 확인하는 타입 가드 */
function isDifficulty(value: string | undefined): value is Difficulty {
  return DIFFICULTIES.includes(value as Difficulty)
}

/** 문자열이 구현된 스도쿠 기법 id 인지 확인하는 타입 가드 */
function isTechnique(value: string | null): value is TechniqueId {
  return value !== null && Object.hasOwn(TECHNIQUE_BY_ID, value)
}

/**
 * 풀이 페이지: 게임별 풀이 화면으로 분기.
 * 쿼리 `?technique=xWing` 은 그 기법이 필요한 퍼즐, `?example=id` 는 이름 붙은 예제 퍼즐로 시작한다.
 */
export function PlayPage() {
  const { gameId, difficulty } = useParams()
  const [search] = useSearchParams()
  const game = findGame(gameId)
  if (!game || !isDifficulty(difficulty)) return <NotFoundPage />
  if (game.id === 'sudoku') {
    const technique = search.get('technique')
    const source = {
      technique: isTechnique(technique) ? technique : undefined,
      example: search.get('example') ?? undefined,
    }
    return <SudokuPlay difficulty={difficulty} source={source} />
  }
  if (game.id === 'chess') return <ChessPlayPage difficulty={difficulty} />
  return <ComingSoon title={`${game.name} · ${difficulty}`} phase={game.phase} />
}
