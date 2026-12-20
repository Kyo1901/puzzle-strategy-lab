import { useEffect, useRef } from 'react'
import { keepFocus } from './keepFocus'

/** 길게 누르기로 인정하는 시간 (ms). 일반적인 모바일 길게 누르기 기준 400~500ms */
export const LONG_PRESS_MS = 450

/**
 * 버튼 여러 개가 함께 쓰는 길게 누르기/짧게 누르기 핸들러.
 * 길게 누르기가 발동하면 뒤따르는 click 을 무시하고, 길게 누를 때 뜨는 문맥 메뉴를 막는다.
 * 키보드(Enter·Space)로 누른 click 은 항상 짧게 누르기로 처리한다.
 *
 * @param onLong 길게 눌렀을 때 (키 = 버튼 식별값)
 * @param onShort 짧게 눌렀을 때
 * @param delay 길게 누르기 인정 시간
 * @returns 키를 받아 버튼에 펼칠 이벤트 핸들러를 돌려주는 함수
 */
export function useLongPress<K>(onLong: (key: K) => void, onShort: (key: K) => void, delay = LONG_PRESS_MS) {
  const timer = useRef<number | null>(null)
  const fired = useRef(false)

  const clear = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }
  useEffect(() => clear, [])

  return (key: K) => ({
    onPointerDown(e: React.PointerEvent) {
      if (e.button !== 0) return
      fired.current = false
      clear()
      timer.current = window.setTimeout(() => {
        timer.current = null
        fired.current = true
        onLong(key)
        navigator.vibrate?.(15) // 지원하는 휴대폰에서 짧은 진동으로 고정을 알림
      }, delay)
    },
    // 마우스로 누를 때 포커스를 옮기지 않는다 (이어서 친 Enter·Space 가 같은 버튼을 다시 누르지 않도록)
    onMouseDown: keepFocus,
    onPointerUp: clear,
    onPointerLeave: clear,
    onPointerCancel: clear,
    onClick(e: React.MouseEvent) {
      // detail 0 = 키보드로 누른 click → 길게 누르기와 무관
      if (fired.current && e.detail !== 0) {
        fired.current = false
        return
      }
      fired.current = false
      onShort(key)
    },
    onContextMenu(e: React.MouseEvent) {
      e.preventDefault()
    },
  })
}
