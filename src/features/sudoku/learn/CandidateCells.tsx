import { useMemo, useState, type ReactNode } from 'react'
import styles from './Learn.module.css'
import { parseCandidateCells, type CandidateCell } from './notation'

/** 후보 칸 묶음 속성 */
export interface CandidateCellsProps {
  /** 후보 칸 표기 — "R1:126~ R3:5*6* R5=3" (notation.ts 참고) */
  cells: string
  /** strip = 한 줄 9칸(행·열), box = 3×3 박스, single = 칸 하나 크게 */
  layout?: 'strip' | 'box' | 'single'
  /** 제목 (예: "4열, 위에서 아래로 R1~R9") */
  title?: string
  children?: ReactNode
}

/**
 * 후보 메모(연필 표시)를 3×3 미니 그리드로 보여 준다.
 * 지워지는 후보(~)가 있으면 "제거 전 / 제거 후" 를 전환해 볼 수 있다.
 */
export function CandidateCells({ cells, layout = 'strip', title, children }: CandidateCellsProps) {
  const parsed = useMemo(() => parseCandidateCells(cells), [cells])
  const hasRemoval = parsed.some((c) => c.remove.length > 0)
  const [after, setAfter] = useState(false)

  return (
    <figure className={styles.figure}>
      {(title || hasRemoval) && (
        <div className={styles.cellsHead}>
          {title && <span>{title}</span>}
          {hasRemoval && (
            <div className={styles.toggle} role="group" aria-label="제거 전후 보기">
              <button type="button" aria-pressed={!after} onClick={() => setAfter(false)}>
                제거 전
              </button>
              <button type="button" aria-pressed={after} onClick={() => setAfter(true)}>
                제거 후
              </button>
            </div>
          )}
        </div>
      )}
      <div className={styles[layout]}>
        {parsed.map((cell, i) => (
          <MiniCell key={i} cell={cell} after={after} large={layout !== 'strip'} />
        ))}
      </div>
      {children && <figcaption className={styles.caption}>{children}</figcaption>}
    </figure>
  )
}

/** 칸 하나: 확정값이면 큰 숫자, 아니면 1~9 자리에 후보 */
function MiniCell({ cell, after, large }: { cell: CandidateCell; after: boolean; large: boolean }) {
  const cls = `${styles.mini} ${large ? styles.miniLarge : ''}`
  return (
    <div className={styles.miniWrap}>
      {cell.value ? (
        <div className={`${cls} ${styles.miniPlaced}`}>
          <b>{cell.value}</b>
        </div>
      ) : (
        <div className={cls}>
          {Array.from({ length: 9 }, (_, k) => {
            const d = k + 1
            const removed = cell.remove.includes(d)
            // 제거 후 보기에서는 지워진 후보를 비운다
            const shown = cell.digits.includes(d) && !(after && removed)
            const mark = removed ? styles.rm : cell.highlight.includes(d) ? styles.hl : ''
            return (
              <i key={d} className={shown ? mark : undefined}>
                {shown ? d : ''}
              </i>
            )
          })}
        </div>
      )}
      <span>{cell.label}</span>
    </div>
  )
}
