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
| 4 | 기록 대시보드 (상세: 12절) | 기법별·테마별 통계 |
| 5 | 가쿠로 (상세: 14절) — 조합표·솔버·문제 세트, 풀이 화면, 학습 문서 7편 | 세트 문제 풀이·검증 |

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

## 11. Phase 3 상세 계획 — 체스 (v7, 승인됨·완료)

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

## 12. Phase 4 상세 계획 — 기록 대시보드 (v8, 승인됨·구현 PR #11·#12)

> 메모(사용자, 12-19): "시작해줘" → 계획 작성. 승인 전 코드 없음.

### 12.1 현재 저장 중인 데이터 (main 기준 조사)
| 출처 | 저장 키 | 내용 | 빈 곳 |
|---|---|---|---|
| 스도쿠 완료 | `record:<시각>:<난수>` (`SolveRecord`) | 난이도, 소요 시간, 힌트 수, 완료 시각 | **사용 기법이 없음** → 10.4절의 "기법별 숙련도"를 만들 수 없음 |
| 체스 퍼즐 | `value:chess:puzzle-stats` | 테마별 시도·정답·연속·최고 연속 (누계만) | 시각·난이도 없음 → 추이·난이도별 정답률 불가 |
| PC 대전 | `value:chess:game-results` (`GameResult[]`) | 난이도, 색, 승/패/무, 수 수, 종료 시각 | 충분 |

→ 기록 형식을 **뒤로 호환되게 조금 넓히고**(4a), 그 위에 화면을 만든다(4b). 기존 기록은 그대로 읽힌다(새 필드는 모두 선택값).

### 12.2 데이터 보강 (4a)
```ts
/** storage.ts — 스도쿠 기록에 사용 기법 추가 (선택값: 예전 기록엔 없음) */
export interface SolveRecord {
  game: GameId
  difficulty: Difficulty
  durationMs: number
  hintsUsed: number
  finishedAt: number
  /** 이 문제를 논리로 풀 때 필요한 기법 (puzzle.techniques 복사) */
  techniques?: string[]
}

/** puzzleStats.ts — 퍼즐 시도 로그 (추이·난이도별 정답률용). 최근 1,000건만 유지 */
export interface PuzzleAttempt {
  id: string            // Lichess 퍼즐 id
  theme: PuzzleTheme
  difficulty: Difficulty
  clean: boolean        // 실수 없이 정답 (isClean 과 같은 기준)
  hints: number
  at: number            // epoch ms
}
// 키: value:chess:puzzle-log — 기존 puzzle-stats(누계)는 그대로 두고 로그를 추가로 쌓는다.
```
- 스도쿠 "기법 숙련도" 정의: 기법 T가 필요했던 완료 문제 수, 그중 **힌트 없이** 푼 비율, 평균 시간. (힌트가 어느 기법에서 나왔는지까지 세는 것은 4단계 힌트 구조상 가능하지만 범위가 커져 제외 — 12.6)
- `GameResult` 타입·키를 `src/features/chess/play/gameResults.ts`로 분리해 대시보드에서 import (EngineGame 컴포넌트 파일에서 타입을 끌어오지 않도록).

### 12.3 집계 모듈 (순수 함수, 테스트 대상)
`src/features/stats/aggregate.ts`
```ts
/** 스도쿠: 난이도별 완료 수·최고/중앙값 시간·평균 힌트 */
export function sudokuByDifficulty(records: SolveRecord[]): Record<Difficulty, DifficultySummary>
/** 스도쿠: 기법별 숙련도 (기법 사다리 순) */
export function techniqueMastery(records: SolveRecord[]): TechniqueRow[]
/** 체스 퍼즐: 테마별 정답률 (누계 + 로그의 최근 20건 정답률) */
export function themeAccuracy(stats: PuzzleStats, log: PuzzleAttempt[]): ThemeRow[]
/** PC 대전: 난이도별 승/무/패 */
export function engineRecord(results: GameResult[]): Record<Difficulty, WDL>
/** 최근 N일 날짜별 활동 수 (스도쿠 완료 + 퍼즐 시도 + 대국) */
export function dailyActivity(input: ActivityInput, days: number, now: number): DayCount[]
```
- 날짜 경계는 **사용자 로컬 시간** 기준(`toLocaleDateString` 대신 연·월·일 직접 계산으로 테스트 고정).

### 12.4 화면 구성 (`/stats`, 탭 없이 한 페이지 세로 배치)
```mermaid
flowchart TB
  A["요약 타일<br/>완료·정답률·전적"] --> B["최근 12주 활동<br/>날짜별 칸 그림"]
  B --> C["스도쿠<br/>난이도·기법"]
  B --> D["체스 퍼즐<br/>테마별 정답률"]
  B --> E["PC 대전<br/>난이도별 전적"]
  F["기록 관리<br/>내보내기·가져오기·초기화"]
```
1. **요약 타일 4개**: 스도쿠 완료 수, 퍼즐 정답률, 대국 전적(승-무-패), 연속 활동 일수.
2. **활동 그림**: 최근 12주 × 7일 칸, 하루 활동 수를 인디고 농도 4단계로. (원형·도넛 차트는 쓰지 않음)
3. **스도쿠**: 난이도 4행 표(완료 수·최고 기록·중앙값·평균 힌트) + 기법별 숙련도 가로 막대(기법 사다리 순, "힌트 없이 푼 비율"), 각 행에서 해당 학습 문서·`?technique=` 연습으로 바로가기.
4. **체스 퍼즐**: 테마 20개 가로 막대(정답률, 시도 수 표기), 정답률 낮은 3개를 "다시 연습" 링크(`/chess/puzzles?theme=`)로 강조. 난이도별 정답률 4칸.
5. **PC 대전**: 난이도 4행 × 승/무/패 누적 막대 + 최근 10판 목록(색·결과·수 수·날짜).
6. **기록 관리**: JSON 내보내기/가져오기(기기 이동·백업), 전체 초기화(확인 대화상자). IndexedDB는 브라우저에만 있어 지우면 복구 불가라 백업 수단이 필요.
- 기록이 없으면 각 영역에 빈 상태 문구 + 해당 화면으로 가는 링크.

### 12.5 기술 선택: 차트 라이브러리 없이 SVG·CSS 직접 구현 (권장)
| 안 | 장점 | 단점 |
|---|---|---|
| **직접 구현 (권장)** | 의존성 0, 번들 증가 수 KB, 토큰 색·다크 테마 그대로, 막대·칸 그림 정도라 코드량 적음 | 축·툴팁 등을 직접 만들어야 함 |
| Recharts | 선언형, 툴팁·반응형 내장 | gzip 약 100KB+, 다크 테마 스타일 덮어쓰기 필요, 이 정도 그림엔 과함 |
| Chart.js | 가볍고 성능 좋음 | Canvas라 접근성(스크린리더)·CSS 토큰 연동이 불편 |
- 필요한 그림이 **가로 막대·누적 막대·날짜 칸**뿐이라 직접 구현이 합리적. 각 그림에 `aria-label`과 숫자 텍스트를 함께 둬 색만으로 정보를 전달하지 않음.
- 색: 인디고(주 지표) + 중립 회색(배경 트랙), 대전 결과만 승/무/패 3색 + 범례.

### 12.6 파일
```
src/features/stats/
  aggregate.ts          집계 순수 함수
  loadAll.ts            모든 출처를 한 번에 읽기 (+ 내보내기/가져오기/초기화)
  StatsDashboard.tsx    페이지 본체 (default export, 지연 로드)
  parts/SummaryTiles.tsx · ActivityGrid.tsx · BarList.tsx · WdlBar.tsx
  Stats.module.css
src/pages/StatsPage.tsx  ComingSoon → lazy(StatsDashboard)
src/lib/storage.ts       SolveRecord.techniques?, exportAll/importAll/clearAll
src/features/sudoku/useSudokuGame.ts   addRecord 에 techniques 추가
src/features/chess/puzzles/puzzleStats.ts  PuzzleAttempt 로그
src/features/chess/play/gameResults.ts  GameResult 타입·키 분리
tests/stats/aggregate.test.ts · dashboard.test.tsx · storage-backup.test.ts
```

### 12.7 PR 분할
| PR | 범위 | 완료 기준 |
|---|---|---|
| 4a | 기록 형식 보강(스도쿠 기법, 퍼즐 로그, GameResult 분리) + 집계 함수 + 테스트 | 예전 형식 기록도 집계됨, 집계 테스트 통과 |
| 4b | 대시보드 화면 + 내보내기/가져오기/초기화 + 스크린샷 | fake-indexeddb로 채운 기록이 화면에 표시, 백업 왕복 테스트 |

### 12.8 트레이드오프·리스크
- **예전 기록**: Phase 2~3 동안 쌓인 스도쿠 기록엔 기법이 없어 숙련도에서 빠진다(화면에 "기법 정보 없는 기록 N건" 표시). 체스 퍼즐 누계는 그대로 쓰지만 추이·난이도별 정답률은 4a 이후 시도부터.
- **힌트 기법 단위 집계 제외**: "어떤 기법에서 막혔는가"는 더 정확한 지표지만 스도쿠 힌트 이력을 기록에 넣어야 해 범위가 커짐 → 필요하면 후속.
- **로그 크기**: 퍼즐 로그 1,000건 상한(약 100KB 이하). 넘으면 오래된 것부터 버림(누계 puzzle-stats는 계속 유지).
- **가져오기 검증**: JSON 형식·버전 필드를 확인하고, 덮어쓰기 전에 확인을 받는다. 병합이 아니라 **교체** 방식(단순성 우선).

## 13. Phase 4+ 상세 계획 — 인터랙티브 시각화 (v9, 승인됨·구현 PR #13·#14·#15)

> 메모(사용자, 12-20): "대시보드나 도해, 다이어그램 등을 … 인터렉티브하게 할 수 있나" → "체스가 끝난 거라면 이걸 진행해줘". 가쿠로(Phase 5) 앞에 끼워 넣는다.

### 13.1 현재 상태 (조사)
| 대상 | 지금 | 빈 곳 |
|---|---|---|
| 체스 학습 예제 51개·문제 32개 | 수순 재생(이전/다음), 화살표·강조 | 충분 → 이번 범위에서 제외 |
| 스도쿠 학습 도해 `ExampleBoard` 10개 | 판 → 근거 → 결론 3단계 넘기기 | 도해 한 장면만 있음. **실제 퍼즐 한 판을 처음부터 끝까지** 기법 단위로 따라가는 도구가 없음 |
| `/stats` 대시보드 (PR #12) | 정적 막대·칸, `title` 툴팁 | 기간 선택 없음, 시간에 따른 **추이** 없음, 활동 칸을 키보드로 못 읽음, 표 보기 없음 |
| 학습 목차 | 문서 카드 목록 | 기법끼리의 순서·관계와 **내 숙련도**를 한눈에 보는 그림이 없음 |

"플러그인·스킬"은 사이트에 설치하는 것이 아니라 **만들 때 쓰는 설계 규칙**으로 사용한다: `dataviz`(차트 형태·색 검증·툴팁 규칙), `diagram-design`(도해 배치). 사이트에는 외부 차트 라이브러리를 추가하지 않는다(12.5 결정 유지).

### 13.2 4c — 대시보드 인터랙션 (PR #12 위에)
1. **기간 선택** (차트 위 한 줄): 4주 · 12주 · 전체. 모든 영역의 집계가 같은 기간을 따른다(`aggregate.ts` 함수에 `since` 필터 추가 — 순수 함수 유지).
2. **활동 칸**: 칸에 마우스를 올리거나 **방향키로 이동**하면 그날의 내역(스도쿠 n · 퍼즐 n · 대국 n)을 칸 위 툴팁으로 표시. 그리드는 roving tabindex(탭 한 번으로 진입, 방향키 이동).
3. **추이 차트 2개** (SVG 직접 구현, 축 하나 규칙):
   - 퍼즐 정답률 — 주별 꺾은선(시도 3건 미만 주는 점 생략), 십자선 + 툴팁(주, 정답률, 시도 수).
   - 스도쿠 풀이 시간 — 난이도별 주간 중앙값 꺾은선 4개, 끝에 이름 직접 표기 + 범례, 범례 클릭으로 난이도 켜고 끄기(색은 난이도에 고정 — 꺼도 다른 선 색이 바뀌지 않음).
4. **표 보기 전환**: 각 차트 오른쪽 위 "표" 버튼 → 같은 데이터를 표로(스크린리더·인쇄용).
5. 막대에도 hover/focus 툴팁(지금의 `title` 대체).
```ts
/** aggregate.ts — 주 단위 묶음 (월요일 시작, 로컬 날짜) */
export function weeklyPuzzleAccuracy(log: PuzzleAttempt[], weeks: number, now: number): WeekPoint[]
export function weeklySudokuMedian(records: SolveRecord[], weeks: number, now: number): Record<Difficulty, WeekPoint[]>
/** 기간 필터: since 이후 기록만 */
export function withinPeriod<T>(rows: T[], at: (row: T) => number, since: number): T[]
```
- 색: 난이도 4색은 dataviz 검증기를 라이트·다크 모두 통과하는 조합만 쓴다(검증 결과를 PR에 첨부).

### 13.3 4d — 스도쿠 풀이 재생기
- `SolveReplay` 컴포넌트: 퍼즐 하나를 `solveLogically`로 풀어 **단계 목록**을 만들고, 각 단계를 `ExampleBoard`와 같은 표기(근거=채운 원, 제거=빨강 취소선, 연결선)로 그린다.
- 조작: 처음 · 이전 · 다음 · 끝 버튼, **단계 슬라이더**, 자동 재생(1초 간격, 재생/정지), 키보드 ←/→.
- **기법 칩**: 이 판에 쓰인 기법 목록 → 누르면 그 기법이 처음 나온 단계로 이동(예: "X-윙 단계로").
- 아래 패널: 단계 번호/전체, 기법 이름(학습 문서 링크), 설명, 확정·제거 목록.
- 놓는 곳:
  1. 학습 문서 10 "루틴"에 `<SolveReplay puzzle="…" />`로 가이드의 두 판 삽입 (지금은 기법 순서 표만 있음).
  2. 풀이 화면에서 **다 푼 뒤** "풀이 과정 다시 보기" 버튼 → 방금 푼 문제를 재생.
- 성능: 단계 계산은 한 번(`useMemo`), 각 단계의 판 상태는 앞 단계에서 이어 계산해 배열로 보관(81칸 × 수십 단계라 메모리 문제 없음).

### 13.4 4e — 학습 지도 (기법 사다리 · 체스 영역 지도)
- **스도쿠 기법 사다리**: 사다리 1~5단계를 왼쪽→오른쪽 열로, 기법 14개를 노드(박스)로 배치하고 "먼저 익힐 것 → 다음" 화살표로 연결. 노드 색 농도 = 내 숙련도(힌트 없이 푼 비율, 기록 없으면 회색 테두리만). 노드에 hover/focus → 숙련도·푼 문제 수, 클릭 → 해당 문서.
- **체스 영역 지도**: 5개 영역(기본 이론 → 오프닝 → 전술 → 전략 → 엔드게임) 열에 문서 13편 노드, 전술·메이트 문서 노드에는 연결된 퍼즐 테마의 정답률을 작은 막대로 표시.
- 위치: 각 게임의 학습 목차(`/sudoku/learn`, `/chess/learn`) 위쪽, 대시보드 각 영역 끝에 "학습 지도 보기" 링크.
- 배치는 데이터(`docs.ts`의 순서·사다리 단계)에서 계산하는 고정 격자 → 노드 위치가 바뀌지 않음.

### 13.5 파일
```
src/features/stats/parts/LineChart.tsx · ChartTooltip.tsx · PeriodFilter.tsx · TableToggle.tsx   (4c)
src/features/stats/aggregate.ts  weekly*, withinPeriod 추가                                       (4c)
src/features/sudoku/learn/SolveReplay.tsx · replay.ts(단계별 판 상태 계산)                          (4d)
src/features/sudoku/learn/ExampleBoard.tsx  그리기 부분을 BoardSvg 로 분리해 재생기와 공유           (4d)
src/content/sudoku/10-routine.mdx · src/features/sudoku/SudokuPlay.tsx                           (4d)
src/components/learn/LearnMap.tsx (공용 노드·화살표 SVG) · sudoku/learn/ladderMap.ts · chess/learn/areaMap.ts (4e)
tests/stats/trend.test.ts · tests/sudoku/replay.test.tsx · tests/learn/map.test.tsx
```

### 13.6 PR 분할
| PR | 범위 | 완료 기준 |
|---|---|---|
| 4c | 기간 선택, 추이 차트 2개, 툴팁(마우스·키보드), 표 보기 | 기간 바꾸면 모든 영역 갱신, 키보드만으로 활동 칸 내역 읽기, 집계 테스트 |
| 4d | 풀이 재생기 + 문서 10 삽입 + 풀이 후 다시 보기 | 가이드 두 판을 끝까지 재생, 각 단계 판 상태가 솔버와 일치 |
| 4e | 기법 사다리·체스 영역 지도 | 노드 클릭 이동, 숙련도 반영, 노드 위치 고정 |

### 13.7 트레이드오프
- **직접 구현 유지**: 꺾은선 2개·노드 지도 정도는 SVG로 충분하고 번들·테마 일관성이 낫다. 대신 툴팁 위치 계산·키보드 이동을 직접 만들고 테스트한다.
- **재생기 vs 기존 도해**: 문서의 손으로 고른 `ExampleBoard`는 그대로 둔다(핵심 장면 설명용). 재생기는 "실제 판에서 언제 이 기법이 나오는가"를 보여 주는 보완재.
- **PR #12 의존**: 4c는 PR #12(대시보드) 코드를 고치므로 #12 머지 후 시작하거나 #12 위에 쌓는다. 4d·4e는 독립.
- **범위 밖**: 체스 대국 후 엔진 평가 그래프(대국마다 Stockfish 분석 필요, 무거움) — 원하면 후속.

## 14. Phase 5 상세 계획 — 가쿠로 (v10, 승인됨 12-20)

> 메모(사용자, 12-20): "가쿠로도 같은 방식으로 진행해줘" → 스도쿠와 같은 흐름(엔진 → 풀이 화면 → 학습 문서)에, Phase 4+의 기록·재생기·학습 지도를 처음부터 연결한다.

### 14.1 전제 (조사)
- 스도쿠·체스와 달리 **사용자 가이드 아티팩트가 없음**(아티팩트 목록 검색: 없음) → 학습 문서는 **직접 쓴 초안 + 사용자 검수**(체스 3a-3과 같은 방식). 가이드가 있으면 알려 주시면 그것을 기준으로 바꾼다.
- 이미 있는 것: `GameId 'kakuro'`, 홈 카드·미니 미리보기, plan 4.4 조합표 설계. 나머지는 새로 만든다.
- 재사용: GameModule 계약, storage(기록·진행), Zustand 패턴, LearnLayout·LearnMap, 풀이 재생기 구조(`SolveReplay` 의 조작부), 대시보드 집계.

### 14.2 규칙·표기
- 판: 흑칸(단서) + 백칸. 흑칸의 `아래합\오른쪽합` 이 그 방향 **런**(이어진 백칸 줄)의 합. 런 안에서 1~9 중복 없음.
- 칸 이름은 스도쿠와 같은 `R3C5`, 런 이름은 `R3C5→`(가로), `R3C5↓`(세로) — 단서 칸 기준.
- 문제 저장 형식 (JSON, 한 줄 문자열 배열):
```ts
/** "#"=빈 흑칸, "."=백칸, "17\\"=아래합 17, "\\24"=오른쪽합 24, "16\\9"=둘 다 */
export interface KakuroPuzzle {
  id: string
  size: [rows: number, cols: number]
  grid: string[][]        // 행 × 열 토큰
  solution: string         // 백칸만 행 우선으로 이은 숫자열
  difficulty: Difficulty
  techniques: KakuroTechniqueId[]
}
```

### 14.3 기법 사다리 (논리 솔버·등급·힌트·학습 문서가 함께 쓰는 기준)
| 단계 | 기법 id | 내용 | 난이도 |
|---|---|---|---|
| 1 | `uniqueCombo` | 고유 조합: 길이·합으로 숫자 집합이 하나뿐(예: 2칸 3 = {1,2}) | easy |
| 1 | `single` | 후보가 하나뿐인 칸 / 런에서 남은 1칸은 합에서 나머지를 뺀 값 | easy |
| 2 | `crossing` | 교차: 가로 런 조합 ∩ 세로 런 조합으로 칸 후보 줄이기 | easy |
| 3 | `requiredDigit` | 필수 숫자: 모든 조합에 든 숫자가 런에서 한 칸만 가능 → 확정 (숨은 단일) | medium |
| 3 | `comboElimination` | 조합 제거: 칸 후보와 맞지 않는 조합을 지워 런 전체 후보 갱신 | medium |
| 4 | `nakedSubset` | 런 안의 쌍·세 쌍 (스도쿠 네이키드 페어와 같은 원리) | hard |
| 4 | `sumBounds` | 합의 상·하한: 다른 칸 최소/최대 합으로 한 칸의 범위 제한 | hard |
| 5 | `regionSum` | 영역 합(이너·아우터): 막힌 영역의 가로합 − 세로합으로 한 칸 값 계산 | expert |
- 난이도 = 필요한 최고 단계 + 판 크기 (easy 6×6, medium 8×8, hard 10×10, expert 12×12 안팎). 구현된 기법으로 안 풀리는 판은 세트에서 제외(학습 목적 우선, 스도쿠 10.7과 같은 원칙).

### 14.4 문제 세트 — 오프라인 생성 (권장)
| 안 | 장점 | 단점 |
|---|---|---|
| **스크립트로 미리 생성해 JSON 커밋 (권장)** | 로드 즉시, 유일해·등급을 테스트로 고정, 저작권 문제 없음 | 세트 크기 제한(난이도당 40판 ≈ 수십 KB) |
| 브라우저 Worker 실시간 생성 | 무한한 문제 | 가쿠로 유일해 생성은 스도쿠보다 훨씬 느림(모양→채우기→유일해 검사 반복), 12×12 는 수 초~수십 초 |
- `scripts/generate-kakuro.ts`: ① 대칭 흑칸 모양 생성(런 길이 2~9, 고립 칸 없음) ② 런 중복 없이 숫자 채우기 ③ 단서 계산 ④ 브루트 솔버로 유일해 검사 ⑤ 논리 솔버로 등급 → 목표 난이도면 저장. 시드 고정으로 재현 가능.
- 저장: `src/data/kakuro/{easy,medium,hard,expert}.json` (난이도당 40판). 풀이 화면은 아직 안 푼 판부터 순서대로.

### 14.5 풀이 화면 (`/kakuro/play/:difficulty`)
- 보드: CSS Grid, 단서 칸은 대각선으로 나눠 아래합·오른쪽합 표시, 백칸은 값 또는 후보 3×3 메모.
- 입력: 클릭/방향키 이동, 1~9, Backspace, N=메모, 실행 취소/다시 실행, 자동 후보(조합 교차로 채우기).
- 규칙 위반 즉시 표시: 런 안 중복, 런이 다 찼는데 합 불일치, 부분합이 이미 초과.
- **조합 도우미 패널**(가쿠로 학습의 핵심): 선택 칸의 가로·세로 런에 대해 "길이 n, 합 s 의 가능한 조합"을 나열하고, 이미 놓인 숫자·메모와 맞지 않는 조합을 흐리게 표시.
- 힌트 3단계(기법 이름 → 런·영역 강조 → 정확한 확정/제거), 타이머, 자동 저장, 완료 시 기록(`SolveRecord` 에 game: 'kakuro', techniques) → 대시보드, "풀이 과정 다시 보기"(재생기).

### 14.6 학습 문서 (직접 작성, 사용자 검수) + 인터랙티브
1. 규칙과 읽는 법 2. 조합표와 고유 조합 3. 교차로 후보 줄이기 4. 필수 숫자와 조합 제거 5. 쌍과 합의 범위 6. 영역 합(이너·아우터) 7. 풀이 순서와 연습 루틴
- **조합 탐색기** (문서 2): 길이·합 슬라이더 → 가능한 조합 목록, 고유 조합 표는 `COMBOS` 에서 자동 생성(손으로 쓴 표 아님 → 오타 없음).
- **예제 판** `KakuroExample`: 스도쿠 `ExampleBoard` 처럼 "판 → 근거 → 결론" 단계 넘기기.
- **풀이 재생기**: 가쿠로판 `SolveReplay`(단계 슬라이더·기법 칩·다음 고급 기법) — 문서 7과 풀이 완료 화면.
- **학습 지도**: `LearnMap` 으로 기법 사다리 5단계(기법별 힌트 없이 푼 비율) — `/kakuro/learn` 위쪽.
- 대시보드: 스도쿠와 같은 "난이도별 기록 + 기법 숙련도" 영역을 가쿠로에도 추가, 활동 칸·추이·기간 필터에 포함.

### 14.7 파일
```
src/core/kakuro/
  combos.ts         길이×합 → 조합 비트마스크 (plan 4.4), 고유 조합 목록
  board.ts          파싱·런 계산·칸 이름·검증(중복·합)
  techniques/       uniqueCombo · single · crossing · requiredDigit · comboElimination · nakedSubset · sumBounds · regionSum
  logicalSolver.ts  사다리 순서 적용 → { solved, steps, techniques, difficulty }
  bruteSolver.ts    런 조합 기반 백트래킹, 해 2개에서 중단 → 유일해 검사
  hint.ts · module.ts (GameModule)
scripts/generate-kakuro.ts · src/data/kakuro/*.json
src/features/kakuro/  KakuroBoard · Controls · ComboHelper · HintPanel · KakuroPlay · useKakuroGame · learn/(docs, KakuroExample, ComboExplorer, KakuroReplay, ladderMap)
src/content/kakuro/01~07.mdx
tests/kakuro/  combos · board · techniques(기법별 고정 판) · solver · generator(세트 전수 검증) · play · learn
```

### 14.8 PR 분할
| PR | 범위 | 완료 기준 |
|---|---|---|
| 5a | 코어: 조합표·보드·기법 8종·논리/브루트 솔버·힌트 + 생성 스크립트 + 문제 세트 | 세트 전 문제 유일해·등급 일치 테스트, 기법별 고정 판 테스트, 생성 소요 시간 보고 |
| 5b | 풀이 화면: 보드·입력·메모·조합 도우미·힌트·저장·기록, 홈/게임 페이지 활성화, 대시보드 연결 | `/kakuro/play/:difficulty` 완주, 기록이 대시보드에 표시 |
| 5c | 학습 문서 7편 + 조합 탐색기·예제 판·재생기·학습 지도 | 문서 열람·예제 검증 테스트, **사용자 검수** |

### 14.9 트레이드오프·리스크
- **생성 시간**: 큰 판의 유일해 생성은 시도가 많다 → 오프라인이라 허용. 12×12 가 너무 느리면 expert 크기를 10×10으로 낮추고 기법(영역 합)으로 난이도를 맞춘다 — 5a 보고에 수치 첨부.
- **영역 합(5단계)** 구현이 가장 까다롭다(영역 찾기). 범위를 넘으면 expert 를 "4단계 + 큰 판"으로 정의하고 영역 합은 문서·예제만 먼저 — 그 경우 멈추고 보고.
- **학습 콘텐츠 검수**: 가이드가 없어 내 초안의 용어·설명을 사용자가 확인해야 함(5c).
- **대시보드 일반화**: 지금 집계가 `sudoku` 이름을 직접 쓰는 곳이 있어(예: ActivityInput) 게임별로 일반화하는 작은 리팩터가 5b에 포함된다.

## 15. Phase 6 상세 계획 — UI/UX 개편 "모눈 연습장" (v11, 승인됨 12-20)

근거: `redesign/research.md` · 시안 https://claude.ai/artifact/SvfB6yqg5fhziMzc9MCXSX (A안 선택, 12-20)
사용자 요청: "AI가 만든 티가 안 나게" + 나중에 설정 화면에서 B(클럽 테이블)·C(숫자 타일)도 고를 수 있게.

### 15.1 디자인 원칙
1. **종이 위의 연습**: 바탕은 모눈 종이, 사용자가 쓴 것은 잉크(파랑), 틀린 것은 빨간 연필. 색은 의미로만 쓴다.
2. **카드 대신 괘선**: 정보 묶음은 둥근 카드가 아니라 실선·점선 괘선과 여백으로 나눈다. 반경은 4px 이하.
3. **명조 제목 + 고딕 본문**: Hahmlet(제목·판 위 숫자), IBM Plex Sans KR(본문·UI). 모노 폰트는 기보·좌표(R3C6, e4)에만.
4. **영문 라벨·배지 제거**: `LEARN · PRACTICE · MASTER`, `STATS` 같은 대문자 eyebrow, `Phase N` 배지, `→` 붙은 링크 문구를 없앤다.
5. **위계 있는 조작부**: 숫자 패드가 주인공, 실행 취소·메모 등은 한 줄 보조 도구, 힌트는 판 옆 "여백 메모".
6. 그림자·블러·그라디언트 장식 없음. 움직임은 사용자 동작의 결과(힌트 펼침, 정답 확인)에만.

### 15.2 토큰 (src/styles/global.css 교체)
변수 **이름은 유지**해 모듈 CSS 수정량을 줄이고, 값만 바꾸며 몇 개를 추가한다.

| 토큰 | 라이트 (기본) | 다크 ("밤 연습장") | 용도 |
|---|---|---|---|
| `--color-bg` | `#F3F5F2` | `#141A24` | 종이 |
| `--color-surface` | `#FFFFFF` | `#1B2230` | 판·표 바탕 |
| `--color-surface-2` | `#E8ECE8` | `#232B3B` | 선택·호버 |
| `--color-border` | `#C9CFD8` | `#36415A` | 가는 괘선 |
| `--color-rule` (신규) | `#1B2433` | `#C9D1E0` | 굵은 괘선(헤더·3×3 경계) |
| `--color-text` | `#1B2433` (14.2:1) | `#E4E7EE` (14.1:1) | 본문 |
| `--color-text-muted` | `#586072` (5.8:1) | `#9AA3B5` (6.9:1) | 보조 |
| `--color-pencil` (신규) | `#6B7282` (4.8:1) | `#97A0B0` | 후보 숫자 |
| `--color-accent` = 잉크 | `#2448A8` (7.5:1) | `#8FB0FF` (8.2:1) | 링크·입력 숫자·주 버튼 |
| `--color-danger` = 빨간 연필 | `#B8321F` (5.5:1) | `#FF8A73` (7.6:1) | 오류만 |
| `--color-success` | `#1F7A52` | `#5BC99A` | 정답 |
| `--color-hint` | `#2448A8` 계열 메모 | 동일 | 힌트 강조 칸 |
| `--paper-grid` (신규) | `rgb(36 72 168 / .07)` | `rgb(160 180 220 / .06)` | 24px 모눈 |
| `--radius-sm`/`--radius` | `3px` / `4px` | | |
| `--shadow-card` | `none` | `none` | 제거 |
| `--font-display` (신규) | `'Hahmlet Variable', 'Noto Serif KR', serif` | | 제목·판 숫자 |
| `--font-sans` | `'IBM Plex Sans KR', system-ui, sans-serif` | | 본문 |

대비는 WCAG AA(본문 4.5:1) 기준으로 계산함. 체스판 `--board-light/dark` 는 `#EEF0EA`/`#8E9BB5`(라이트), `#C9CED8`/`#56627C`(다크)로 종이 톤에 맞춘다.

```css
/* 모눈 바탕: body 에만 한 번 */
body {
  background-color: var(--color-bg);
  background-image:
    linear-gradient(var(--paper-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--paper-grid) 1px, transparent 1px);
  background-size: 24px 24px;
}
```

### 15.3 스킨 확장 구조 (B·C를 나중에 붙일 자리)
- 축 2개로 분리: `data-skin="notebook|club|tiles"` (디자인) × `data-theme="light|dark"` (명암). 이번에는 `notebook` 만 구현.
- `src/styles/skins/notebook.css` 에 토큰 값, `global.css` 는 리셋·공통 규칙만. B·C 추가 = 파일 하나 + 설정 항목 하나.
- `src/lib/theme.ts` → `src/lib/appearance.ts` 로 확장:

```ts
/** 디자인 스킨 (설정 화면에서 선택, Phase 7) */
export type Skin = 'notebook' | 'club' | 'tiles'
/** 지금 빌드에 포함된 스킨 — 추가할 때 여기만 늘린다 */
export const AVAILABLE_SKINS: readonly Skin[] = ['notebook']
export const SKIN_STORAGE_KEY = 'psl-skin'

/** 저장된 스킨을 읽고, 없거나 빌드에 없는 값이면 기본 스킨 */
export function resolveSkin(): Skin {
  const v = localStorage.getItem(SKIN_STORAGE_KEY) as Skin | null
  return v && AVAILABLE_SKINS.includes(v) ? v : 'notebook'
}
```
- `index.html` 인라인 스크립트도 `data-skin` 을 첫 렌더 전에 적용(깜빡임 방지). 기존 `psl-theme` 키는 그대로 → 기존 사용자 설정 유지.
- 컴포넌트는 스킨 이름을 직접 읽지 않는다(토큰만 사용). 스킨마다 모양이 달라야 하는 곳(로고, 홈 히어로 그림)만 `<SkinSlot>` 대신 CSS 로 처리하는 것이 원칙.
- **설정 화면(/settings)과 B·C 스킨 구현은 Phase 7로 분리**(이번 범위 아님).

### 15.4 화면별 변경

**공통 레이아웃** (`Layout.tsx`, `Layout.module.css`)
- 헤더: 블러 sticky 제거 → 종이 위 일반 헤더, 아래 굵은 괘선 1.5px. 로고 = 보라 사각 아이콘 대신 Hahmlet 워드마크.
- 내비: 배경 알약 대신 활성 항목 밑줄(잉크색 2px). `기록` 아이콘 제거(텍스트 통일).
- 푸터: 가운뎃점 대신 `gap` 으로 띄운 세 링크.

**홈** (`HomePage.tsx`, `pages.module.css`)
- 히어로: 왼쪽 제목 "판을 읽는 연습장" + 설명 + **이어서 풀기**(저장된 `progress:sudoku/kakuro` 가 있으면 그 판으로, 없으면 "오늘 문제 풀기"), 오른쪽 실제 진행 중 판 미리보기(없으면 예시 판).
- 게임 카드 3장 → **목차** 리스트(1장 스도쿠 / 2장 체스 / 3장 가쿠로), 행마다 설명 + `배우기`·`풀기`(체스는 `퍼즐`·`PC 대전` 추가) 직접 링크 → 허브를 거치지 않고 바로 이동.
- `GAMES[].phase` 표시 제거(필드는 유지, UI에서만 안 씀).
- `MiniPreview` 는 모눈 스타일로 재작성(하드코딩 색 5곳 토큰화).

**게임 허브** (`GamePage.tsx`)
- 칩 나열 → 2단: 왼쪽 "배우기"(문서 목록 앞 5개 + 전체 보기), 오른쪽 "풀기"(난이도 4개를 괘선 행으로, 행마다 최근 기록 한 줄). 난이도 표기 한국어 병기: 입문(easy)·초급·중급·최강.

**스도쿠·가쿠로 풀이** (`Sudoku.module.css`, `Controls.tsx`, `HintPanel.tsx`, `Kakuro.module.css`)
- 판: 주어진 숫자 = Hahmlet 600 검정, 입력 숫자 = 잉크 파랑 400, 오류 = 빨간 연필 + 옅은 붉은 칸, 후보 = `--color-pencil`.
- 같은 숫자·행열 강조는 색 면 대신 옅은 잉크 틴트 1가지로 통일(현재 노랑·초록·보라 혼재).
- 조작부: 숫자 패드(3×3, 남은 개수 표시)를 크게, 실행 취소/다시/지우기/메모/자동 후보는 아이콘+짧은 글자 한 줄 툴바로 축소, 힌트는 판 오른쪽 **여백 메모**(잉크색 윗줄 + 단계 번호, 카드 테두리 없음).
- 상단 정보줄: `medium` 모노 배지 → "중급 · 12:40 · 힌트 1회"를 본문 서체로.

**학습 문서** (`LearnLayout.module.css`, `Learn.module.css`, `KakuroLearn.module.css`)
- 본문 폭 68자 내외, 제목 Hahmlet, 목차 사이드바는 괘선 리스트. 예제 판·재생기 버튼은 풀이 화면 툴바와 같은 스타일.
- eyebrow 제거(문서 번호가 실제 순서이므로 "3편" 같은 숫자만 유지).

**체스** (`Chess.module.css`, `ChessBoard.tsx`, `Puzzles.module.css`, `Play.module.css`)
- 보드 색 토큰 교체, 하이라이트 rgb 3곳 → 토큰(`--board-last`, `--board-check` 신규).
- 퍼즐·대전 패널 카드 → 괘선 패널. 정답/오답 표시는 잉크/빨간 연필.

**기록** (`Stats.module.css`, `StatsDashboard.tsx`, `parts/*`)
- KPI 4카드 → 한 줄 요약 표(괘선). 섹션 제목 Hahmlet, `STATS` eyebrow 제거.
- 차트 색: 값 = 잉크, 난이도 4색은 dataviz 검증기로 종이 배경에서 재검증 후 교체(`#d97706` 등 하드코딩 4곳 토큰화).

### 15.5 PR 분할
| PR | 브랜치 | 내용 | 검증 |
|---|---|---|---|
| 6a | `phase6a-tokens` | 폰트 교체(@fontsource-variable/hahmlet, @fontsource/ibm-plex-sans-kr 400·500·600, Pretendard·JetBrains Mono 제거 여부는 15.7), 토큰·스킨 구조, `appearance.ts`, index.html, 헤더·푸터, 하드코딩 색 24곳 토큰화 | typecheck·lint·test, 전 화면 라이트/다크 캡처 |
| 6b | `phase6b-home` | 홈 목차·이어서 풀기, 게임 허브, MiniPreview | 홈·허브 데스크톱/모바일 캡처 |
| 6c | `phase6c-play` | 스도쿠·가쿠로 풀이 화면, 힌트 여백 메모, 재생 화면 | 기존 테스트 + 풀이 화면 캡처 |
| 6d | `phase6d-learn-chess` | 학습 레이아웃 3종, 체스 보드·퍼즐·대전 | 문서·체스 화면 캡처 |
| 6e | `phase6e-stats` | 기록 페이지, 차트 색 재검증 | 대시보드 캡처, 대비 수치 |

각 PR 은 이전 PR 을 base 로 쌓고, 캡처는 `/mnt/project-files/puzzle-site/screens/redesign/` 에 저장.

### 15.6 트레이드오프
- **폰트 용량**: 한글 웹폰트 2종 → fontsource 의 unicode-range 분할로 실제 쓰는 글자 조각만 받음. Pretendard 대비 초기 로딩 소폭 증가 예상, 6a 보고에 빌드 크기 비교 첨부.
- **토큰 이름 유지 vs 의미 이름 재정의**: 이름 유지(`--color-accent` = 잉크)로 수정량을 크게 줄이는 대신, 이름과 의미가 조금 어긋남 → 주석으로 보완. 전면 재명명은 B·C 스킨 추가 때 필요하면 검토.
- **모눈 배경과 가독성**: 격자 대비 7%로 낮게 유지, 판·표는 흰 `--color-surface` 위에 올려 격자와 겹치지 않게.
- **기존 캡처·문서**: README 스크린샷은 6e 이후 교체.

### 15.7 확정 사항 (사용자 12-20: 모두 권장안)
1. 기본 명암: **시스템 설정 따름** (확정)
2. 난이도 표기: **한국어 병기** — 입문(easy)·초급(medium)·중급(hard)·최강(expert) (확정)
3. 기보·좌표용 모노 폰트: **JetBrains Mono 유지** (확정). Pretendard 는 6a에서 제거

## 16. Phase 7 상세 계획 — 설정 화면 + 스킨 "클럽 테이블"·"숫자 타일" (v12, 승인됨 12-20: 본문 글꼴도 스킨마다 변경)

근거: `puzzle-site/settings/research.md`. 시안: 디자인 캔버스 B·C.

### 16.1 원칙
- 컴포넌트 CSS는 건드리지 않고 **토큰으로만** 스킨을 나눈다. 스킨 차이 중 토큰으로 안 되던 것(바탕 무늬, 모서리, 칸 틈, 게임별 색, 제목 글꼴)은 새 토큰 6개로 흡수한다.
- 스킨은 기기 설정(localStorage)이다. 기록 백업(IndexedDB)과 섞지 않는다.
- 스킨 글꼴은 그 스킨을 고른 사용자만 내려받는다.
- Phase 6에서 정한 "AI 티" 금지 목록(영문 대문자 eyebrow, 같은 둥근 카드 반복, '→' 링크, 가운뎃점 나열)을 세 스킨 모두 지킨다.

### 16.2 새 토큰 (세 스킨 파일 모두 정의)

| 토큰 | 모눈 A | 클럽 B | 타일 C | 쓰는 곳 |
|---|---|---|---|---|
| `--font-display` | Hahmlet | Nanum Myeongjo | Do Hyeon | 제목, 판 숫자 |
| `--radius-sm` / `--radius` | 3 / 4px | 2 / 2px | 8 / 10px | 버튼, 패널 |
| `--page-texture` | 24px 모눈 | 펠트 결(SVG 노이즈, 3% 이하) | `none` | body 배경 |
| `--cell-gap` / `--cell-radius` | 0 / 0 | 0 / 0 | 3px / 6px | 스도쿠·가쿠로 판 칸 |
| `--game-sudoku/chess/kakuro` | 모두 잉크 | 모두 황동 | 파랑 / 초록 / 호박 | 홈 목차, 허브 제목 줄, 미니 미리보기 |

`global.css`의 `--font-display`, `--radius*`, 모눈 배경은 notebook.css로 옮긴다(값은 그대로라 A 화면은 바뀌지 않음).

> 구현 메모 (7c): 칸 틈만으로는 기존 칸 테두리가 남아 타일처럼 보이지 않아 `--cell-line`, `--box-line`, `--tile-shadow` 3개를 더했다. `--game-*`는 모눈·클럽에서 본문색(목차 모양 유지). 라이트 가쿠로 색은 대비 때문에 #7d5a07.

### 16.3 스킨 팔레트 (초안, 7b·7c에서 대비 계산 후 확정)

| 역할 | B 라이트 (카드 테이블) | B 다크 (펠트) | C 라이트 | C 다크 |
|---|---|---|---|---|
| bg | #ede6d3 크림 | #10261f 펠트 | #e6e8ec | #1a1d24 |
| surface | #f7f2e4 | #183329 | #ffffff | #20232b |
| text | #1a1410 | #ede6d3 | #20232b | #e6e8ec |
| accent | #24453a 펠트 초록 | #e2bc66 황동 | #2f5bd3 | #7d9cf0 |
| danger | #9b2c1c | #f08a6c | #c0392b | #ff8a73 |
| rule(굵은 선) | #5a3a22 호두나무 | #d4a94a 황동 | #20232b | #d7dae0 |
| 체스판 밝은/어두운 칸 | #ede6d3 / #3e5d51 | #c4ccbf / #24453a | #e6e8ec / #8a93a8 | #b9bdc6 / #454a57 |

본문 4.5:1, 굵은 글자·아이콘 3:1 미만인 쌍은 값을 조정한다. 차트 4색은 각 스킨 surface에서 `validate_palette.js`를 라이트·다크 모두 통과할 때까지 조정한다.

### 16.4 글꼴

| 스킨 | 제목 | 본문 | 로딩 |
|---|---|---|---|
| A 모눈 | Hahmlet | IBM Plex Sans KR | 지금처럼 정적 |
| B 클럽 | Nanum Myeongjo 400/700 | Gothic A1 400/500/700 | 스킨 선택 시 `import()` |
| C 타일 | Do Hyeon 400 | Noto Sans KR (variable) | 스킨 선택 시 `import()` |

```ts
// src/lib/appearance.ts (요지)
/** 스킨별 추가 글꼴. 모눈은 main.tsx 에서 정적으로 불러온다. */
const SKIN_FONTS: Partial<Record<Skin, () => Promise<unknown>>> = {
  club: () => Promise.all([
    import('@fontsource/nanum-myeongjo/400.css'),
    import('@fontsource/nanum-myeongjo/700.css'),
    import('@fontsource/gothic-a1/400.css'),
    import('@fontsource/gothic-a1/500.css'),
    import('@fontsource/gothic-a1/700.css'),
  ]),
  tiles: () => Promise.all([
    import('@fontsource/do-hyeon/400.css'),
    import('@fontsource-variable/noto-sans-kr'),
  ]),
}

/** 스킨 글꼴을 한 번만 불러온다. 실패해도 대체 글꼴로 보이므로 오류는 삼킨다. */
export function loadSkinFonts(skin: Skin): void {
  SKIN_FONTS[skin]?.().catch(() => {})
}
```

`main.tsx`가 시작할 때 `loadSkinFonts(resolveSkin())`를 부르고, `setSkin`도 같은 함수를 부른다. THIRD_PARTY_NOTICES.md에 두 글꼴 저작권 줄을 추가한다.

### 16.5 설정 화면 `/settings`

헤더 오른쪽 명암 토글 옆에 톱니 아이콘 링크(`aria-label="설정"`)를 둔다. 페이지 구성은 괘선으로 나눈 세 구역이다.

1. **디자인**: 라디오 그룹 3개. 각 항목은 그 스킨 토큰으로 칠한 작은 3×3 판 + 이름 + 한 줄 설명(예: "모눈 종이에 잉크로 쓰는 연습장"). 미리보기는 `data-skin`을 감싼 요소에 걸어 실제 토큰을 쓴다(스킨 CSS 선택자를 `:root[data-skin]`과 `[data-skin]` 둘 다 허용). 고르는 즉시 적용.
2. **명암**: 라디오 3개 — 시스템 설정 따르기 / 라이트 / 다크. "시스템"을 고르면 `psl-theme` 키를 지우고 시스템 값을 적용한다. 헤더 토글과 상태를 공유한다(작은 store 또는 `storage` 이벤트).
3. **기록 데이터**: 기존 /stats 하단의 JSON 내보내기·가져오기를 이 화면으로 옮기고, /stats에는 "백업은 설정에서" 링크만 남긴다. "모든 기록 지우기"를 추가하되 브라우저 확인 대화상자 + 지우기 전 자동 내보내기 제안.

```ts
// src/lib/appearance.ts 추가 (요지)
/** 명암 선택. 'system' 은 저장값을 지워 시스템 설정을 따른다. */
export type ThemeChoice = Theme | 'system'

/**
 * 명암 선택을 저장·적용한다.
 * @param choice 사용자가 고른 값
 */
export function setThemeChoice(choice: ThemeChoice): void {
  if (choice === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
  else localStorage.setItem(THEME_STORAGE_KEY, choice)
  applyTheme(resolveTheme()) // 시스템이면 matchMedia 값 적용
}
```

라우트는 `:gameId` 와일드카드보다 앞에 `{ path: 'settings', element: <SettingsPage /> }`.

### 16.6 PR 나누기

| PR | 브랜치 | 내용 | 확인 |
|---|---|---|---|
| 7a | `phase7a-settings` | 새 토큰 6개(A 값으로), global.css → notebook.css 이동, `/settings` 화면(디자인 항목은 모눈만 활성, B·C는 "준비 중" 없이 아예 숨김), 명암 3택, 백업 이동, 기록 지우기 | 테스트, A 화면 캡처가 Phase 6과 동일 |
| 7b | `phase7b-club` | `club.css` 라이트·다크, Nanum Myeongjo 지연 로딩, 허용 목록 추가 | 대비 계산표, 차트 검증, 주요 화면 7개 × 2명암 캡처 |
| 7c | `phase7c-tiles` | `tiles.css`, Do Hyeon, 칸 틈·게임별 색 | 같은 확인 |

7b·7c는 7a 위에 쌓는다. 캡처 스크립트는 스킨 × 명암 반복으로 확장해 `screens/settings/`에 저장한다.

### 16.7 테스트
- `appearance.test.tsx`: `setThemeChoice('system')`이 키를 지우고 시스템 값을 적용, 새 스킨이 저장·복원, 빌드에 없는 스킨 값은 기본으로.
- `index.html` 인라인 허용 목록과 `AVAILABLE_SKINS` 일치 검사(파일을 읽어 비교).
- `settings.test.tsx`: 라디오 선택 → `<html data-skin>` 변경, 기록 지우기 확인 취소 시 데이터 유지.
- 기존 백업 테스트는 위치만 /settings로 옮김.

### 16.8 트레이드오프
- **본문 글꼴도 스킨마다 (사용자 결정 12-20)**: 시안대로 Gothic A1·Noto Sans KR 사용. 해당 스킨을 고른 사용자만 `import()`로 받으므로 모눈 사용자의 용량은 늘지 않음. 7b·7c 보고에 스킨별 woff2 전송량 첨부.
- **토큰 6개 추가 vs 스킨별 컴포넌트 CSS 덮어쓰기**: 토큰 쪽이 스킨 4번째가 생겨도 파일 하나만 늘면 되지만, 타일처럼 모양이 크게 다른 스킨은 표현 폭이 좁다. 부족하면 7c에서 `[data-skin='tiles']` 덮어쓰기를 최소한으로 허용한다.
- **설정을 백업에 넣지 않음**: 다른 기기에 기록을 옮겨도 디자인은 그 기기 기본값. 단순하고 기기마다 다르게 쓸 수 있음.

### 16.9 확정 사항
1. 본문 글꼴: **스킨마다 바꿈 (확정)**
2. 백업 위치: **설정으로 옮기고 기록 페이지엔 링크 (확정)**
3. "모든 기록 지우기": **추가 (확정)**

### 16.10 추가 계획 7d — 게임별 디자인 (v12.1, 승인됨 12-20)

사용자 요청(12-20): 설정의 "디자인" 제목과 선택지 사이에 탭(공통 / 스도쿠 / 체스 / 가쿠로)을 두고, 탭마다 디자인을 따로 적용.

**동작**
- 공통 탭: 지금과 같음. 홈·기록·설정·라이선스 화면과, 게임별 값을 정하지 않은 게임에 쓰인다.
- 게임 탭: 맨 위에 "공통 설정 따르기"(기본) + 스킨 3종. 고르면 그 게임 화면(허브·학습·풀이·재생기·퍼즐·대전, 즉 `/sudoku/...` 같은 경로 전체)에서만 그 스킨이 적용된다.
- 명암(라이트/다크)은 탭 없이 공통 하나로 유지.
- 설정 화면 안에서는 탭을 바꿔도 화면 자체 스킨은 공통 값(미리보기로만 확인).

**저장·적용**
| 키 | 값 |
|---|---|
| `psl-skin` | 공통 스킨 (기존 그대로) |
| `psl-skin-sudoku` / `-chess` / `-kakuro` | 게임별 스킨, 없으면 공통 따르기 |

```ts
// src/lib/appearance.ts (요지)
/** 경로의 게임 id (해시 라우터 '#/sudoku/play/easy' → 'sudoku'), 게임 화면이 아니면 null */
export function gameFromPath(pathname: string): GameId | null

/**
 * 지금 화면에 적용할 스킨: 게임 화면이면 게임별 값 → 공통 값 순서.
 * @param game 현재 게임 (게임 화면이 아니면 null)
 */
export function resolveSkinFor(game: GameId | null): Skin
```
- `Layout`이 `useLocation()`으로 게임을 알아내 `<html data-skin>`을 바꾸고 해당 스킨 글꼴을 불러온다.
- `index.html` 인라인 스크립트도 `location.hash`에서 게임을 읽어 첫 화면부터 맞는 스킨을 적용(깜빡임 방지). 테스트로 appearance.ts 규칙과 일치 확인.

**설정 UI**: 탭은 `role="tablist"` 밑줄 탭(기존 퍼즐 난이도 탭과 같은 모양), 방향키 이동 지원. 게임 탭에서 "공통 설정 따르기" 줄에는 지금 공통 스킨 이름을 함께 표시.

**PR**: 7d `phase7d-per-game-skin`, #26 위에 쌓음. 테스트: 게임별 저장·해제, 경로 → 스킨 결정, 게임 화면 이동 시 `data-skin` 변경, 인라인 스크립트 규칙 일치.

**트레이드오프**: 게임마다 스킨이 다르면 헤더·바탕까지 화면 전체가 바뀌어 홈 ↔ 게임 이동 때 분위기가 확 바뀐다. 헤더만 공통으로 두는 방식은 스킨 토큰이 페이지 단위라 구조 변경이 커서 택하지 않음.
