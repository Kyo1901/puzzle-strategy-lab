import type { MDXComponents } from 'mdx/types'
import { lazy } from 'react'
import { LearnDocLayout } from '../../../components/learn/LearnLayout'
import { BASE_MDX_COMPONENTS } from '../../../components/learn/mdxComponents'
import { NotFoundPage } from '../../../pages/NotFoundPage'
import { CandidateCells } from './CandidateCells'
import { ChainView } from './ChainView'
import { findDoc, practiceHref, SUDOKU_DOCS } from './docs'
import { ExampleBoard } from './ExampleBoard'
import { SolveReplay } from './SolveReplay'

/** slug → 지연 로드 컴포넌트 (문서마다 별도 청크) */
const CONTENT = Object.fromEntries(SUDOKU_DOCS.map((doc) => [doc.slug, lazy(doc.load)]))

/** 스도쿠 MDX 에서 쓸 수 있는 컴포넌트 */
const MDX_COMPONENTS: MDXComponents = { ...BASE_MDX_COMPONENTS, ExampleBoard, CandidateCells, ChainView, SolveReplay }

/** 스도쿠는 묶음 없이 평평한 목차 */
const GROUPS = [{ docs: SUDOKU_DOCS }]

/**
 * 스도쿠 학습 문서 화면 (공용 LearnDocLayout 사용)
 * @param props.slug 문서 slug
 */
export function SudokuLearnDoc({ slug }: { slug: string }) {
  const doc = findDoc(slug)
  if (!doc) return <NotFoundPage />
  const ladder = doc.ladder ? ` · 풀이 사다리 ${doc.ladder}단계` : ''

  return (
    <LearnDocLayout
      base="/sudoku/learn"
      homeLabel="스도쿠 학습"
      groups={GROUPS}
      doc={doc}
      eyebrow={`스도쿠 학습 · ${doc.no}/${SUDOKU_DOCS.length}${ladder}`}
      Content={CONTENT[doc.slug]}
      components={MDX_COMPONENTS}
      practice={doc.practice.map((p) => ({ label: p.label, href: practiceHref(p) }))}
    />
  )
}
