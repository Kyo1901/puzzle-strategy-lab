/**
 * 학습용 스도쿠 판 SVG 좌표계 (ExampleBoard·SolveReplay 공용).
 */
import { colOf, rowOf } from '../../../core/sudoku/grid'

/** 칸 한 변 길이 */
export const SIZE = 40
/** 왼쪽·위쪽 여백 (축 번호 자리) */
export const PAD = 26
/** viewBox 한 변 */
export const VIEW = PAD + SIZE * 9 + 6

/** 칸 중심 좌표 */
export const center = (cell: number) => ({ x: PAD + colOf(cell) * SIZE + SIZE / 2, y: PAD + rowOf(cell) * SIZE + SIZE / 2 })
