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

## 11. Phase 3 상세 계획 — 체스 (v7, 승인 대기)

> 참고 자료: 사용자 아티팩트 「체스 오프닝 가이드」(https://claude.ai/artifact/YNuAKwPvTdXfdwzPCHZt5F, 15장).
> 텍스트 추출본: `/mnt/project-files/puzzle-site/chess-guide-extract.md`.
> 가이드는 **기보·기물 가치·오프닝·함정·전술·메이트·연습 문제**까지 다룬다. **중반 전략과 엔드게임은 가이드에 없으므로** 직접 새로 쓴다(책·사이트 문장 복제 금지, 모든 수순은 chess.js 테스트로 검증).

### 11.1 기술 선택 (plan 1절 확정안을 최신 버전으로 재확인, 2026-12-18)
| 영역 | 선택 | 이유 | 대안·트레이드오프 |
|---|---|---|---|
| 규칙·SAN/FEN | **chess.js 1.4.0** (BSD-2) | 합법 수·체크메이트·PGN 처리 표준, 타입 내장 | 직접 구현: 이득 없음 |
| 보드 UI | **react-chessboard 5.12** (MIT, React 19 peer) | 드래그·터치·화살표·칸 강조 내장 → 문서 예제·퍼즐·대국에 **한 컴포넌트**로 통일 | chessground(GPL, 명령형 API, Lichess 품질) / 자체 SVG 보드: 문서용은 가볍지만 드래그·터치 구현 비용 큼 |
| 엔진 | **stockfish 19.0.2 `lite-single`** (GPL-3.0, js+wasm 약 1.7MB) | 교차 출처 격리 헤더 불필요(GitHub Pages에서 설정 불가), 사람보다 충분히 강함 | full(94MB) 과대 / multi-thread: COOP·COEP 헤더 필요 → Pages 불가 |
| 퍼즐 데이터 | **Lichess 퍼즐 DB** (CC0) 추출본 | 테마·레이팅 태그가 붙은 400만+ 문제, 라이선스 제약 없음 | 직접 제작: 양 부족 |

- 엔진 파일은 `node_modules/stockfish/…/stockfish-19-lite-single.{js,wasm}`을 빌드 때 `public/engine/`로 복사(작은 Vite 플러그인), **대국 화면에 들어갈 때만** Worker로 로드 → 다른 화면 번들 영향 0.
- 보드 색은 사이트 토큰(`--board-light`, `--board-dark`, 이미 global.css에 있음) 사용, 다크/라이트 자동.

### 11.2 구조
```mermaid
flowchart LR
  MDX[학습 문서 MDX] --> EX[ChessExample<br/>수순 재생]
  MDX --> PZ[ChessPuzzle<br/>문서 속 문제]
  EX --> BD[ChessBoard<br/>react-chessboard 래퍼]
  PZ --> BD
  TR[PuzzleTrainer 3b] --> BD
  GAME[EngineGame 3c] --> BD
  BD --> CJ[chess.js]
  TR --> PJ[(Lichess 추출 JSON<br/>테마별 청크)]
  GAME --> W[engine.ts<br/>UCI 래퍼] --> SF[[Stockfish Worker<br/>lite-single]]
```
```
src/core/chess/
├─ notation.ts       # "c4-f7:g" 화살표·"e4 d5" 강조 표기 파서, SAN 수순 → 위치 목록(chess.js)
├─ puzzle.ts         # 퍼즐 정답 판정(메이트 수는 다른 메이트도 정답), 상대 응수 자동 진행
├─ engine.ts         # Stockfish Worker 래퍼: init/newGame/bestMove(fen, level), 취소
└─ levels.ts         # 난이도 → 엔진 설정, 퍼즐 레이팅 구간
src/features/chess/
├─ ChessBoard.tsx            # 공통 보드 (방향·화살표·강조·마지막 수·체크 표시)
├─ learn/ChessExample.tsx    # MDX: fen|moves, arrows, highlight → ⏮ ◀ ▶ ⏭ + 클릭 가능한 기보
├─ learn/ChessPuzzle.tsx     # MDX: 직접 두는 문제 (정답·힌트·정답 보기)
├─ learn/docs.ts             # 문서 목록·영역 그룹·연습 링크 (스도쿠 docs.ts 패턴 재사용)
├─ puzzles/PuzzleTrainer.tsx # 3b
└─ play/EngineGame.tsx       # 3c
src/content/chess/*.mdx      # 학습 문서
scripts/extract-lichess-puzzles.ts   # 3b
```
- 스도쿠 학습 화면(목차·문서·연습 버튼·해시 앵커)을 **게임 공용 레이아웃으로 일반화**: `LearnLayout`(목차 그룹 지원) + 게임별 `docs.ts`. 스도쿠 쪽 동작은 그대로(테스트 유지).

### 11.3 MDX 예제 표기 (스도쿠와 같은 방식)
```mdx
<ChessExample
  label="이탈리안 게임 수순"
  moves="e4 e5 Nf3 Nc6 Bc4 Bc5"
  arrows="c4-f7:g c5-f2:b"
>
  초록은 백 비숍이 f7을, 파랑은 흑 비숍이 f2를 겨냥합니다.
</ChessExample>

<ChessPuzzle fen="r3k3/8/8/8/8/8/5PPP/6K1 b - - 0 1" solution="Ra1#" goal="한 수로 체크메이트">
  킹 앞 폰이 길을 막고 있습니다. (백랭크 메이트)
</ChessPuzzle>
```
```ts
/**
 * SAN 수순을 위치 목록으로 바꾼다. 불법 수가 있으면 예외 → 문서 렌더링 테스트에서 바로 드러남.
 * @param moves 공백으로 나눈 SAN ("e4 e5 Nf3")
 * @param fen 시작 위치 (생략 시 초기 배치)
 */
export function replay(moves: string, fen?: string): { fens: string[]; sans: string[]; lastMoves: [string, string][] }
```
- 화살표 색은 의미 3가지만: `g`(내 공격·계획, 초록) `b`(상대 쪽, 파랑) `r`(체크·위협, 빨강) — 가이드와 동일, 범례 표시.
- 문서 속 문제는 **판에서 직접 둔다**: 틀리면 "다시", 맞으면 상대 응수 자동 → 끝나면 해설 공개. 힌트 1단계 = 모티프 이름, 2단계 = 움직일 기물 강조.

### 11.4 학습 문서 (5개 영역, 13편)
| 영역 | 문서 | 출처 |
|---|---|---|
| 기본 이론 | 1 기보와 보드 읽기 · 2 기물 가치와 교환 | 가이드 1·2장 |
| 오프닝 | 3 오프닝 5원칙과 큰 갈래 · 4 백 오프닝 4가지 · 5 흑 오프닝 4가지 · 6 초보가 당하는 함정 | 가이드 3~7장 |
| 전술 | 7 전술 입문과 포크 · 8 핀·스큐어·디스커버드 · 9 메이트 패턴 · 10 그 밖의 모티프 · 11 연습 문제 14개(직접 두기) | 가이드 8~14장 |
| 전략 | 12 중반 전략 기초: 폰 구조(고립·중첩·통과 폰), 약한 칸·전초기지, 열린 파일, 좋은/나쁜 비숍, 계획 세우기 | **새로 작성** |
| 엔드게임 | 13 엔드게임 기초: 기본 메이트(K+Q, K+R 대 K), 킹과 폰(대립·스퀘어 규칙), 룩 엔드게임 원칙(룩은 폰 뒤, 루세나·필리도르 개요) | **새로 작성** |
- 가이드 15장(학습 순서)은 목록 화면 머리말과 11편 끝에 넣는다.
- 가이드 문제 12 해설의 "흑은 나이트와 퀸을…"은 위치상 "백은"이 맞아 보여 **수정해 옮긴다**(원본 아티팩트는 건드리지 않음).
- 각 문서 끝 "직접 풀어 보기": 3a에서는 문서 속 문제, 3b 이후 해당 테마 퍼즐(`/chess/puzzles?theme=fork`), 3c 이후 "엔진과 이 오프닝으로 두기"(`/chess/play?fen=…`).

### 11.5 3b 퍼즐 트레이너
- Lichess CSV(`PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,…`)에서 품질 필터(Popularity ≥ 80, NbPlays ≥ 1000, RD ≤ 80) 후 **학습 문서와 연결된 테마**(fork, pin, skewer, discoveredAttack, doubleCheck, backRankMate, smotheredMate, anastasiaMate, arabianMate, mateIn1, mateIn2, hangingPiece, deflection, attraction, endgame 계열 등 약 20개) × 4 레이팅 구간 × 30문제 ≈ 2,400문제, 테마별 JSON 청크(지연 로드).
- 난이도 = 레이팅 구간: easy < 1200 · medium 1200–1600 · hard 1600–2000 · expert ≥ 2000.
- Lichess 형식상 Moves의 **첫 수는 상대 수** → 자동으로 둔 뒤 사용자 차례. 메이트 테마는 다른 메이트 수도 정답 처리.
- 기록: 테마별 정답률·연속 정답을 IndexedDB에 저장(Phase 4 대시보드 데이터).
- ⚠ 세션 샌드박스는 `database.lichess.org` 접속이 막혀 있음 → 3b 시작 때 ① 환경 허용 요청(카드) 또는 ② GitHub Actions 수동 워크플로에서 내려받아 추출 결과를 PR로 올리는 방식 중 택1. ①이 단순, ②는 재현성(누구나 재생성 가능)이 장점.

### 11.6 3c PC 대전
- 색 선택(백/흑/무작위), 난이도 4단계, 되돌리기(내 수+엔진 수 한 쌍), 기권, 무승부 판정(chess.js), PGN 복사·저장, 진행 자동 저장(새로고침 후 이어 두기).
```ts
/** 난이도 → Stockfish 설정. Skill Level(0~20)과 생각 시간으로 조절 (UCI_Elo 하한 1320은 입문자에게 너무 강함) */
export const ENGINE_LEVELS: Record<Difficulty, { skill: number; movetimeMs: number; depth?: number }> = {
  easy:   { skill: 0,  movetimeMs: 100, depth: 1 },
  medium: { skill: 5,  movetimeMs: 300 },
  hard:   { skill: 12, movetimeMs: 700 },
  expert: { skill: 20, movetimeMs: 1500 },
}
```
- 선택 기능(시간 남으면): 대국 후 엔진 분석으로 "큰 실수(??)" 표시.

### 11.7 PR 분할
| PR | 범위 | 완료 기준 |
|---|---|---|
| 3a-1 | 보드·예제·문서 속 문제 컴포넌트, 학습 레이아웃 공용화, 문서 1~6 (기본 이론·오프닝) | 문서에서 수순 재생, 모든 수순 chess.js 검증 테스트 |
| 3a-2 | 문서 7~11 (전술·메이트·연습 문제 14개) | 14문제 직접 풀이, 정답 판정 테스트 |
| 3a-3 | 문서 12~13 (전략·엔드게임, 새 글) | 예제 검증, 사용자 검수 |
| 3b | Lichess 추출 스크립트·퍼즐 트레이너·테마 연결 | 테마/난이도별 풀이·기록 |
| 3c | Stockfish Worker·대국 화면·라이선스 고지 갱신 | 4단계 대국 완주, 엔진 파일 지연 로드 확인 |

### 11.8 트레이드오프·리스크
- react-chessboard는 문서 예제(정적)에도 쓰므로 무겁다 → 학습·퍼즐·대국 화면을 **라우트 단위 지연 로드**로 분리해 홈·스도쿠 번들에 영향 없게 함.
- 전략·엔드게임은 가이드가 없어 내가 쓴 초안을 **사용자가 검수**(3a-3을 별도 PR로 둔 이유).
- Stockfish GPL-3.0 → 저장소가 GPL-3.0이라 호환. THIRD_PARTY_NOTICES·라이선스 페이지에 엔진·소스 링크 추가.
- Lichess 데이터는 CC0이지만 출처를 고지(예의 차원).
