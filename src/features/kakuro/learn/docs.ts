/**
 * 가쿠로 학습 문서 목록 (plan.md 14.6, 가쿠로 논리 기법 가이드 아티팩트 기준).
 * 본문은 src/content/kakuro/*.mdx 에 있고, 문서를 열 때 지연 로드한다.
 */
import type { MDXContent } from 'mdx/types'
import type { KakuroTechniqueId } from '../../../core/kakuro/board'
import type { Difficulty } from '../../../core/types'

/** 문서 끝 "문제 풀기" 버튼 */
export interface KakuroPractice {
  label: string
  difficulty: Difficulty
}

/** 학습 문서 메타데이터 */
export interface KakuroDoc {
  slug: string
  no: number
  title: string
  summary: string
  /** 기법 사다리 단계 (기법 문서만) */
  ladder?: 1 | 2 | 3 | 4 | 5
  /** 이 문서가 설명하는 기법 (힌트 패널·재생기 링크) */
  techniques: KakuroTechniqueId[]
  practice: KakuroPractice[]
  load: () => Promise<{ default: MDXContent }>
}

export const KAKURO_DOCS: readonly KakuroDoc[] = [
  {
    slug: 'rules',
    no: 1,
    title: '규칙과 읽는 법',
    summary: '단서 칸, 런, 남은 합, R3C5→ 표기, 풀이 사다리',
    techniques: [],
    practice: [{ label: 'easy 문제 풀기', difficulty: 'easy' }],
    load: () => import('../../../content/kakuro/01-rules.mdx'),
  },
  {
    slug: 'combos',
    no: 2,
    title: '조합표와 고유 조합',
    summary: '최소·최대 합, 고유 조합표, 런의 마지막 빈칸',
    ladder: 1,
    techniques: ['uniqueCombo', 'single'],
    practice: [{ label: '고유 조합으로 시작하는 문제 (easy)', difficulty: 'easy' }],
    load: () => import('../../../content/kakuro/02-combos.mdx'),
  },
  {
    slug: 'crossing',
    no: 3,
    title: '교차로 후보 줄이기',
    summary: '조합에 없는 숫자 지우기, 가로·세로 교차, 후보 하나 남은 칸',
    ladder: 2,
    techniques: ['crossing'],
    practice: [{ label: '교차가 필요한 문제 (easy)', difficulty: 'easy' }],
    load: () => import('../../../content/kakuro/03-crossing.mdx'),
  },
  {
    slug: 'required',
    no: 4,
    title: '조합 제거와 필수 숫자',
    summary: '칸 후보로 채울 수 없는 조합 버리기, 모든 조합에 든 숫자',
    ladder: 3,
    techniques: ['comboElimination', 'requiredDigit'],
    practice: [{ label: 'medium 문제 풀기', difficulty: 'medium' }],
    load: () => import('../../../content/kakuro/04-required.mdx'),
  },
  {
    slug: 'subsets',
    no: 5,
    title: '런 안의 쌍과 합의 범위',
    summary: 'N칸이 N개 숫자를 나눠 가질 때, 다른 칸 합의 최소·최대',
    ladder: 4,
    techniques: ['nakedSubset', 'sumBounds'],
    practice: [{ label: 'hard 문제 풀기', difficulty: 'hard' }],
    load: () => import('../../../content/kakuro/05-subsets.mdx'),
  },
  {
    slug: 'region',
    no: 6,
    title: '영역 합',
    summary: '여러 행·열을 묶은 띠의 합으로 경계 칸 하나 구하기',
    ladder: 5,
    techniques: ['regionSum'],
    practice: [{ label: 'expert 문제 풀기', difficulty: 'expert' }],
    load: () => import('../../../content/kakuro/06-region.mdx'),
  },
  {
    slug: 'routine',
    no: 7,
    title: '풀이 순서와 연습 루틴',
    summary: '한 판을 시작하는 순서, 흔한 실수, 한 판 전체 풀이 재생',
    techniques: [],
    practice: [
      { label: 'easy 문제 풀기', difficulty: 'easy' },
      { label: 'hard 문제 풀기', difficulty: 'hard' },
    ],
    load: () => import('../../../content/kakuro/07-routine.mdx'),
  },
]

/** slug → 문서 */
export function findKakuroDoc(slug: string | undefined): KakuroDoc | undefined {
  return KAKURO_DOCS.find((d) => d.slug === slug)
}

/** 기법 → 그 기법을 설명하는 문서 */
export function docForKakuroTechnique(technique: KakuroTechniqueId): KakuroDoc | undefined {
  return KAKURO_DOCS.find((d) => d.techniques.includes(technique))
}
