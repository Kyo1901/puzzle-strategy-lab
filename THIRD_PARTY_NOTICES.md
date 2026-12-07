# Third-Party Notices

이 프로젝트(GPL-3.0-or-later)는 아래 오픈소스를 사용합니다.
배포 사이트에 포함되는 라이브러리의 라이선스 전문은 빌드 시 `dist/licenses.txt`로 자동 생성되며, 사이트의 **오픈소스 라이선스** 페이지에서 볼 수 있습니다.

## 런타임 의존성 (사이트에 포함)

| 이름 | 저작권 | 라이선스 | 소스 |
|---|---|---|---|
| React, React DOM, scheduler | Copyright (c) Meta Platforms, Inc. and affiliates. | MIT | https://github.com/facebook/react |
| React Router | Copyright (c) React Training LLC 2015-2019, Copyright (c) Remix Software Inc. 2020-2021, Copyright (c) Shopify Inc. 2022-2023 | MIT | https://github.com/remix-run/react-router |
| idb-keyval | Copyright 2016, Jake Archibald | Apache-2.0 | https://github.com/jakearchibald/idb-keyval |
| Zustand | Copyright (c) 2019 Paul Henschel | MIT | https://github.com/pmndrs/zustand |
| Lucide (lucide-react) | Copyright (c) Lucide Contributors | ISC | https://github.com/lucide-icons/lucide |

## 폰트 (사이트에 포함)

| 이름 | 저작권 | 라이선스 | 소스 |
|---|---|---|---|
| Pretendard | Copyright (c) 2021 Kil Hyung-jin, with Reserved Font Name Pretendard | SIL OFL 1.1 | https://github.com/orioncactus/pretendard |
| JetBrains Mono (@fontsource-variable/jetbrains-mono) | Copyright 2020 The JetBrains Mono Project Authors | SIL OFL 1.1 | https://github.com/JetBrains/JetBrainsMono |

폰트 CSS 는 빌드 라이선스 자동 수집(`licenses.txt`) 대상에서 빠질 수 있어 이 표로 고지합니다.

## 이후 단계에서 추가 예정

각 단계 PR에서 실제로 도입할 때 이 표로 옮깁니다.

| 이름 | 라이선스 | 소스 | 단계 |
|---|---|---|---|
| Stockfish (WASM) | GPL-3.0 | https://github.com/official-stockfish/Stockfish | Phase 3c |
| chess.js | BSD-2-Clause | https://github.com/jhlywa/chess.js | Phase 3 |
| react-chessboard | MIT | https://github.com/Clariity/react-chessboard | Phase 3 |
| Lichess puzzle database | CC0 | https://database.lichess.org/ | Phase 3b |

## 개발 도구 (사이트에 포함되지 않음)

Vite, Vitest, TypeScript, oxlint, Testing Library 등 개발 의존성은 빌드 결과물에 포함되지 않습니다. 각 라이선스는 `node_modules/<package>/LICENSE`를 참고하세요.
