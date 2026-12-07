# plan.md — 퍼즐·전략 게임 학습 사이트

> STEP 2 산출물 · v4 (2026-12-07, 공개 저장소·GitHub Pages 반영, 승인 대기) · 근거: research.md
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
