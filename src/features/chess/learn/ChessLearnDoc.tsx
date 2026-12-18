import type { MDXComponents } from 'mdx/types'
import { lazy } from 'react'
import { LearnDocLayout } from '../../../components/learn/LearnLayout'
import { BASE_MDX_COMPONENTS } from '../../../components/learn/mdxComponents'
import { NotFoundPage } from '../../../pages/NotFoundPage'
import { ChessExample } from './ChessExample'
import { ChessPuzzle } from './ChessPuzzle'
import { CHESS_DOCS, CHESS_GROUPS, findChessDoc, practiceFor } from './docs'

/** slug → 지연 로드 컴포넌트 (문서마다 별도 청크) */
const CONTENT = Object.fromEntries(CHESS_DOCS.map((doc) => [doc.slug, lazy(doc.load)]))

/** 체스 MDX 에서 쓸 수 있는 컴포넌트 */
const MDX_COMPONENTS: MDXComponents = { ...BASE_MDX_COMPONENTS, ChessExample, ChessPuzzle }

/**
 * 체스 학습 문서 화면 (공용 LearnDocLayout, 영역별 목차)
 * @param props.slug 문서 slug
 */
export default function ChessLearnDoc({ slug }: { slug: string }) {
  const doc = findChessDoc(slug)
  if (!doc) return <NotFoundPage />

  return (
    <LearnDocLayout
      base="/chess/learn"
      homeLabel="체스 학습"
      groups={CHESS_GROUPS}
      doc={doc}
      eyebrow={`체스 학습 · ${doc.area} · ${doc.no}/${CHESS_DOCS.length}`}
      Content={CONTENT[doc.slug]}
      components={MDX_COMPONENTS}
      practice={practiceFor(doc)}
    />
  )
}
