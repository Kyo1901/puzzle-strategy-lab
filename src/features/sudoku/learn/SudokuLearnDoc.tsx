import type { MDXComponents } from 'mdx/types'
import { ArrowLeft, ArrowRight, Play } from 'lucide-react'
import { lazy, Suspense, useEffect, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { NotFoundPage } from '../../../pages/NotFoundPage'
import { CandidateCells } from './CandidateCells'
import { ChainView } from './ChainView'
import { findDoc, practiceHref, SUDOKU_DOCS } from './docs'
import { ExampleBoard } from './ExampleBoard'
import styles from './Learn.module.css'

/** slug → 지연 로드 컴포넌트 (문서마다 별도 청크) */
const CONTENT = Object.fromEntries(SUDOKU_DOCS.map((doc) => [doc.slug, lazy(doc.load)]))

/** 문서 안 강조 상자 (가이드의 "다시 1단계부터" 같은 규칙 강조) */
function Note({ children }: { children: ReactNode }) {
  return <div className={styles.note}>{children}</div>
}

/** MDX 에서 쓸 수 있는 컴포넌트와 기본 태그 대체 */
const MDX_COMPONENTS: MDXComponents = {
  ExampleBoard,
  CandidateCells,
  ChainView,
  Note,
  // 사이트 안 링크(/로 시작)는 해시 라우터를 거치도록 Link 로 바꾼다
  a: ({ href = '', ...rest }: ComponentPropsWithoutRef<'a'>) =>
    href.startsWith('/') ? <Link to={href} {...rest} /> : <a href={href} target="_blank" rel="noreferrer" {...rest} />,
  // 넓은 표는 가로 스크롤
  table: (props: ComponentPropsWithoutRef<'table'>) => (
    <div className={styles.tableWrap}>
      <table {...props} />
    </div>
  ),
}

/** 본문이 그려진 뒤 URL 해시(#xWing 등) 위치로 스크롤 */
function ScrollToHash() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
    else window.scrollTo({ top: 0 })
  }, [hash])
  return null
}

/**
 * 스도쿠 학습 문서 화면: 왼쪽 목차 | 본문(MDX) + 연습 버튼 + 이전·다음 문서
 * @param props.slug 문서 slug
 */
export function SudokuLearnDoc({ slug }: { slug: string }) {
  const doc = findDoc(slug)
  if (!doc) return <NotFoundPage />
  const Content = CONTENT[doc.slug]
  const index = SUDOKU_DOCS.indexOf(doc)
  const prev = SUDOKU_DOCS[index - 1]
  const next = SUDOKU_DOCS[index + 1]

  return (
    <div className={styles.docLayout}>
      <nav className={styles.toc} aria-label="학습 문서 목차">
        <Link to="/sudoku/learn" className={styles.tocHome}>
          스도쿠 학습
        </Link>
        <ol>
          {SUDOKU_DOCS.map((d) => (
            <li key={d.slug}>
              <Link to={`/sudoku/learn/${d.slug}`} aria-current={d === doc ? 'page' : undefined}>
                <span className={styles.tocNo}>{d.no}</span>
                {d.title}
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      <article className={styles.article}>
        <p className={styles.eyebrow}>
          스도쿠 학습 · {doc.no}/{SUDOKU_DOCS.length}
          {doc.ladder && ` · 풀이 사다리 ${doc.ladder}단계`}
        </p>
        <h1 className={styles.docTitle}>{doc.title}</h1>

        <div className={styles.prose}>
          <Suspense fallback={<p role="status">문서를 불러오는 중…</p>}>
            <Content components={MDX_COMPONENTS} />
            {/* 문서가 바뀌면 다시 마운트해 맨 위(또는 해시 위치)로 이동 */}
            <ScrollToHash key={doc.slug} />
          </Suspense>
        </div>

        <section className={styles.practice} aria-labelledby="practice-title">
          <h2 id="practice-title">직접 풀어 보기</h2>
          <ul>
            {doc.practice.map((p) => (
              <li key={p.label}>
                <Link to={practiceHref(p)} className={styles.practiceLink}>
                  <Play size={14} aria-hidden="true" /> {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <nav className={styles.pager} aria-label="이전·다음 문서">
          {prev ? (
            <Link to={`/sudoku/learn/${prev.slug}`}>
              <ArrowLeft size={14} aria-hidden="true" /> {prev.no}. {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={`/sudoku/learn/${next.slug}`}>
              {next.no}. {next.title} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </nav>
      </article>
    </div>
  )
}
