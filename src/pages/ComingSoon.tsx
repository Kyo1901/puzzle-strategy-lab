import { Link } from 'react-router'
import styles from './pages.module.css'

/**
 * 아직 구현되지 않은 화면의 자리 표시.
 * @param props.title 화면 제목
 * @param props.phase 구현 예정 단계
 */
export function ComingSoon({ title, phase }: { title: string; phase: string }) {
  return (
    <div className={styles.panel}>
      <h1>{title}</h1>
      <p className={styles.lead}>아직 준비 중인 화면입니다 ({phase}).</p>
      <p>
        <Link to="/">홈으로 돌아가기</Link>
      </p>
    </div>
  )
}
