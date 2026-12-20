/**
 * 학습용 스도쿠 판의 공용 SVG 조각 (ExampleBoard·SolveReplay).
 */
import { PAD, SIZE } from './boardGeometry'
import styles from './Learn.module.css'

/** 칸 선(얇게)과 박스 선(굵게) */
export function GridLines() {
  const lines = []
  for (let i = 0; i <= 9; i++) {
    const p = PAD + i * SIZE
    const cls = i % 3 === 0 ? styles.gridBold : styles.gridThin
    lines.push(<line key={`v${i}`} className={cls} x1={p} y1={PAD} x2={p} y2={PAD + SIZE * 9} />)
    lines.push(<line key={`h${i}`} className={cls} x1={PAD} y1={p} x2={PAD + SIZE * 9} y2={p} />)
  }
  return <g>{lines}</g>
}

/** 위쪽 열 번호, 왼쪽 행 번호 */
export function Axis() {
  return (
    <g className={styles.axis}>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <text x={PAD + i * SIZE + SIZE / 2} y={15}>
            {i + 1}
          </text>
          <text x={13} y={PAD + i * SIZE + SIZE / 2}>
            {i + 1}
          </text>
        </g>
      ))}
    </g>
  )
}
