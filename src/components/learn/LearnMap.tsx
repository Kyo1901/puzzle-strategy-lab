/**
 * 학습 지도 (plan.md 13.4): 열 = 단계·영역(왼쪽 → 오른쪽 순서), 박스 = 기법·문서, 화살표 = 공부 순서.
 * 노드 위치는 데이터의 열·행으로 고정되고, 박스 아래 막대가 내 숙련도(한 가지 색)다.
 * 노드에 마우스를 올리거나 포커스하면 아래 패널에 상세가 나오고, 클릭·Enter 로 문서로 간다.
 */
import { useState, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import styles from './LearnMap.module.css'
import type { MapData, MapNode } from './mapTypes'

/** 배치 상수 (SVG 좌표) */
const COL_W = 172
const NODE_W = 144
const NODE_H = 50
const ROW_H = 62
const HEAD_H = 46
const PAD = 8

/** 숫자 → "73%" */
const pct = (v: number) => `${Math.round(v * 100)}%`

/**
 * 학습 지도
 * @param props.data 열·노드
 * @param props.label 그림 설명 (스크린리더)
 */
export function LearnMap({ data, label }: { data: MapData; label: string }) {
  const navigate = useNavigate()
  const [selected, setSelected] = useState<MapNode | null>(null)
  const rows = Math.max(1, ...data.nodes.map((n) => n.row + 1))
  const width = PAD * 2 + data.columns.length * COL_W - (COL_W - NODE_W)
  const height = HEAD_H + rows * ROW_H + PAD

  const nodeX = (n: MapNode) => PAD + n.col * COL_W
  const nodeY = (n: MapNode) => HEAD_H + n.row * ROW_H

  function onKey(e: KeyboardEvent<SVGGElement>, node: MapNode) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      navigate(node.href)
    }
  }

  return (
    <figure className={styles.map}>
      <div className={styles.scroll}>
        <svg viewBox={`0 0 ${width} ${height}`} width={width} className={styles.svg} role="group" aria-label={label}>
          <defs>
            <marker id="learn-map-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
            </marker>
          </defs>

          {/* 열 제목과 열 사이 화살표 (공부 순서) */}
          {data.columns.map((c, i) => {
            const x = PAD + i * COL_W
            return (
              <g key={c.title} aria-hidden="true">
                <text x={x} y={16} className={styles.colTitle}>
                  {c.title}
                </text>
                {c.sub && (
                  <text x={x} y={32} className={styles.colSub}>
                    {c.sub}
                  </text>
                )}
                {i < data.columns.length - 1 && (
                  <line x1={x + NODE_W - 4} y1={24} x2={x + COL_W - 10} y2={24} className={styles.arrow} markerEnd="url(#learn-map-arrow)" />
                )}
              </g>
            )
          })}

          {data.nodes.map((n) => {
            const x = nodeX(n)
            const y = nodeY(n)
            const desc = `${n.title}. ${n.level === undefined ? '기록 없음' : `${data.levelLabel} ${pct(n.level)}`}`
            return (
              <g
                key={n.id}
                role="link"
                tabIndex={0}
                aria-label={desc}
                className={styles.node}
                data-node={n.id}
                data-empty={n.level === undefined || undefined}
                onPointerEnter={() => setSelected(n)}
                onFocus={() => setSelected(n)}
                onClick={() => navigate(n.href)}
                onKeyDown={(e) => onKey(e, n)}
              >
                <rect x={x} y={y} width={NODE_W} height={NODE_H} rx={8} className={styles.box} />
                <text x={x + 10} y={y + 19} className={styles.nodeTitle}>
                  {n.title}
                </text>
                {n.sub && (
                  <text x={x + 10} y={y + 35} className={styles.nodeSub}>
                    {n.sub}
                  </text>
                )}
                {/* 숙련도 막대 (트랙 + 값) */}
                <rect x={x + 10} y={y + NODE_H - 9} width={NODE_W - 20} height={3} rx={1.5} className={styles.track} />
                {n.level !== undefined && n.level > 0 && (
                  <rect x={x + 10} y={y + NODE_H - 9} width={(NODE_W - 20) * n.level} height={3} rx={1.5} className={styles.level} />
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className={styles.legend} aria-hidden="true">
        <span>
          <i className={styles.legendBar} /> {data.levelLabel}
        </span>
        <span>
          <i className={styles.legendEmpty} /> 기록 없음
        </span>
        <span className={styles.hint}>박스를 누르면 문서로 이동합니다</span>
      </div>

      {/* 상세 패널 (도형 밖) */}
      <div className={styles.panel} aria-live="polite">
        {selected ? (
          <>
            <p className={styles.panelTitle}>
              <strong>{selected.title}</strong>
              {selected.level !== undefined && <span>{pct(selected.level)}</span>}
            </p>
            {selected.detail.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className={styles.panelLinks}>
              <Link to={selected.href}>문서 읽기</Link>
              {selected.practice && <Link to={selected.practice.href}>{selected.practice.label}</Link>}
            </p>
          </>
        ) : (
          <p className={styles.muted}>박스에 마우스를 올리거나 Tab 으로 옮기면 내 기록이 여기에 나옵니다.</p>
        )}
      </div>
    </figure>
  )
}
