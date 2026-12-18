/**
 * 체스 학습 문서 목록 (plan.md 11.4). 영역별로 묶어 목차·목록에 보여 준다.
 * 본문은 src/content/chess/*.mdx 에 있고, 문서를 열 때 지연 로드한다.
 * 3a-1: 기본 이론·오프닝(1~6) / 3a-2: 전술(7~11) / 3a-3: 전략·엔드게임(12~13)
 */
import type { MDXContent } from 'mdx/types'
import type { DocGroup, LearnDocMeta, PracticeLink } from '../../../components/learn/LearnLayout'

/** 체스 학습 영역 */
export type ChessArea = '기본 이론' | '오프닝' | '전술' | '전략' | '엔드게임'

/** 체스 학습 문서 메타데이터 */
export interface ChessDoc extends LearnDocMeta {
  area: ChessArea
  /** 문서 끝 연습 링크 (퍼즐 트레이너·엔진 대국이 생기면 채운다) */
  practice: PracticeLink[]
  /** 본문 지연 로드 */
  load: () => Promise<{ default: MDXContent }>
}

export const CHESS_DOCS: readonly ChessDoc[] = [
  {
    slug: 'notation',
    no: 1,
    area: '기본 이론',
    title: '보드와 기보 읽기',
    summary: '파일·랭크, 기물 기호, 잡기·체크·캐슬링 표기',
    practice: [],
    load: () => import('../../../content/chess/01-notation.mdx'),
  },
  {
    slug: 'value',
    no: 2,
    area: '기본 이론',
    title: '기물 가치와 교환',
    summary: '1·3·3·5·9 점수표와 그 점수가 틀리는 순간',
    practice: [],
    load: () => import('../../../content/chess/02-value.mdx'),
  },
  {
    slug: 'principles',
    no: 3,
    area: '오프닝',
    title: '오프닝 5원칙과 큰 갈래',
    summary: '중앙·전개·캐슬링, 열린·반열린·닫힌 게임',
    practice: [],
    load: () => import('../../../content/chess/03-principles.mdx'),
  },
  {
    slug: 'white-openings',
    no: 4,
    area: '오프닝',
    title: '백 오프닝 4가지',
    summary: '이탈리안, 루이 로페즈, 퀸즈 갬빗, 런던 시스템',
    practice: [],
    load: () => import('../../../content/chess/04-white-openings.mdx'),
  },
  {
    slug: 'black-openings',
    no: 5,
    area: '오프닝',
    title: '흑 오프닝 4가지',
    summary: '카로칸, 프렌치, 시칠리안, 슬라브',
    practice: [],
    load: () => import('../../../content/chess/05-black-openings.mdx'),
  },
  {
    slug: 'traps',
    no: 6,
    area: '오프닝',
    title: '초보가 당하는 함정',
    summary: '스콜라 메이트, 풀스 메이트, 흔한 오프닝 실수',
    practice: [],
    load: () => import('../../../content/chess/06-traps.mdx'),
  },
]

/** 영역 순서 */
const AREAS: readonly ChessArea[] = ['기본 이론', '오프닝', '전술', '전략', '엔드게임']

/** 목차 묶음 (문서가 있는 영역만) */
export const CHESS_GROUPS: readonly DocGroup<ChessDoc>[] = AREAS.map((area) => ({
  title: area,
  docs: CHESS_DOCS.filter((doc) => doc.area === area),
})).filter((group) => group.docs.length > 0)

/** slug → 문서 */
export function findChessDoc(slug: string | undefined): ChessDoc | undefined {
  return CHESS_DOCS.find((doc) => doc.slug === slug)
}
