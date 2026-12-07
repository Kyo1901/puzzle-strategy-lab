import styles from './Learn.module.css'

/** 체인 속성 */
export interface ChainViewProps {
  /**
   * 노드와 연결을 번갈아 적는다.
   * 노드: "5@R2C7", 연결: "=설명"(강한 연결) 또는 "-설명"(약한 연결). 항목 구분은 " | ".
   * 예) "5@R2C7 | =2행의 이중위치 | 5@R2C6 | -같은 6열 | 5@R8C6"
   */
  chain: string
}

/**
 * 강한 연결(이중선)·약한 연결(점선)이 번갈아 이어지는 체인을 세로로 그린다.
 * 양 끝 노드는 강조해 "적어도 하나는 참" 인 두 칸임을 보여 준다.
 */
export function ChainView({ chain }: ChainViewProps) {
  const items = chain.split('|').map((s) => s.trim())
  const last = items.length - 1
  return (
    <div className={styles.chain} role="list" aria-label="체인">
      {items.map((item, i) => {
        if (item.startsWith('=') || item.startsWith('-')) {
          const strong = item.startsWith('=')
          return (
            <div key={i} className={`${styles.chainLink} ${strong ? styles.chainStrong : styles.chainWeak}`} role="listitem">
              <span className={styles.rail} aria-hidden="true" />
              <span>
                <b>{strong ? '강한 연결' : '약한 연결'}</b> · {item.slice(1).trim()}
              </span>
            </div>
          )
        }
        const [digit, cell] = item.split('@')
        return (
          <div key={i} className={`${styles.chainNode} ${i === 0 || i === last ? styles.chainEnd : ''}`} role="listitem">
            {digit} @ {cell}
          </div>
        )
      })}
    </div>
  )
}
