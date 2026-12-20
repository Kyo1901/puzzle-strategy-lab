import type { MDXComponents } from 'mdx/types'
import { lazy } from 'react'
import { LearnDocLayout } from '../../../components/learn/LearnLayout'
import { BASE_MDX_COMPONENTS } from '../../../components/learn/mdxComponents'
import { NotFoundPage } from '../../../pages/NotFoundPage'
import { ComboExplorer, UniqueComboTable } from './ComboExplorer'
import { findKakuroDoc, KAKURO_DOCS } from './docs'
import { KakuroExample } from './KakuroExample'
import { KakuroReplay } from './KakuroReplay'

/** slug → 지연 로드 컴포넌트 (문서마다 별도 청크) */
const CONTENT = Object.fromEntries(KAKURO_DOCS.map((doc) => [doc.slug, lazy(doc.load)]))

/** 가쿠로 MDX 에서 쓸 수 있는 컴포넌트 */
const MDX_COMPONENTS: MDXComponents = { ...BASE_MDX_COMPONENTS, KakuroExample, ComboExplorer, UniqueComboTable, KakuroReplay }

const GROUPS = [{ docs: KAKURO_DOCS }]

/**
 * 가쿠로 학습 문서 화면 (공용 LearnDocLayout)
 * @param props.slug 문서 slug
 */
export default function KakuroLearnDoc({ slug }: { slug: string }) {
  const doc = findKakuroDoc(slug)
  if (!doc) return <NotFoundPage />
  const ladder = doc.ladder ? ` · 풀이 사다리 ${doc.ladder}단계` : ''
  return (
    <LearnDocLayout
      base="/kakuro/learn"
      homeLabel="가쿠로 학습"
      groups={GROUPS}
      doc={doc}
      eyebrow={`가쿠로 학습 · ${doc.no}/${KAKURO_DOCS.length}${ladder}`}
      Content={CONTENT[doc.slug]}
      components={MDX_COMPONENTS}
      practice={doc.practice.map((p) => ({ label: p.label, href: `/kakuro/play/${p.difficulty}` }))}
    />
  )
}
