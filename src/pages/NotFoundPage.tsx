import { Link } from 'react-router'

/** 존재하지 않는 경로 */
export function NotFoundPage() {
  return (
    <>
      <h1>페이지를 찾을 수 없습니다</h1>
      <Link to="/">홈으로</Link>
    </>
  )
}
