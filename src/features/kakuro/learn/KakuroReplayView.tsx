/**
 * 풀이 재생 화면 (/kakuro/replay?p=<문제 id>): 풀이 화면에서 다 푼 문제를 다시 본다.
 */
import { ArrowLeft } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { KakuroReplay } from './KakuroReplay'
import { difficultyOf } from './usePuzzle'

export default function KakuroReplayView() {
  const [search] = useSearchParams()
  const p = search.get('p')
  return (
    <div>
      <p>
        <Link to="/kakuro">
          <ArrowLeft size={14} aria-hidden="true" /> 가쿠로
        </Link>
      </p>
      <h1>풀이 과정 다시 보기</h1>
      {p && difficultyOf(p) ? (
        <KakuroReplay puzzle={p} title={`${p} 논리 풀이`} />
      ) : (
        <p role="alert">문제 정보가 없습니다. 풀이 화면에서 문제를 다 푼 뒤 다시 열어 주세요.</p>
      )}
    </div>
  )
}
