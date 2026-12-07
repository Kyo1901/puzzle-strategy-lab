import { REPO_URL } from '../core/site'
import styles from './pages.module.css'

/**
 * 오픈소스 라이선스 고지 페이지.
 * - 이 사이트: GPL-3.0-or-later, 소스는 GitHub 저장소에서 제공
 * - 서드파티: 빌드 시 생성되는 licenses.txt 에 전문 포함
 */
export function LicensesPage() {
  const licensesUrl = `${import.meta.env.BASE_URL}licenses.txt`

  return (
    <>
      <h1 className={styles.title}>오픈소스 라이선스</h1>

      <section className={styles.section}>
      <h2>이 사이트</h2>
      <p>
        이 사이트는 GNU General Public License v3.0 이상(GPL-3.0-or-later)으로 배포됩니다. 전체 소스
        코드는 <a href={REPO_URL}>{REPO_URL}</a> 에서 받을 수 있습니다.
      </p>
      </section>

      <section className={styles.section}>
      <h2>사용한 오픈소스</h2>
      <p>
        번들에 포함된 라이브러리의 저작권 고지와 라이선스 전문은{' '}
        <a href={licensesUrl}>licenses.txt</a> 에 있습니다. 요약 목록은 저장소의{' '}
        <a href={`${REPO_URL}/blob/main/THIRD_PARTY_NOTICES.md`}>THIRD_PARTY_NOTICES.md</a> 를
        참고하세요.
      </p>
      <p className={styles.note}>licenses.txt 는 빌드 결과물에만 포함되며 개발 서버에서는 열리지 않습니다.</p>
      </section>
    </>
  )
}
