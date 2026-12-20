import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { WeekPoint } from '../aggregate'
import styles from '../Stats.module.css'
import { Tooltip } from './Tooltip'
import { useTooltip } from './useTooltip'

/** 꺾은선 계열 하나 */
export interface LineSeries {
  key: string
  label: string
  /** 선 색 (CSS 값, 계열에 고정) */
  color: string
  /** 점 모양 — 색 외의 두 번째 구분 수단 */
  marker: 'circle' | 'square' | 'triangle' | 'diamond'
  points: WeekPoint[]
}

/** SVG 좌표계 (viewBox) */
const W = 640
const H = 240
const M = { l: 48, r: 20, t: 18, b: 30 }

/** 점 모양 경로 (중심 x,y, 반지름 r) */
function markerPath(shape: LineSeries['marker'], x: number, y: number, r = 4.5): string {
  switch (shape) {
    case 'square':
      return `M${x - r},${y - r}h${2 * r}v${2 * r}h${-2 * r}z`
    case 'triangle':
      return `M${x},${y - r * 1.2}L${x + r * 1.1},${y + r * 0.8}L${x - r * 1.1},${y + r * 0.8}z`
    case 'diamond':
      return `M${x},${y - r * 1.3}L${x + r * 1.3},${y}L${x},${y + r * 1.3}L${x - r * 1.3},${y}z`
    default:
      return `M${x - r},${y}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`
  }
}

/** "2026-12-14" → "12/14" */
const shortWeek = (week: string) => `${Number(week.slice(5, 7))}/${Number(week.slice(8, 10))}`

/**
 * 주간 추이 꺾은선 (축 하나). 십자선이 가장 가까운 주에 붙고, 툴팁에 모든 계열 값을 함께 보여 준다.
 * 키보드: 포커스 후 ←/→ 로 주 이동, Esc 로 닫기. 계열이 2개 이상이면 범례 버튼으로 켜고 끈다(색은 계열에 고정).
 * @param props.label 차트 설명 (스크린리더)
 * @param props.series 계열 (모든 계열의 주 목록은 같아야 함)
 * @param props.yMax y축 최댓값
 * @param props.yTicks y축 눈금 값
 * @param props.format 값 표시 형식
 * @param props.nLabel 표본 수 단위 (예: "문제")
 */
export function LineChart({
  label,
  series,
  yMax,
  yTicks,
  format,
  nLabel,
}: {
  label: string
  series: LineSeries[]
  yMax: number
  yTicks: number[]
  format: (v: number) => string
  nLabel: string
}) {
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [index, setIndex] = useState<number | null>(null)
  const { tip, setTip } = useTooltip()

  const weeks = series[0]?.points.map((p) => p.week) ?? []
  const n = weeks.length
  const step = n > 1 ? (W - M.l - M.r) / (n - 1) : 0
  const x = (i: number) => (n > 1 ? M.l + i * step : (M.l + W - M.r) / 2)
  const y = (v: number) => M.t + (1 - Math.min(v, yMax) / yMax) * (H - M.t - M.b)
  const visible = series.filter((s) => !hidden.has(s.key))
  // x 축 이름표는 6개 안팎만
  const every = Math.max(1, Math.ceil(n / 6))

  /** i 번째 주로 십자선·툴팁 이동 */
  function focusWeek(i: number) {
    const k = Math.max(0, Math.min(n - 1, i))
    setIndex(k)
    setTip({
      // SVG 가 컨테이너 폭에 맞춰 늘어나므로 가로 위치는 viewBox 비율(%)로 지정
      left: `${(x(k) / W) * 100}%`,
      top: `${(M.t / H) * 100}%`,
      content: (
        <>
          <span className={styles.tipTitle}>{shortWeek(weeks[k])} 주</span>
          {visible.map((s) => {
            const p = s.points[k]
            return (
              <span key={s.key} className={styles.tipRow}>
                <span className={styles.lineKey} style={{ background: s.color }} />
                <strong>{p.value === undefined ? '–' : format(p.value)}</strong>
                <span>
                  {series.length > 1 ? `${s.label} · ` : ''}
                  {p.n}
                  {nLabel}
                </span>
              </span>
            )
          })}
        </>
      ),
    })
  }

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || n === 0) return
    const px = ((e.clientX - rect.left) / rect.width) * W
    focusWeek(n > 1 ? Math.round((px - M.l) / step) : 0)
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      focusWeek((index ?? n) + (e.key === 'ArrowLeft' ? -1 : 1))
    } else if (e.key === 'Escape') leave()
  }

  function leave() {
    setIndex(null)
    setTip(null)
  }

  /** 정의된 점끼리만 잇는다 (값 없는 주에서 선이 끊김) */
  function linePath(points: WeekPoint[]): string {
    let d = ''
    let pen = false
    points.forEach((p, i) => {
      if (p.value === undefined) {
        pen = false
        return
      }
      d += `${pen ? 'L' : 'M'}${x(i)},${y(p.value)}`
      pen = true
    })
    return d
  }

  return (
    <div className={styles.lineChart}>
      {series.length > 1 && (
        <div className={styles.legendButtons} role="group" aria-label="계열 켜고 끄기">
          {series.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={!hidden.has(s.key)}
              onClick={() =>
                setHidden((h) => {
                  const next = new Set(h)
                  if (next.has(s.key)) next.delete(s.key)
                  else next.add(s.key)
                  return next
                })
              }
            >
              <svg width="18" height="12" aria-hidden="true">
                <line x1="1" y1="6" x2="17" y2="6" stroke={s.color} strokeWidth="2" />
                <path d={markerPath(s.marker, 9, 6, 3.5)} fill={s.color} />
              </svg>
              {s.label}
            </button>
          ))}
        </div>
      )}
      <div
        className={styles.plot}
        data-tip-host
        tabIndex={0}
        role="group"
        aria-label={`${label}. 방향키로 주를 옮기며 값을 읽을 수 있습니다.`}
        onKeyDown={onKeyDown}
        onBlur={leave}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className={styles.plotSvg} onPointerMove={onPointerMove} onPointerLeave={leave} aria-hidden="true">
          {/* 가로 눈금선·y 축 값 */}
          {yTicks.map((t) => (
            <g key={t}>
              <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} className={styles.gridLine} />
              <text x={M.l - 8} y={y(t)} className={styles.axisText} textAnchor="end" dominantBaseline="middle">
                {format(t)}
              </text>
            </g>
          ))}
          {weeks.map((w, i) =>
            i % every === 0 || i === n - 1 ? (
              <text key={w} x={x(i)} y={H - 8} className={styles.axisText} textAnchor="middle">
                {shortWeek(w)}
              </text>
            ) : null,
          )}
          {/* 십자선 */}
          {index !== null && <line x1={x(index)} x2={x(index)} y1={M.t} y2={H - M.b} className={styles.crosshair} />}
          {visible.map((s) => (
            <g key={s.key}>
              <path d={linePath(s.points)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {s.points.map((p, i) =>
                p.value === undefined ? null : (
                  <path
                    key={p.week}
                    d={markerPath(s.marker, x(i), y(p.value), index === i ? 6 : 4.5)}
                    fill={s.color}
                    className={styles.marker}
                  />
                ),
              )}
            </g>
          ))}
        </svg>
        <Tooltip tip={tip} />
      </div>
    </div>
  )
}
