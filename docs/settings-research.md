# Phase 7 리서치: 설정 화면 + 스킨 B·C

작성 2026-12-20, 기준 커밋 main `e7ae91a` (Phase 6 머지 직후). 코드 수정 없음.

## 1. 지금 구조 (Phase 6에서 미리 깔아 둔 것)

| 위치 | 현재 상태 | Phase 7에서 필요한 것 |
|---|---|---|
| `src/lib/appearance.ts` | `Skin = 'notebook' \| 'club' \| 'tiles'` 타입, `AVAILABLE_SKINS=['notebook']`, `resolveSkin`/`setSkin`(localStorage `psl-skin`) | 목록에 club·tiles 추가, 스킨별 폰트 지연 로드, 명암 "시스템 따르기" 해제 함수 |
| `index.html` 인라인 스크립트 | 첫 렌더 전 `data-skin`·`data-theme` 적용, 허용 목록 `['notebook']` 하드코딩 | 허용 목록 3개로, `AVAILABLE_SKINS`와 일치시키는 테스트 |
| `src/styles/skins/notebook.css` | 108줄, 라이트·다크 토큰 2블록. `:root`에도 걸려 기본값 역할 | `club.css`, `tiles.css` 같은 형식으로 추가 |
| `src/styles/global.css` | `--font-sans/display/mono`, `--radius-sm 3px`, `--radius 4px`, body 모눈 배경 | 폰트·모서리·바탕 무늬를 스킨 토큰으로 옮겨야 스킨마다 달라짐 |
| `ThemeToggle.tsx` | 헤더의 라이트↔다크 토글. 한 번 누르면 시스템 추종이 영구 해제됨 | 설정에서 "시스템 따르기"로 되돌릴 수 있어야 함 |
| `routes.tsx` | `/settings` 없음. `:gameId` 와일드카드가 있어 고정 경로는 그 앞에 둬야 함 | `settings` 라우트 추가 |
| 체스판 `ChessBoard.tsx` | 칸 색이 `--board-*` 토큰 | 토큰만 채우면 스킨 대응 |
| 차트 `Stats.module.css` | `--chart-teal/ink/warn/violet` 토큰, 검증기 통과 팔레트 | 스킨마다 검증기 다시 실행 |

결론: 컴포넌트 CSS는 Phase 6에서 거의 모두 토큰으로 바꿨으므로, 스킨 추가는 "토큰 파일 + 스킨 차이를 담을 토큰 몇 개 추가"가 주된 일입니다.

## 2. 토큰만으로 안 되는 스킨 차이

시안(캔버스 B·C)과 현재 CSS를 비교한 결과입니다.

| 차이 | 모눈 A | 클럽 B | 타일 C | 해결 |
|---|---|---|---|---|
| 바탕 무늬 | 24px 모눈 | 펠트 결(미세 노이즈) | 무늬 없음 | 새 토큰 `--page-texture` (background-image 값) |
| 제목 글꼴 | Hahmlet | Nanum Myeongjo | Do Hyeon | `--font-display`를 스킨 파일로 이동 |
| 본문 글꼴 | IBM Plex Sans KR | 시안은 Gothic A1 | 시안은 Noto Sans KR | 아래 3절 트레이드오프 |
| 모서리 | 3~4px | 2px (카드 테이블) | 10px (타일) | `--radius-sm/--radius`를 스킨 파일로 이동 |
| 판 칸 | 괘선 칸 | 괘선 칸, 황동 굵은 선 | 칸 사이 틈이 있는 타일 | 새 토큰 `--cell-gap`, `--cell-radius` (A·B는 0) |
| 게임별 색 | 없음 (전부 잉크) | 없음 (황동) | 스도쿠 파랑·체스 초록·가쿠로 호박색 | 새 토큰 `--game-sudoku/chess/kakuro`, 다른 스킨은 accent와 같게 |

## 3. 시안 색·글꼴 추출

- **B 클럽 테이블**: 펠트 #10261F·#24453A·#3E5D51, 크림 #EDE6D3, 황동 #D4A94A·#E2BC66, 호두나무 #5A3A22·#A0714A, 먹 #1A1410. 시안은 어두운 펠트 한 장만 있음. 라이트판은 새로 정해야 함(크림 바탕 + 초록 글자 + 황동 포인트 제안).
- **C 숫자 타일**: 슬레이트 #20232B, 회색 #E6E8EC·#D7DAE0, 파랑 #2F5BD3, 호박 #E3A81B, 초록 #1E7A55. 시안은 밝은 판. 다크판은 슬레이트 바탕으로 새로 정함.
- 글꼴 패키지(모두 npm, OFL-1.1 확인): `@fontsource/nanum-myeongjo`, `@fontsource/gothic-a1`, `@fontsource/do-hyeon`, `@fontsource-variable/noto-sans-kr`.
- 트레이드오프: 본문 글꼴까지 스킨마다 바꾸면 한글 조각 파일을 두 벌 더 받음(Phase 6에서 Plex 추가만으로 woff2 +11KB, CSS 23→132KB gzip 증가 경험). 본문은 Plex 유지, 제목 글꼴만 바꾸는 쪽이 가볍고 읽기 일관성도 좋음.

## 4. 글꼴 로딩

지금은 `main.tsx`가 모든 글꼴 CSS를 정적 import 합니다. 스킨 글꼴 두 벌을 같은 방식으로 넣으면 모든 사용자가 안 쓰는 글꼴의 @font-face CSS까지 받습니다(브라우저는 실제 쓰인 글꼴만 내려받지만 CSS 자체가 커짐). 스킨 글꼴은 `import()`로 그 스킨을 고른 사용자에게만 불러오는 것이 맞습니다. 첫 방문 깜빡임(FOUT)은 `font-display: swap`이라 글꼴만 바뀌고 배치는 거의 안 흔들림.

## 5. 설정 화면에 넣을 후보

| 항목 | 근거 | 판단 |
|---|---|---|
| 디자인(스킨) 3종 | 사용자 요청 | 필수 |
| 명암: 시스템/라이트/다크 | 지금은 토글 한 번이면 시스템 추종으로 못 돌아감 | 필수 |
| 데이터 백업·복원 | 지금 /stats 하단에 있음. 설정이 더 자연스러운 자리 | 권장 (기록 페이지엔 링크만) |
| 기록 전체 삭제 | 없음 | 백업 옆에 확인 대화상자와 함께 권장 |
| 풀이 옵션(타이머 숨김, 같은 숫자 강조 끄기 등) | 사용자가 요청한 적 없음 | 이번 범위 밖, 나중 후보 |

설정값 저장소: 스킨·명암은 첫 렌더 전에 읽어야 하므로 지금처럼 localStorage. IndexedDB 백업에는 들어가지 않음(기기 설정 성격이라 의도된 동작).

## 6. 위험

- 스킨이 3개가 되면 화면 × 스킨 × 명암 = 확인할 조합이 6배. 스크린샷 스크립트를 스킨 반복으로 확장해야 함.
- B의 어두운 펠트 위 황동 글자, C의 호박색 위 흰 글자는 대비가 모자라기 쉬움 → 토큰마다 대비비 계산·주석.
- 차트 팔레트는 스킨별 바탕에서 검증기를 다시 돌려야 함.
