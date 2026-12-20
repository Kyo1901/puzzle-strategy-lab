/**
 * 마우스로 누른 버튼이 포커스를 가져가지 않게 한다 (plan.md 18.3).
 * 포커스가 남으면 이어서 친 Enter·Space 가 같은 버튼을 다시 눌러 방금 한 일을 되돌린다
 * (숫자판: 같은 숫자 = 지우기, 메모 모드: 다시 꺼짐). Tab 으로 옮긴 키보드 사용은 그대로 된다.
 * @param e 마우스 누름 이벤트
 */
export function keepFocus(e: { preventDefault(): void }): void {
  e.preventDefault()
}
