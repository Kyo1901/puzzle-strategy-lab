/**
 * 체스 학습 문서 목록 (plan.md 11.4). 영역별로 묶어 목차·목록에 보여 준다.
 * 본문은 src/content/chess/*.mdx 에 있고, 문서를 열 때 지연 로드한다.
 * 3a-1: 기본 이론·오프닝(1~6) / 3a-2: 전술(7~11) / 3a-3: 전략·엔드게임(12~13)
 */
import type { MDXContent } from 'mdx/types'
import type { DocGroup, LearnDocMeta, PracticeLink } from '../../../components/learn/LearnLayout'
import { PUZZLE_THEMES, THEME_IDS } from '../../../core/chess/puzzleData'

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
  {
    slug: 'tactics',
    no: 7,
    area: '전술',
    title: '전술 입문과 포크',
    summary: '전술 찾는 순서(체크·잡기·위협), 네 가지 포크',
    practice: [],
    load: () => import('../../../content/chess/07-tactics.mdx'),
  },
  {
    slug: 'pins',
    no: 8,
    area: '전술',
    title: '핀·스큐어·디스커버드',
    summary: '한 줄 위의 두 기물, 비켜서며 여는 공격, 더블 체크',
    practice: [],
    load: () => import('../../../content/chess/08-pins.mdx'),
  },
  {
    slug: 'mates',
    no: 9,
    area: '전술',
    title: '메이트 패턴',
    summary: '백랭크, 스머더드, 아나스타시아, 아라비안, 래더, 레갈',
    practice: [],
    load: () => import('../../../content/chess/09-mates.mdx'),
  },
  {
    slug: 'motifs',
    no: 10,
    area: '전술',
    title: '그 밖의 모티프',
    summary: '수비수 제거, 끌어내기, 과부하, 중간 수 등 11가지',
    practice: [],
    load: () => import('../../../content/chess/10-motifs.mdx'),
  },
  {
    slug: 'practice',
    no: 11,
    area: '전술',
    title: '연습 문제 14개',
    summary: '판에서 직접 두는 전술·메이트 문제와 공부 순서',
    practice: [
      { label: '1수 메이트 퍼즐 (easy)', href: '/chess/puzzles?theme=mateIn1&difficulty=easy' },
      { label: '포크 퍼즐 (easy)', href: '/chess/puzzles?theme=fork&difficulty=easy' },
    ],
    load: () => import('../../../content/chess/11-practice.mdx'),
  },
  {
    slug: 'strategy',
    no: 12,
    area: '전략',
    title: '중반 전략 기초',
    summary: '폰 구조, 약한 칸과 전초기지, 열린 파일, 좋은·나쁜 비숍, 계획 세우기',
    practice: [],
    load: () => import('../../../content/chess/12-strategy.mdx'),
  },
  {
    slug: 'endgame',
    no: 13,
    area: '엔드게임',
    title: '엔드게임 기초',
    summary: '킹+퀸·킹+룩 메이트, 대립, 스퀘어 규칙, 루세나·필리도르',
    practice: [],
    load: () => import('../../../content/chess/13-endgame.mdx'),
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

/**
 * 문서 끝 연습 링크: 문서에 적은 링크 + 이 문서와 연결된 퍼즐 테마 (core/chess/puzzleData 의 doc 필드)
 * @param doc 문서
 */
export function practiceFor(doc: ChessDoc): PracticeLink[] {
  const themes = THEME_IDS.filter((id) => PUZZLE_THEMES[id].doc === doc.slug).map((id) => ({
    label: `${PUZZLE_THEMES[id].name} 퍼즐`,
    href: `/chess/puzzles?theme=${id}`,
  }))
  return [...doc.practice, ...themes]
}
