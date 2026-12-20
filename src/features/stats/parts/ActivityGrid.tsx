import { useState, type KeyboardEvent } from 'react'
import type { DayCount } from '../aggregate'
import { activityLevel } from '../format'
import styles from '../Stats.module.css'
import { Tooltip } from './Tooltip'
import { useTooltip } from './useTooltip'

const LEVEL_TEXT = ['없음', '1~2회', '3~5회', '6~9회', '10회 이상'] as const
const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'] as const

/** 그날 내역 문구 */
const describe = (d: DayCount) => `${d.date} · 스도쿠 ${d.sudoku} · 가쿠로 ${d.kakuro} · 퍼즐 ${d.puzzles} · 대국 ${d.games}`

/**
 * 날짜별 활동 칸 그림. 열 = 주(월요일 시작), 행 = 요일. 한 가지 색(인디고)의 농도로 활동량을 표시한다.
 * 마우스를 올리거나, 탭으로 들어와 방향키(←→ 주, ↑↓ 날짜)로 옮기면 그날 내역을 툴팁으로 보여 준다.
 * @param props.days 날짜별 활동 (오래된 날부터, 마지막이 오늘)
 */
export function ActivityGrid({ days }: { days: DayCount[] }) {
  const { tip, showAt, hide } = useTooltip()
  // 키보드로 고른 칸 (roving tabindex: 그리드 전체가 탭 한 번)
  const [active, setActive] = useState(days.length - 1)

  // 첫 날의 요일(월=0)만큼 앞을 비워 행이 요일에 맞도록 한다
  const first = days[0] ? (new Date(`${days[0].date}T12:00:00`).getDay() + 6) % 7 : 0
  const total = days.reduce((a, d) => a + d.count, 0)
  const activeDays = days.filter((d) => d.count > 0).length
  const current = Math.min(active, days.length - 1)

  /** i 번째 날로 이동하고 툴팁 표시 */
  function moveTo(i: number, grid: HTMLElement) {
    const k = Math.max(0, Math.min(days.length - 1, i))
    setActive(k)
    const cell = grid.querySelector<HTMLElement>(`[data-index="${k}"]`)
    if (cell) {
      cell.focus()
      showAt(cell, <strong>{describe(days[k])}</strong>)
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const delta = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (delta !== undefined) {
      e.preventDefault()
      moveTo(current + delta, e.currentTarget)
    } else if (e.key === 'Escape') hide()
  }

  return (
    <figure className={styles.activity}>
      <div className={styles.activityBody} data-tip-host>
        <ol className={styles.weekdays} aria-hidden="true">
          {WEEKDAYS.map((w, i) => (
            <li key={w}>{i % 2 ? '' : w}</li>
          ))}
        </ol>
        <div
          className={styles.activityGrid}
          role="group"
          aria-label={`최근 ${days.length}일 동안 ${activeDays}일, 모두 ${total}회 활동. 방향키로 날짜를 옮길 수 있습니다.`}
          onKeyDown={onKeyDown}
          onBlur={hide}
          onPointerLeave={hide}
        >
          {Array.from({ length: first }, (_, i) => (
            <span key={`pad-${i}`} className={styles.cellPad} />
          ))}
          {days.map((d, i) => (
            <span
              key={d.date}
              className={styles.cell}
              data-level={activityLevel(d.count)}
              data-date={d.date}
              data-index={i}
              tabIndex={i === current ? 0 : -1}
              aria-label={describe(d)}
              onPointerEnter={(e) => showAt(e.currentTarget, <strong>{describe(d)}</strong>)}
              onFocus={(e) => showAt(e.currentTarget, <strong>{describe(d)}</strong>)}
            />
          ))}
        </div>
        <Tooltip tip={tip} />
      </div>
      <figcaption className={styles.activityCaption}>
        <span>
          {days.length}일 · 활동한 날 {activeDays}일 · {total}회
        </span>
        <span className={styles.scale} aria-hidden="true">
          적음
          {LEVEL_TEXT.map((t, lv) => (
            <span key={t} className={styles.cell} data-level={lv} />
          ))}
          많음
        </span>
      </figcaption>
    </figure>
  )
}
