/**
 * 스도쿠 학습 문서 목록 (사용자 가이드 목차 기반, plan.md 10.5).
 * 본문은 src/content/sudoku/*.mdx 에 있고, 문서를 열 때 지연 로드한다.
 */
import type { MDXContent } from 'mdx/types'
import type { TechniqueId } from '../../../core/sudoku/techniques'
import type { Difficulty } from '../../../core/types'

/** 문서 끝 "문제 풀기" 버튼 */
export interface Practice {
  label: string
  difficulty: Difficulty
  /** 이 기법이 필요한 퍼즐로 시작 */
  technique?: TechniqueId
  /** 이름 붙은 예제 퍼즐로 시작 */
  example?: string
}

/** 학습 문서 메타데이터 */
export interface LearnDoc {
  /** URL 조각: /sudoku/learn/:slug */
  slug: string
  /** 목차 번호 */
  no: number
  title: string
  /** 목록에 보일 한 줄 요약 */
  summary: string
  /** 가이드 풀이 사다리 단계 (기법 문서만) */
  ladder?: 1 | 2 | 3 | 4 | 5
  /** 이 문서가 설명하는 기법 (힌트 패널 링크 연결) */
  techniques: TechniqueId[]
  /** 문서 끝 연습 버튼 */
  practice: Practice[]
  /** 본문 지연 로드 */
  load: () => Promise<{ default: MDXContent }>
}

export const SUDOKU_DOCS: readonly LearnDoc[] = [
  {
    slug: 'terms',
    no: 1,
    title: '읽는 법과 용어',
    summary: '칸 표기 R3C7, 유닛·피어·후보, 확정과 제거',
    techniques: [],
    practice: [{ label: 'easy 문제 풀기', difficulty: 'easy' }],
    load: () => import('../../../content/sudoku/01-terms.mdx'),
  },
  {
    slug: 'order',
    no: 2,
    title: '풀이 순서와 기법 한눈에 보기',
    summary: '5단계 풀이 사다리와 기법 요약표',
    techniques: [],
    practice: [{ label: 'medium 문제 풀기', difficulty: 'medium' }],
    load: () => import('../../../content/sudoku/02-order.mdx'),
  },
  {
    slug: 'singles',
    no: 3,
    title: '싱글: 확정하는 기법',
    summary: '숫자 스캔, 히든 싱글, 네이키드 싱글',
    ladder: 1,
    techniques: ['hiddenSingle', 'nakedSingle'],
    practice: [{ label: '싱글만으로 풀리는 문제 (easy)', difficulty: 'easy' }],
    load: () => import('../../../content/sudoku/03-singles.mdx'),
  },
  {
    slug: 'locked',
    no: 4,
    title: '포인팅과 클레이밍',
    summary: '박스와 줄이 겹치는 곳에 후보가 몰릴 때',
    ladder: 2,
    techniques: ['pointing', 'claiming'],
    practice: [
      { label: '포인팅이 필요한 문제', difficulty: 'medium', technique: 'pointing' },
      { label: '클레이밍이 필요한 문제', difficulty: 'medium', technique: 'claiming' },
    ],
    load: () => import('../../../content/sudoku/04-locked.mdx'),
  },
  {
    slug: 'subsets',
    no: 5,
    title: '페어·트리플·쿼드',
    summary: '칸 N개가 숫자 N개를 독점하는 구조',
    ladder: 3,
    techniques: ['nakedPair', 'hiddenPair', 'nakedTriple', 'hiddenTriple', 'nakedQuad', 'hiddenQuad'],
    practice: [
      { label: '네이키드 페어', difficulty: 'medium', technique: 'nakedPair' },
      { label: '히든 페어', difficulty: 'medium', technique: 'hiddenPair' },
      { label: '네이키드 트리플', difficulty: 'hard', technique: 'nakedTriple' },
      { label: '히든 트리플', difficulty: 'hard', technique: 'hiddenTriple' },
      { label: '네이키드 쿼드', difficulty: 'hard', technique: 'nakedQuad' },
    ],
    load: () => import('../../../content/sudoku/05-subsets.mdx'),
  },
  {
    slug: 'x-wing',
    no: 6,
    title: 'X-윙',
    summary: '두 줄에서 한 숫자가 같은 두 열에 걸릴 때',
    ladder: 4,
    techniques: ['xWing'],
    practice: [{ label: 'X-윙이 필요한 문제', difficulty: 'hard', technique: 'xWing' }],
    load: () => import('../../../content/sudoku/06-x-wing.mdx'),
  },
  {
    slug: 'swordfish',
    no: 7,
    title: '소드피시',
    summary: 'X-윙을 세 줄로 넓힌 기법',
    ladder: 5,
    techniques: ['swordfish'],
    practice: [{ label: '소드피시가 필요한 문제', difficulty: 'expert', technique: 'swordfish' }],
    load: () => import('../../../content/sudoku/07-swordfish.mdx'),
  },
  {
    slug: 'xy-wing',
    no: 8,
    title: 'XY-윙',
    summary: '후보 2개짜리 세 칸으로 공통 숫자 제거',
    ladder: 5,
    techniques: ['xyWing'],
    practice: [{ label: 'XY-윙이 필요한 문제', difficulty: 'expert', technique: 'xyWing' }],
    load: () => import('../../../content/sudoku/08-xy-wing.mdx'),
  },
  {
    slug: 'skyscraper',
    no: 9,
    title: '스카이스크래퍼',
    summary: '한 열을 공유하는 두 줄의 연결',
    ladder: 5,
    techniques: ['skyscraper'],
    practice: [
      { label: '스카이스크래퍼가 필요한 문제', difficulty: 'expert', technique: 'skyscraper' },
      { label: '가이드 익스트림 Level 1 따라 풀기', difficulty: 'expert', example: 'guide-extreme-1' },
    ],
    load: () => import('../../../content/sudoku/09-skyscraper.mdx'),
  },
  {
    slug: 'routine',
    no: 10,
    title: '연습 루틴과 흔한 실수',
    summary: '풀이 루틴, 실수 예방, 실제 풀이 기록, 더 나아가기',
    techniques: [],
    practice: [
      { label: '가이드 익스트림 Level 1 따라 풀기', difficulty: 'expert', example: 'guide-extreme-1' },
      { label: 'expert 문제 풀기', difficulty: 'expert' },
    ],
    load: () => import('../../../content/sudoku/10-routine.mdx'),
  },
]

/** slug → 문서 */
export function findDoc(slug: string | undefined): LearnDoc | undefined {
  return SUDOKU_DOCS.find((doc) => doc.slug === slug)
}

/** 기법 → 그 기법을 설명하는 문서 */
export function docForTechnique(technique: TechniqueId): LearnDoc | undefined {
  return SUDOKU_DOCS.find((doc) => doc.techniques.includes(technique))
}

/** 연습 버튼 → 풀이 화면 경로 */
export function practiceHref(practice: Practice): string {
  const query = practice.technique ? `?technique=${practice.technique}` : practice.example ? `?example=${practice.example}` : ''
  return `/sudoku/play/${practice.difficulty}${query}`
}
