/**
 * 게임 공용 학습 문서 레이아웃 (plan.md 11.2).
 * 스도쿠 2c 에서 만든 목차 | 본문(MDX) | 연습 버튼 | 이전·다음 구조를 일반화했다.
 * 게임별 차이는 문서 목록(docs.ts)·MDX 컴포넌트·연습 링크로만 넘겨받는다.
 */
import type { MDXComponents, MDXContent } from 'mdx/types'
import { ArrowLeft, ArrowRight, Play } from 'lucide-react'
import { Fragment, Suspense, useEffect, type ComponentPropsWithoutRef, type ComponentType, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import styles from './LearnLayout.module.css'

/** 목차·목록에 필요한 문서 정보 */
export interface LearnDocMeta {
  /** URL 조각: {base}/:slug */
  slug: string
  /** 목차 번호 */
  no: number
  title: string
  /** 목록에 보일 한 줄 요약 */
  summary: string
}

/** 목차 묶음. title 이 없으면 묶음 제목 없이 평평하게 그린다 */
export interface DocGroup<D extends LearnDocMeta = LearnDocMeta> {
  title?: string
  docs: readonly D[]
}

/** 문서 끝 "직접 풀어 보기" 링크 */
export interface PracticeLink {
  label: string
  href: string
}

/** 문서 안 강조 상자 */
export function Note({ children }: { children: ReactNode }) {
  return <div className={styles.note}>{children}</div>
}

/** 본문이 그려진 뒤 URL 해시 위치로 스크롤 (해시가 없으면 맨 위) */
function ScrollToHash() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
    else window.scrollTo({ top: 0 })
  }, [hash])
  return null
}

/** 학습 문서 화면 props */
export interface LearnDocLayoutProps {
  /** 학습 경로 (예: /chess/learn) */
  base: string
  /** 목차 맨 위 링크 이름 (예: 체스 학습) */
  homeLabel: string
  /** 목차 묶음 (문서 순서 = 묶음 순서대로 이어 붙인 순서) */
  groups: readonly DocGroup[]
  /** 지금 문서 */
  doc: LearnDocMeta
  /** 제목 위 작은 글 (예: 체스 학습 · 오프닝 · 3/13) */
  eyebrow: string
  /** 지연 로드한 MDX 본문 */
  Content: ComponentType<ComponentPropsWithoutRef<MDXContent>>
  /** MDX 에 넘길 컴포넌트 (BASE_MDX_COMPONENTS 포함) */
  components: MDXComponents
  /** 문서 끝 연습 링크 */
  practice: readonly PracticeLink[]
  /** 연습 영역 아래에 덧붙일 안내 (선택) */
  practiceNote?: ReactNode
}

/**
 * 학습 문서 화면: 왼쪽 목차 | 본문(MDX) + 연습 링크 + 이전·다음 문서
 */
export function LearnDocLayout({
  base,
  homeLabel,
  groups,
  doc,
  eyebrow,
  Content,
  components,
  practice,
  practiceNote,
}: LearnDocLayoutProps) {
  const all = groups.flatMap((g) => g.docs)
  const index = all.findIndex((d) => d.slug === doc.slug)
  const prev = all[index - 1]
  const next = all[index + 1]

  return (
    <div className={styles.docLayout}>
      <nav className={styles.toc} aria-label="학습 문서 목차">
        <Link to={base} className={styles.tocHome}>
          {homeLabel}
        </Link>
        {groups.map((group, gi) => (
          <Fragment key={group.title ?? gi}>
            {group.title && <p className={styles.tocGroup}>{group.title}</p>}
            <ol>
              {group.docs.map((d) => (
                <li key={d.slug}>
                  <Link to={`${base}/${d.slug}`} aria-current={d.slug === doc.slug ? 'page' : undefined}>
                    <span className={styles.tocNo}>{d.no}</span>
                    {d.title}
                  </Link>
                </li>
              ))}
            </ol>
          </Fragment>
        ))}
      </nav>

      <article className={styles.article}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 className={styles.docTitle}>{doc.title}</h1>

        <div className={styles.prose}>
          <Suspense fallback={<p role="status">문서를 불러오는 중…</p>}>
            <Content components={components} />
            {/* 문서가 바뀌면 다시 마운트해 맨 위(또는 해시 위치)로 이동 */}
            <ScrollToHash key={doc.slug} />
          </Suspense>
        </div>

        {practice.length > 0 && (
          <section className={styles.practice} aria-labelledby="practice-title">
            <h2 id="practice-title">직접 풀어 보기</h2>
            <ul>
              {practice.map((p) => (
                <li key={p.label}>
                  <Link to={p.href} className={styles.practiceLink}>
                    <Play size={14} aria-hidden="true" /> {p.label}
                  </Link>
                </li>
              ))}
            </ul>
            {practiceNote && <p className={styles.practiceNote}>{practiceNote}</p>}
          </section>
        )}

        <nav className={styles.pager} aria-label="이전·다음 문서">
          {prev ? (
            <Link to={`${base}/${prev.slug}`}>
              <ArrowLeft size={14} aria-hidden="true" /> {prev.no}. {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={`${base}/${next.slug}`}>
              {next.no}. {next.title} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </nav>
      </article>
    </div>
  )
}

/** 목록 화면 props */
export interface DocCardListProps<D extends LearnDocMeta> {
  base: string
  groups: readonly DocGroup<D>[]
  /** 카드 오른쪽 작은 꼬리표 (예: 3단계) */
  badge?: (doc: D) => string | undefined
}

/**
 * 학습 첫 화면의 문서 카드 목록 (묶음 제목이 있으면 묶음별로 나눔)
 */
export function DocCardList<D extends LearnDocMeta>({ base, groups, badge }: DocCardListProps<D>) {
  return groups.map((group, gi) => (
    <Fragment key={group.title ?? gi}>
      {group.title && <h2 className={styles.listGroup}>{group.title}</h2>}
      <ol className={styles.docList}>
        {group.docs.map((doc) => {
          const tag = badge?.(doc)
          return (
            <li key={doc.slug}>
              <Link to={`${base}/${doc.slug}`} className={styles.docCard}>
                <span className={styles.docNo}>{doc.no}</span>
                <span className={styles.docBody}>
                  <b>{doc.title}</b>
                  <span>{doc.summary}</span>
                </span>
                {tag && <span className={styles.badge}>{tag}</span>}
              </Link>
            </li>
          )
        })}
      </ol>
    </Fragment>
  ))
}
