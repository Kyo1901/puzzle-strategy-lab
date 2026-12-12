import { Navigate, Link, useLocation } from 'react-router'
import { TECHNIQUE_BY_ID, type TechniqueId } from '../../../core/sudoku/techniques'
import { docForTechnique, SUDOKU_DOCS } from './docs'
import styles from './Learn.module.css'

/**
 * 스도쿠 학습 첫 화면: 문서 10편 목록.
 * 예전 형식의 기법 링크(/sudoku/learn#xWing)는 해당 문서로 넘겨준다.
 */
export function SudokuLearnIndex() {
  const { hash } = useLocation()
  const technique = hash.slice(1)
  if (technique && Object.hasOwn(TECHNIQUE_BY_ID, technique)) {
    const doc = docForTechnique(technique as TechniqueId)
    if (doc) return <Navigate to={`/sudoku/learn/${doc.slug}#${technique}`} replace />
  }

  return (
    <>
      <p className={styles.eyebrow}>스도쿠 학습</p>
      <h1 className={styles.docTitle}>논리 기법 사다리</h1>
      <p className={styles.lead}>
        스도쿠의 모든 기법은 “행·열·박스에 1~9가 한 번씩” 이라는 규칙 하나에서 나옵니다. 할 수 있는 일은{' '}
        <b>칸을 확정하는 것</b>과 <b>후보를 지우는 것</b> 두 가지뿐이며, 아래 문서는 쉬운 기법부터 차례로 다룹니다.
      </p>

      <ol className={styles.docList}>
        {SUDOKU_DOCS.map((doc) => (
          <li key={doc.slug}>
            <Link to={`/sudoku/learn/${doc.slug}`} className={styles.docCard}>
              <span className={styles.docNo}>{doc.no}</span>
              <span className={styles.docBody}>
                <b>{doc.title}</b>
                <span>{doc.summary}</span>
              </span>
              {doc.ladder && <span className={styles.ladderBadge}>{doc.ladder}단계</span>}
            </Link>
          </li>
        ))}
      </ol>
    </>
  )
}
