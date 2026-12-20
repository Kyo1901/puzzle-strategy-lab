import type { CSSProperties } from 'react'
import type { GameId } from './types'

/**
 * 게임별 표시 색을 CSS 변수 `--game` 으로 넘기는 인라인 스타일 (plan.md 16.2).
 * 실제 색은 스킨 토큰 `--game-<id>` 가 정한다 (숫자 타일만 게임마다 다름).
 * @param id 게임 id
 */
export function gameColor(id: GameId): CSSProperties {
  return { '--game': `var(--game-${id})` } as CSSProperties
}
