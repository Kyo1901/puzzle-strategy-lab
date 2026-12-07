# plan.md — 퍼즐·전략 게임 학습 사이트

> STEP 2 산출물 · v6 (2026-12-07, 10절 Phase 2 스도쿠 상세 계획 승인) · 근거: research.md
> 저장소: `Kyo1901/puzzle-strategy-lab` (**Public, GPL-3.0**, 사용자 생성 대기)
> **승인 전 코드 작성 금지.** 피드백은 각 항목 아래 `> 메모:` 형태로 남겨 주세요.

## 0. 범위·결정 사항 (사용자 확정)
| 항목 | 결정 | 대안 |
|---|---|---|
| 1차 범위 | **확정: 스도쿠 → 체스 순서**, 가쿠로는 후순위 | — |
| 체스 구성 | **확정: 학습(기본 이론·오프닝·전술·전략·엔드게임) + 테마별 퍼즐 + PC 대전** | — |
| 저장소·배포 | **확정: Public + GPL-3.0, GitHub Pages** (GitHub Actions로 main push 시 자동 배포, Vite `base: '/puzzle-strategy-lab/'`) | Cloudflare Pages, Vercel |

## 1. 기술 선택과 근거

| 영역 | 선택 | 근거 | 기각한 대안 |
|---|---|---|---|
| 빌드 | **Vite 8** | 정적 산출물, 빠른 HMR | Next.js: SSR·서버 불필요, 구조 과함 |
| UI | **React 19 + TypeScript** | 강의 스택 일치, 보드 상태 타입 안전성 | Svelte: 생태계(체스 보드 컴포넌트) 작음 |
| 라우팅 | **React Router 7** (`createHashRouter`) | GitHub Pages에서 새로고침 404 없이 동작 | TanStack Router: 1인 소규모엔 과함 |
| 상태 | **Zustand** + `persist` | 보드 상태·실행취소 스택을 컴포넌트 밖에서 관리, 보일러플레이트 적음 | Redux Toolkit: 과함 / Context: 잦은 리렌더 |
| 저장 | **IndexedDB (`idb-keyval`)** | 풀이 기록 누적량이 localStorage 5MB 한도를 넘을 수 있음 | Dexie: 쿼리 필요 시 Phase 4에서 교체 |
| 학습 문서 | **MDX** (`@mdx-js/rollup`) | 문서 안에 예제 보드 컴포넌트 삽입 | 순수 Markdown: 인터랙티브 예제 불가 |
| 스타일 | **CSS Modules** + CSS 변수 | 의존성 없음, 보드 그리드에 CSS Grid 직접 사용 | Tailwind: 보드 셀 스타일은 조건 클래스 과다 |
| 체스 규칙 | **chess.js 1.4.x** | 사실상 표준, 타입 내장 | 직접 구현: 비용 대비 이득 없음 |
| 체스 보드 | **react-chessboard** | React 친화, MIT | chessground: 성능 우수하나 GPL·명령형 API |
| 체스 엔진 | **stockfish (WASM, lite single-thread)** | 브라우저 단독 실행, SharedArrayBuffer(COOP/COEP 헤더) 불필요 | multi-thread 빌드: 헤더 설정 필요 |
| 테스트 | **Vitest** | Vite 설정 공유, 솔버 단위 테스트 핵심 | Jest: 별도 설정 필요 |

## 2. 아키텍처

```mermaid
flowchart TB
  subgraph UI[UI 계층 · React]
    R[라우터] --> LP[학습 페이지<br/>MDX]
    R --> PP[풀이 페이지<br/>게임별 보드]
    R --> DP[기록 대시보드]
  end
  subgraph CORE[코어 계층 · 순수 TS]
    GM[GameModule<br/>공통 인터페이스]
    SD[sudoku/] --- GM
    KK[kakuro/] --- GM
    CH[chess/] --- GM
  end
  subgraph WK[Web Worker]
    GEN[생성·등급 판정]
    SF[Stockfish]
  end
  PP --> GM
  GM -->|postMessage| GEN
  CH -->|UCI| SF
  PP --> ST[(IndexedDB<br/>기록·진행판)]
  DP --> ST
```

범례: UI 계층 = React 의존 / 코어 계층 = React 비의존(테스트 대상) / Worker = 무거운 연산

흐름
1. 라우터가 `/:game/learn`, `/:game/play/:difficulty`, `/stats`로 분기
2. 풀이 페이지는 `GameModule`을 통해 문제 요청 → 퍼즐은 Worker에서 생성/등급 판정
3. 사용자 입력은 코어의 `validate`/`hint`로 검증 → 결과를 Zustand 스토어에 반영
4. 완료 시 IndexedDB에 기록 저장 → 대시보드에서 집계

## 3. 디렉터리 구조

```
puzzle-strategy-lab/
├─ index.html
├─ vite.config.ts
├─ src/
│  ├─ main.tsx / App.tsx / routes.tsx
│  ├─ core/
│  │  ├─ types.ts              # GameModule, Difficulty 등 공통 타입
│  │  ├─ sudoku/
│  │  │  ├─ board.ts           # 비트마스크 후보 관리
│  │  │  ├─ techniques/        # nakedSingle.ts, hiddenSingle.ts, pairs.ts, xWing.ts ...
│  │  │  ├─ logicalSolver.ts   # 기법 순차 적용 → 최고 기법 = 난이도
│  │  │  ├─ bruteSolver.ts     # 유일해 검사(해 2개에서 중단)
│  │  │  └─ generator.ts
│  │  ├─ kakuro/
│  │  │  ├─ combos.ts          # (길이, 합) → 가능한 숫자 조합 테이블
│  │  │  ├─ solver.ts
│  │  │  └─ puzzles/*.json     # 사전 문제 세트
│  │  └─ chess/
│  │     ├─ puzzleSet.ts       # Lichess 퍼즐 JSON 로드·레이팅·테마(fork, pin, endgame 등) 필터
│  │     ├─ openings.ts        # 오프닝 트리(ECO 코드·수순) 탐색, 학습 모드에서 수순 연습
│  │     └─ engine.ts          # Stockfish Worker 래퍼(UCI)
│  ├─ workers/puzzle.worker.ts
│  ├─ store/                   # Zustand 스토어 (게임별)
│  ├─ features/
│  │  ├─ sudoku/  (SudokuBoard.tsx, Cell.tsx, NumberPad.tsx)
│  │  ├─ kakuro/  (KakuroBoard.tsx)
│  │  ├─ chess/   (PuzzleTrainer.tsx, EngineGame.tsx)
│  │  └─ stats/   (StatsPage.tsx)
│  ├─ content/                 # 학습 문서 MDX
│  │  ├─ sudoku/01-basics.mdx, 02-singles.mdx, 03-pairs.mdx, 04-x-wing.mdx
│  │  ├─ kakuro/01-basics.mdx, 02-magic-blocks.mdx
│  │  └─ chess/
│  │     ├─ 01-basics/      # 기물 이동·가치, 체크메이트 패턴, 기보 표기(SAN)
│  │     ├─ 02-openings/    # 오프닝 원칙 + 주요 오프닝(이탈리안, 스페인, 시실리안, QGD 등)
│  │     ├─ 03-tactics/     # 포크·핀·스큐어·디스커버드·디플렉션·백랭크
│  │     ├─ 04-strategy/    # 폰 구조, 약한 칸, 오픈 파일, 좋은/나쁜 비숍
│  │     └─ 05-endgames/    # 기본 메이트, 오포지션, 루세나·필리도어
│  └─ lib/storage.ts           # idb-keyval 래퍼
├─ scripts/extract-lichess.ts  # 퍼즐 CSV → 레이팅 구간별 JSON 추출(빌드 전 1회)
└─ tests/                      # 솔버·생성기·조합표 단위 테스트
```

## 4. 핵심 구현 스니펫

### 4.1 공통 모듈 인터페이스 (`src/core/types.ts`)
```ts
/** 난이도 단계. 퍼즐은 필요 기법, 체스는 레이팅 구간으로 매핑한다. */
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

/**
 * 모든 게임 모듈이 구현하는 공통 계약.
 * @template P 문제 타입, @template S 진행 상태 타입
 */
export interface GameModule<P, S> {
  id: 'sudoku' | 'kakuro' | 'chess';
  /** 난이도에 맞는 문제를 반환한다(생성 또는 세트에서 추출). */
  getPuzzle(difficulty: Difficulty): Promise<P>;
  /** 현재 상태가 규칙을 위반하는지 검사한다. */
  validate(puzzle: P, state: S): ValidationResult;
  /** 다음에 적용할 기법과 대상 칸을 반환한다(학습용 힌트). */
  hint(puzzle: P, state: S): Hint | null;
}
```

### 4.2 스도쿠 후보 비트마스크 (`src/core/sudoku/board.ts`)
```ts
/** 1~9 후보를 9비트로 표현: bit(n-1) = 숫자 n 가능 */
export const ALL = 0b1_1111_1111;

/** 칸 index(0~80)가 속한 행·열·박스의 동료 칸 목록을 미리 계산한다. */
export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const r = Math.floor(i / 9), c = i % 9;
  const br = r - (r % 3), bc = c - (c % 3);
  const set = new Set<number>();
  for (let k = 0; k < 9; k++) {
    set.add(r * 9 + k);                                   // 같은 행
    set.add(k * 9 + c);                                   // 같은 열
    set.add((br + Math.floor(k / 3)) * 9 + bc + (k % 3)); // 같은 박스
  }
  set.delete(i);
  return [...set];
});
```

### 4.3 기법 기반 난이도 판정 (`logicalSolver.ts`)
```ts
/** 쉬운 기법부터 순서대로 시도. 적용된 기법 중 최고 단계가 난이도가 된다. */
const TECHNIQUES: Technique[] = [nakedSingle, hiddenSingle, nakedPair, pointing, xWing, xyWing];

export function grade(grid: Grid): { difficulty: Difficulty; steps: Step[] } {
  let maxLevel = 0;
  const steps: Step[] = [];
  while (!isSolved(grid)) {
    // 가장 쉬운 기법 하나만 적용하고 처음부터 다시 시도(사람의 풀이 순서 모사)
    const step = TECHNIQUES.map(t => t.find(grid)).find(Boolean);
    if (!step) return { difficulty: 'expert', steps }; // 기법으로 못 풀면 최상위
    apply(grid, step);
    steps.push(step);
    maxLevel = Math.max(maxLevel, step.level);
  }
  return { difficulty: LEVEL_TO_DIFFICULTY[maxLevel], steps };
}
```

### 4.4 가쿠로 조합 테이블 (`src/core/kakuro/combos.ts`)
```ts
/** key = `${length}-${sum}`, value = 가능한 숫자 집합 비트마스크 목록 */
export const COMBOS = new Map<string, number[]>();
for (let mask = 1; mask < 1 << 9; mask++) {   // 511개 부분집합 전수 열거
  let len = 0, sum = 0;
  for (let d = 0; d < 9; d++) if (mask & (1 << d)) { len++; sum += d + 1; }
  const key = `${len}-${sum}`;
  COMBOS.set(key, [...(COMBOS.get(key) ?? []), mask]);
}
// 조합이 1개뿐인 key = "고유 조합(magic block)" → 학습 문서 표로도 자동 생성
```

### 4.5 Stockfish 래퍼 (`src/core/chess/engine.ts`)
```ts
/** 난이도 → Stockfish Skill Level(0~20)과 탐색 깊이 매핑 */
const LEVEL = { easy: [2, 4], medium: [8, 8], hard: [14, 12], expert: [20, 18] } as const;

export function createEngine() {
  const worker = new Worker('/stockfish/stockfish-lite-single.js'); // public/ 에 복사
  return {
    bestMove(fen: string, d: Difficulty): Promise<string> {
      const [skill, depth] = LEVEL[d];
      return new Promise(resolve => {
        worker.onmessage = e => {
          const m = /^bestmove (\S+)/.exec(e.data);
          if (m) resolve(m[1]);
        };
        worker.postMessage(`setoption name Skill Level value ${skill}`);
        worker.postMessage(`position fen ${fen}`);
        worker.postMessage(`go depth ${depth}`);
      });
    },
  };
}
```

## 5. 난이도 매핑

| 난이도 | 스도쿠 (최고 필요 기법) | 가쿠로 (사전 세트 태그) | 체스 퍼즐 레이팅 |
|---|---|---|---|
| easy | Single만 | 5×5~7×7 | ~1200 |
| medium | Pair/Triple, Pointing | 8×8~10×10 | 1200~1600 |
| hard | X-Wing, Swordfish | 11×11~13×13 | 1600~2000 |
| expert | XY-Wing 이상 / 기법 미해결 | 14×14 이상 | 2000+ |

## 6. 구현 단계 (Phase별 PR 1개)

| Phase | 범위 | 완료 기준 |
|---|---|---|
| 1 | 프로젝트 셋업, 라우팅, 레이아웃, storage, CI(Vitest), 배포 연결, 라이선스 고지(LICENSE·THIRD_PARTY_NOTICES.md·rollup-plugin-license·사이트 라이선스 페이지) | 배포 URL 접속·테스트 통과 |
| 2 | 스도쿠: 보드 UI(메모·실행취소), 솔버·생성기·등급, 힌트, 학습 문서 4편 | 난이도별 생성 + 힌트 동작, 솔버 테스트 |
| 3a | 체스 학습: 인터랙티브 예제 보드 컴포넌트(MDX 삽입), 5개 영역 학습 문서 | 각 영역 문서에서 예제 수순 재생 |
| 3b | 체스 퍼즐: Lichess 추출 스크립트, 테마(학습 영역과 연결)·레이팅별 트레이너 | 문서 → 해당 테마 퍼즐 바로가기 |
| 3c | PC 대전: Stockfish Worker, 난이도 4단계, 기보 저장·되돌리기 | 엔진 대국 완주 |
| 4 | 기록 대시보드 | 기법별·테마별 통계 |
| 5 (후순위) | 가쿠로: 조합표, 솔버, 사전 세트, 보드 UI, 학습 문서 2편 | 세트 문제 풀이·검증 |

> 메모(사용자, 12-07): Public + GPL-3.0 선택 → 배포를 GitHub Pages로 변경.
> 메모(사용자, 12-07): 체스는 기본 이론·오프닝·전술·전략·엔드게임 학습 + 퍼즐 + PC 대전, 웹 배포 희망 → Phase 3을 3a~3c로 분리, Phase 1에 배포 포함.
> 메모(사용자, 12-07): "일단 스도쿠 그다음 체스" → 가쿠로는 Phase 5로 이동. `GameModule` 인터페이스는 유지해 나중에 추가 비용을 줄인다.

## 7. 트레이드오프·리스크
1. **스도쿠 생성 시간**: 고난도(hard/expert)는 랜덤 생성 후 등급이 맞을 때까지 재시도 → 수 초 소요 가능. Worker로 UI 블로킹은 피하되, 느리면 빌드 시 미리 생성한 풀(JSON)로 보완.
2. **가쿠로 사전 세트 출처**: 저작권 있는 문제 복사 불가 → 직접 생성 스크립트(느려도 무방, 오프라인 실행)로 만든 세트 사용.
3. **Lichess 퍼즐 DB**: 원본 CSV 수백 MB → 저장소에는 추출 결과(난이도당 500문제 내외, 수백 KB)만 커밋.
4. **GPL**: 저장소를 GPL-3.0 공개로 두어 Stockfish 배포 의무를 충족. Phase 1에서 LICENSE·THIRD_PARTY_NOTICES.md·사이트 라이선스 페이지 구성.
5. **SPA 라우팅 on GitHub Pages**: 새로고침 시 404 발생 → `HashRouter` 사용 또는 `404.html` 리다이렉트. 단순성을 위해 `createHashRouter` 채택 (URL에 `#/` 포함되는 트레이드오프).
6. **학습 콘텐츠 저작권**: 직접 작성한 글만 사용, 책·사이트 문장 복제 금지.

## 8. 미결 질문
- 학습 문서는 Claude 초안 → 사용자 검수 방식으로 진행해도 되는지

## 9. 디자인 방향 (v5, 승인됨)

> 메모(사용자, 12-07): "웹 페이지를 모던한 디자인으로" → 아래 방향 제안.

### 9.1 스타일링 도구
| 선택 | 근거 | 기각한 대안 |
|---|---|---|
| **CSS Modules + 디자인 토큰(CSS 변수) 유지** | Phase 1 구조 그대로 확장. 보드(9×9 그리드, 체스판)는 조건부 스타일이 많아 클래스 조합보다 변수·Grid가 명확 | Tailwind v4: 빠르지만 보드 셀 조건 클래스가 길어짐 / shadcn/ui: Tailwind 의존 |
| **Radix Primitives (필요 컴포넌트만)** | 다이얼로그·탭·툴팁의 접근성을 직접 구현하지 않음, 스타일 없음 | MUI: 무겁고 머티리얼 룩 고정 |
| **lucide-react 아이콘** | 일관된 선 아이콘, 트리 셰이킹 | 이모지: 플랫폼별로 모양 다름 |

### 9.2 비주얼 언어 (권장안: 미니멀 다크 우선)
- **톤**: 도구형 앱(Linear·Lichess 계열)처럼 정돈된 미니멀. 장식보다 보드가 주인공.
- **컬러**: 중립 회색 스케일 + 포인트 1색(인디고 `#6366f1` 계열). 의미 색은 정답(초록)·오류(빨강)·힌트(앰버) 3가지로만 제한.
- **다크 모드**: 시스템 설정 따름 + 헤더 토글(설정은 localStorage 저장). 퍼즐 장시간 풀이를 고려해 다크 팔레트를 우선 튜닝.
- **타이포**: 본문 Pretendard Variable(한글 가독성), 숫자·기보 JetBrains Mono(고정폭 정렬). 자체 호스팅(woff2)으로 외부 CDN 의존 제거.
- **레이아웃**: 상단 고정 헤더(반투명 블러) + 게임 화면은 "보드 | 사이드 패널(힌트·기법 설명·타이머)" 2단, 모바일은 1단 스택.
- **컴포넌트**: 카드 radius 12px, 1px 보더 + 아주 약한 그림자, 호버 시 살짝 떠오름. 홈은 게임별 일러스트 대신 미니 보드 미리보기(실제 보드 컴포넌트 축소 렌더).
- **모션**: 150~200ms ease-out 전환만 사용, `prefers-reduced-motion` 존중.
- **접근성**: 대비 WCAG AA, 키보드만으로 스도쿠 입력(방향키·숫자키) 가능.

### 9.3 적용 범위·순서
1. Phase 1 후속 PR(1.5): 토큰 재정의, 폰트, 헤더·푸터·홈 카드·다크 토글 리디자인
2. Phase 2 이후: 각 보드 컴포넌트가 같은 토큰 사용

### 9.4 트레이드오프
- 폰트 자체 호스팅으로 첫 로딩 +약 300KB(서브셋 시 감소) ↔ 외부 CDN 의존 없음
- 다크 우선 튜닝이라 라이트 모드는 상대적으로 단순한 팔레트

## 10. Phase 2 상세 계획 — 스도쿠 (v6, 승인됨)

> 참고 자료: 사용자 아티팩트 「스도쿠 논리 기법 가이드」(https://claude.ai/artifact/VY9qA6iRb7DvFafq1m2vm3).
> 이 가이드의 **기법 사다리·용어·표기·도해 규칙**을 엔진·힌트·학습 문서의 기준으로 삼는다.

### 10.1 가이드에서 가져오는 규칙
| 가이드 내용 | 사이트 반영 |
|---|---|
| 칸 표기 `R3C7`, 유닛·피어·후보·확정/제거 용어 | 힌트 메시지·학습 문서·코드 주석에 동일 용어 사용 (`cellName(i) → "R3C7"`) |
| 풀이 사다리 1~5단계, "하나라도 생기면 1단계부터 다시" | `logicalSolver`가 같은 순서로 기법을 시도하고 매 진전 후 처음부터 재시작 |
| 기법 표(히든/네이키드 싱글, 포인팅, 클레이밍, 네이키드·히든 페어/트리플(쿼드), X-윙, 소드피시, XY-윙, 스카이스크래퍼) | 구현 기법 목록 = 이 표 그대로 |
| 도해 색 규칙(확정 칸=강조 채움, 근거 칸=옅은 강조+테두리, 제거 후보=빨강 취소선, 연결선) | 힌트 하이라이트와 학습 예제 보드에 같은 시각 언어 적용 (사이트 토큰 색으로) |
| 13장 "실제 풀이 기록" (전문가·익스트림 Level 1) | 학습 문서의 "따라 풀기" 예제 퍼즐로 사용 |

### 10.2 난이도 = 필요한 최고 기법 (가이드 사다리 기준)
| 난이도 | 최고 필요 기법 | 가이드 단계 |
|---|---|---|
| easy | 히든·네이키드 싱글 | 1 |
| medium | 포인팅·클레이밍, 네이키드·히든 페어 | 2~3 |
| hard | 트리플·쿼드, X-윙 | 3~4 |
| expert | 소드피시, XY-윙, 스카이스크래퍼 | 5 |

구현 기법으로 끝까지 못 푸는 퍼즐은 **생성 단계에서 버린다** (학습 사이트이므로 "추측이 필요한 문제"는 내지 않음).

### 10.3 파일 구성
```
src/core/sudoku/
├─ grid.ts            # 81칸 값 + 후보 비트마스크, PEERS/UNITS 사전 계산, cellName()
├─ techniques/
│  ├─ types.ts        # Technique, Step { technique, level, placements, eliminations, evidence }
│  ├─ singles.ts      # nakedSingle, hiddenSingle
│  ├─ intersections.ts# pointing, claiming
│  ├─ subsets.ts      # naked/hidden pair·triple·quad (공통 조합 탐색)
│  ├─ fish.ts         # xWing, swordfish (size 파라미터 공유)
│  ├─ xyWing.ts
│  └─ skyscraper.ts
├─ logicalSolver.ts   # 사다리 순서 적용·재시작 → { solved, steps, maxLevel }
├─ bruteSolver.ts     # 비트마스크 백트래킹(MRV), 해 2개 발견 시 중단 → 유일해 검사
├─ generator.ts       # 완성판 생성 → 대칭 제거 → 유일해·등급 확인 → 목표 난이도까지 재시도
├─ hint.ts            # Step → 3단계 힌트(기법 이름 → 영역 강조 → 정확한 제거/확정)
└─ module.ts          # GameModule<SudokuPuzzle, SudokuState> 구현
src/workers/sudoku.worker.ts      # 생성·등급 판정을 메인 스레드 밖에서
src/features/sudoku/
├─ SudokuBoard.tsx / Cell.tsx      # CSS Grid 9×9, 후보 3×3 미니 그리드
├─ NumberPad.tsx / Toolbar.tsx     # 값·메모 모드, 지우기, 실행 취소/다시 실행, 자동 후보
├─ HintPanel.tsx                   # 사이드 패널: 힌트 단계, 기법 설명 링크, 타이머
├─ ExampleBoard.tsx                # 학습 문서용 읽기 전용 보드(하이라이트·취소선·연결선)
└─ useSudokuGame.ts                # Zustand 스토어: 상태·히스토리·자동 저장(storage.ts)
src/content/sudoku/                # MDX 학습 문서 (가이드 목차 기반)
tests/sudoku/                      # 기법별 고정 퍼즐 테스트, 솔버·생성기·힌트 테스트
```

### 10.4 핵심 설계
- **후보 표현**: 칸당 9비트 마스크. 유닛별 "숫자 → 가능한 칸" 비트맵도 함께 계산해 히든 계열·피시 탐색을 O(유닛 수)로.
- **Step 구조**: 모든 기법이 `{ placements, eliminations, evidence(근거 칸·후보), lines(연결선) }`를 반환 → 힌트 UI와 ExampleBoard가 그대로 그림.
- **생성 전략**: 무작위 완성판 → 180° 대칭으로 칸 제거 → 유일해 유지 확인 → 등급 판정. hard/expert는 확률이 낮아 Worker에서 시간 제한(예: 3초) 내 반복, 실패 시 **빌드 때 미리 만든 퍼즐 풀(JSON, 난이도별 200개)**에서 꺼냄.
- **입력 UX**: 키보드(방향키·1~9·Backspace·N=메모 토글), 같은 숫자 강조, 피어 영역 옅은 강조, 규칙 위반 즉시 빨강 표시(설정으로 끌 수 있음).
- **힌트 3단계** (가이드의 "찾는 단서" 열 활용): ① "포인팅을 찾아보세요" + 학습 문서 링크 → ② 관련 박스·줄 강조 → ③ 정확한 제거 후보 표시. 힌트 사용 횟수는 기록에 저장.
- **기록**: 완료 시 난이도·시간·힌트 수·사용 기법 목록 저장 → Phase 4 대시보드의 "기법별 숙련도" 데이터.

### 10.5 학습 문서 (MDX, 가이드 목차 기반)
1. 읽는 법과 용어 2. 풀이 순서 한눈에 보기 3. 싱글 4. 포인팅과 클레이밍 5. 페어·트리플·쿼드 6. X-윙 7. 소드피시 8. XY-윙 9. 스카이스크래퍼 10. 연습 루틴과 흔한 실수
- 각 문서 끝에 "이 기법이 필요한 문제 풀기" 버튼 → 해당 기법이 최고 기법인 퍼즐로 이동.
- 가이드 본문은 사용자 본인 저작물이므로 옮겨 쓰되, 그림은 ExampleBoard로 다시 그려 다크 모드·상호작용(단계별 재생)을 지원.
- 가이드 10장(이중위치·이중값 그래프)·11장(그 밖의 기법)은 설명만 옮기고 엔진 구현은 후속.

### 10.6 PR 분할
| PR | 범위 | 완료 기준 |
|---|---|---|
| 2a | 코어 엔진: grid, 기법 10종, 논리·브루트 솔버, 생성기, 등급, 힌트 + 테스트 | 기법별 테스트 통과, 난이도별 생성 성공률 측정 결과 첨부 |
| 2b | 풀이 화면: 보드·입력·메모·실행 취소·힌트 패널·타이머·자동 저장·Worker | `/sudoku/play/:difficulty`에서 끝까지 풀이 가능 |
| 2c | 학습 문서 10편 + ExampleBoard + MDX 설정 | `/sudoku/learn`에서 문서 열람, 문제 바로가기 |

### 10.7 트레이드오프
- 기법 기반 생성은 brute-force 생성보다 느림 → Worker + 사전 생성 풀로 보완.
- 쿼드·소드피시까지 구현해도 일부 익스트림 퍼즐은 체인 기법이 필요 → 해당 퍼즐은 제외(학습 목적 우선), 체인 기법은 후속 단계.
- Zustand·MDX는 이 Phase에서 처음 도입(plan 1절 선택 그대로).

### 10.8 Phase 2c 구현 메모 (계획 대비 세부 결정)
- 라우트: `/sudoku/learn` (목록), `/sudoku/learn/:docId` (문서). 해시 라우터 안에서 기법 앵커는 `#/sudoku/learn/x-wing#xWing` 형태. 예전 링크 `/sudoku/learn#xWing` 은 해당 문서로 넘긴다.
- 예제 판은 MDX 안에서 가이드 표기(`R3C7:5`, `r3 c7 b3`, `R3C4-R3C6`)로 적는다 (`src/features/sudoku/learn/notation.ts`). 그림은 "판 상태 → 근거 → 결론" 단계 재생, 후보 칸은 "제거 전/후" 전환.
- 문서 10편: 가이드 1~9장 + 12장. 10편(연습 루틴)에 13장(풀이 기록)·10장(그래프·컬러링)·11장(그 밖의 기법)을 요약해 넣었다.
- "직접 풀어 보기": `/sudoku/play/:difficulty?technique=xWing` (그 기법이 최고 기법인 퍼즐) / `?example=guide-extreme-1` (가이드 익스트림 Level 1 시작 판, 엔진으로 유일해·expert 확인).
- 난이도별 풀에는 소드피시·쿼드·히든 트리플이 최고 기법인 퍼즐이 거의 없어 `src/data/sudoku-technique-pool.json` (스크립트 `npm run pool:sudoku-techniques`)으로 보충.
