import type { TipState } from './useTooltip'
import styles from '../Stats.module.css'

/**
 * 툴팁 상자. aria-live 로 키보드 이동 때 내용을 읽어 준다.
 * @param props.tip 상태 (null 이면 숨김, 영역은 유지해 live region 이 사라지지 않게 함)
 */
export function Tooltip({ tip }: { tip: TipState | null }) {
  return (
    <div className={styles.tooltip} role="status" aria-live="polite" hidden={!tip} style={tip ? { left: tip.left, top: tip.top } : undefined}>
      {tip?.content}
    </div>
  )
}
