/**
 * 풀이 재생 화면 (/sudoku/replay?p=…): 풀이 화면에서 다 푼 문제를 다시 본다.
 */
import { ArrowLeft } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { SolveReplay } from './SolveReplay'

/** 81자 문제 문자열인가 (숫자 1-9, 빈칸 '.' 또는 '0') */
const isGivens = (p: string | null): p is string => p !== null && /^[0-9.]{81}$/.test(p)

export default function SudokuReplay() {
  const [search] = useSearchParams()
  const p = search.get('p')
  return (
    <div>
      <p>
        <Link to="/sudoku">
          <ArrowLeft size={14} aria-hidden="true" /> 스도쿠
        </Link>
      </p>
      <h1>풀이 과정 다시 보기</h1>
      {isGivens(p) ? (
        <SolveReplay givens={p} title="이 문제의 논리 풀이" />
      ) : (
        <p role="alert">문제 정보가 없습니다. 풀이 화면에서 문제를 다 푼 뒤 다시 열어 주세요.</p>
      )}
    </div>
  )
}
