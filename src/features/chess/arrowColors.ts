import type { ArrowColor } from '../../core/chess/notation'

/** 화살표 색 (보드 위에 그리므로 토큰 대신 고정색, 다크/라이트 모두 대비 확인) */
export const ARROW_COLORS: Record<ArrowColor, string> = {
  g: '#16a34a',
  b: '#2563eb',
  r: '#dc2626',
}

/** 화살표 색 범례 문구 */
export const ARROW_LABELS: Record<ArrowColor, string> = {
  g: '내 공격·계획',
  b: '상대 쪽',
  r: '체크·위협',
}
