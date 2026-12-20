# puzzle-strategy-lab

내가 즐기기 위한 퍼즐/전략 놀이터.
스도쿠·체스(이후 가쿠로)의 전략과 공식을 공부하고, 난이도별 문제로 연습하는 개인 학습 사이트입니다.

- 배포: https://kyo1901.github.io/puzzle-strategy-lab/
- 설계 문서: [docs/research.md](docs/research.md), [docs/plan.md](docs/plan.md)

## 기술 스택

React 19 · Vite 8 · TypeScript · React Router 7(해시 라우터) · Zustand · idb-keyval(IndexedDB) · Web Worker · Vitest

디자인: "모눈 연습장" 스킨 — CSS Modules + 디자인 토큰(스킨 × 라이트/다크, 시스템 설정 따름) · Hahmlet / IBM Plex Sans KR / JetBrains Mono · lucide 아이콘

## 실행

```bash
npm install
npm run dev        # 개발 서버
npm test           # 단위 테스트
npm run build      # dist/ 생성 (licenses.txt 포함)
npm run pool:sudoku  # 스도쿠 사전 생성 퍼즐 풀 재생성 (약 4분)
```

## 구현 단계

| Phase | 내용 | 상태 |
|---|---|---|
| 1 | 셋업, 라우팅, 저장소, CI, GitHub Pages 배포, 라이선스 고지 | 완료 |
| 1.5 | 모던 디자인 (토큰·폰트·다크 모드·홈 리디자인) | 완료 |
| 2 | 스도쿠 (2a 엔진 ✓ → 2b 풀이 화면 ✓ → 2c 학습 문서) | 진행 중 |
| 3 | 체스 (학습 문서·테마 퍼즐·Stockfish PC 대전) | 예정 |
| 4 | 풀이 기록 대시보드 | 예정 |
| 5 | 가쿠로 | 후순위 |

## 라이선스

[GPL-3.0-or-later](LICENSE). 서드파티 고지는 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)를 참고하세요.
