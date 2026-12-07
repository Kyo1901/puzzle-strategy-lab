import { ArrowLeft } from 'lucide-react'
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
      <p className={styles.eyebrow}>Coming soon</p>
      <h1>{title}</h1>
      <p className={styles.lead}>{phase}에서 구현 예정입니다.</p>
      <p>
        <Link to="/">
          <ArrowLeft size={14} aria-hidden="true" /> 홈으로
        </Link>
      </p>
    </div>
  )
}
