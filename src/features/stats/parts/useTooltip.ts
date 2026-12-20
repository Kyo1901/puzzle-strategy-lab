import { useCallback, useState, type ReactNode } from 'react'

/** 툴팁 상태: 컨테이너 기준 위치(CSS 길이, 예: "120px" · "35%")와 내용 */
export interface TipState {
  left: string
  top: string
  content: ReactNode
}

/**
 * 마우스·키보드 공용 툴팁 훅. 컨테이너(position: relative) 안의 대상 요소 위쪽 가운데에 띄운다.
 * 툴팁은 보조 수단이다 — 같은 값은 항상 막대 옆 숫자나 표 보기로도 읽을 수 있다.
 */
export function useTooltip() {
  const [tip, setTip] = useState<TipState | null>(null)

  /** 대상 요소 위에 내용 표시 */
  const showAt = useCallback((target: Element, content: ReactNode) => {
    const box = target.getBoundingClientRect()
    const host = (target.closest('[data-tip-host]') ?? target.parentElement)!.getBoundingClientRect()
    setTip({ left: `${box.left - host.left + box.width / 2}px`, top: `${box.top - host.top}px`, content })
  }, [])

  const hide = useCallback(() => setTip(null), [])
  return { tip, setTip, showAt, hide }
}
