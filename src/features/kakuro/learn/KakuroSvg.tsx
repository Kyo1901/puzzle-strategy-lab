import { bit } from '../../../core/kakuro/combos'
import type { Board } from '../../../core/kakuro/board'
import styles from './KakuroLearn.module.css'

/** 칸 크기·여백 (SVG 단위) */
const S = 44
const P = 22

export interface KakuroSvgProps {
  board: Board
  /** 보일 행·열 범위 (없으면 전체) */
  r?: [number, number]
  c?: [number, number]
  values: readonly number[]
  /** 후보를 보일 칸 → 마스크 (값이 없는 칸만 의미) */
  cands: ReadonlyMap<number, number>
  /** 강조할 런의 칸 (단서 칸 포함) */
  hi?: ReadonlySet<number>
  /** 영역 합의 영역 */
  region?: ReadonlySet<number>
  place?: ReadonlyMap<number, number>
  /** 제거 (칸 → 마스크) */
  elim?: ReadonlyMap<number, number>
  label: string
}

const EMPTY = new Set<number>()
const NONE = new Map<number, number>()

/**
 * 가쿠로 판 SVG (학습 문서·재생기 공용). 가이드 아티팩트와 같은 표기:
 * 강조 런 = 옅은 포인트색, 확정 = 채운 원, 제거 = 빨간 칸, 영역 = 회색.
 */
export function KakuroSvg(p: KakuroSvgProps) {
  const { board } = p
  const r = p.r ?? [0, board.rows - 1]
  const c = p.c ?? [0, board.cols - 1]
  const hi = p.hi ?? EMPTY
  const region = p.region ?? EMPTY
  const place = p.place ?? NONE
  const elim = p.elim ?? NONE
  const nr = r[1] - r[0] + 1
  const nc = c[1] - c[0] + 1
  const cells: React.ReactNode[] = []
  for (let row = r[0]; row <= r[1]; row++)
    for (let col = c[0]; col <= c[1]; col++) {
      const i = row * board.cols + col
      const x = P + (col - c[0]) * S
      const y = P + (row - r[0]) * S
      if (!board.white[i]) {
        const [down, across] = board.clues[i]
        cells.push(
          <g key={i}>
            <rect className={hi.has(i) ? styles.blockOn : styles.block} x={x} y={y} width={S} height={S} />
            {(down > 0 || across > 0) && <line className={styles.diag} x1={x} y1={y} x2={x + S} y2={y + S} />}
            {down > 0 && (
              <text className={styles.clue} x={x + 12} y={y + S - 11}>
                {down}
              </text>
            )}
            {across > 0 && (
              <text className={styles.clue} x={x + S - 12} y={y + 13}>
                {across}
              </text>
            )}
          </g>,
        )
        continue
      }
      const fill = region.has(i) ? styles.region : hi.has(i) ? styles.hi : styles.white
      const placed = place.get(i)
      const gone = elim.get(i) ?? 0
      cells.push(
        <g key={i}>
          <rect className={fill} x={x} y={y} width={S} height={S} />
          {placed ? (
            <>
              <circle className={styles.placeDot} cx={x + S / 2} cy={y + S / 2} r={16} />
              <text className={`${styles.value} ${styles.valueOn}`} x={x + S / 2} y={y + S / 2}>
                {placed}
              </text>
            </>
          ) : p.values[i] ? (
            <text className={styles.value} x={x + S / 2} y={y + S / 2}>
              {p.values[i]}
            </text>
          ) : (
            [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
              const mask = p.cands.get(i) ?? 0
              if (!(mask & bit(d))) return null
              const cx = x + 8 + ((d - 1) % 3) * 14
              const cy = y + 8 + Math.floor((d - 1) / 3) * 14
              const out = (gone & bit(d)) !== 0
              return (
                <g key={d}>
                  {out && <rect className={styles.elimBox} x={cx - 6} y={cy - 6} width={12} height={12} rx={2} />}
                  <text className={out ? `${styles.mini} ${styles.miniOut}` : styles.mini} x={cx} y={cy}>
                    {d}
                  </text>
                </g>
              )
            })
          )}
        </g>,
      )
    }
  const axis: React.ReactNode[] = []
  for (let col = c[0]; col <= c[1]; col++)
    axis.push(
      <text key={`c${col}`} className={styles.axis} x={P + (col - c[0]) * S + S / 2} y={11}>
        {col + 1}
      </text>,
    )
  for (let row = r[0]; row <= r[1]; row++)
    axis.push(
      <text key={`r${row}`} className={styles.axis} x={10} y={P + (row - r[0]) * S + S / 2}>
        {row + 1}
      </text>,
    )
  const W = P + nc * S + 2
  const H = P + nr * S + 2
  return (
    <svg className={styles.svg} viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: Math.min(560, W * 1.15) }} role="img" aria-label={p.label}>
      {cells}
      {axis}
      <rect className={styles.frame} x={P} y={P} width={nc * S} height={nr * S} />
    </svg>
  )
}
