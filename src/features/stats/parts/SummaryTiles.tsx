import styles from '../Stats.module.css'

/** 요약 타일 하나 */
export interface Tile {
  label: string
  value: string
  /** 보조 설명 (짧게) */
  sub?: string
}

/**
 * 상단 요약 타일 줄 (숫자 하나가 주인공인 지표는 차트 대신 타일로 보여 준다)
 * @param props.tiles 타일 목록
 */
export function SummaryTiles({ tiles }: { tiles: Tile[] }) {
  return (
    <dl className={styles.tiles}>
      {tiles.map((t) => (
        <div key={t.label} className={styles.tile}>
          <dt>{t.label}</dt>
          <dd className={styles.tileValue}>{t.value}</dd>
          {t.sub && <dd className={styles.tileSub}>{t.sub}</dd>}
        </div>
      ))}
    </dl>
  )
}
