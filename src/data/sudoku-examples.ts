/**
 * 학습 문서의 "따라 풀기" 예제 퍼즐.
 * 사용자 가이드 13장 "실제 풀이 기록" 의 익스트림 Level 1 시작 판(주어진 숫자 23개)이다.
 * 정답·사용 기법은 불러올 때 엔진으로 계산한다(유일해·expert 등급 확인: tests/sudoku/learn.test.tsx).
 */
export interface ExamplePuzzle {
  /** 표시 이름 */
  title: string
  /** 81자, 빈칸 '.' */
  givens: string
}

export const EXAMPLE_PUZZLES: Readonly<Record<string, ExamplePuzzle>> = {
  'guide-extreme-1': {
    title: '가이드 익스트림 Level 1',
    givens: '5..........6.4..9.2....914...5.6.9...6.3.8.7.....1.8...84.......9..2.7..........4',
  },
}
