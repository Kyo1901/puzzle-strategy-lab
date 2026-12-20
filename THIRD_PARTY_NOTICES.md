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
| chess.js | Copyright (c) 2025, Jeff Hlywa | BSD-2-Clause | https://github.com/jhlywa/chess.js |
| react-chessboard | Copyright (c) 2022 Ryan Gregory | MIT | https://github.com/Clariity/react-chessboard |

## 체스 엔진 (사이트에 포함, 별도 파일)

| 이름 | 저작권 | 라이선스 | 소스 |
|---|---|---|---|
| Stockfish 19 (stockfish.js 19.0.2, lite single-threaded WASM) | Copyright (C) The Stockfish developers (see AUTHORS); WASM 빌드: Nathan Rugg | GPL-3.0 | https://github.com/official-stockfish/Stockfish , https://github.com/nmrugg/stockfish.js |

엔진은 번들과 별도로 `engine/stockfish-19-lite-single.{js,wasm}` 로 배포되며, 같은 폴더의 `engine/COPYING.txt` 에 GPL-3.0 전문을 함께 둡니다. 엔진은 대국 화면에서만 Web Worker 로 불러옵니다.

## 데이터

| 이름 | 라이선스 | 소스 |
|---|---|---|
| Lichess 퍼즐 데이터베이스 (추출본 `src/data/chess-puzzles/`) | CC0 1.0 | https://database.lichess.org/#puzzles |

## 폰트 (사이트에 포함)

| 이름 | 저작권 | 라이선스 | 소스 |
|---|---|---|---|
| Hahmlet (@fontsource-variable/hahmlet) | Copyright 2020 The Hahmlet Project Authors | SIL OFL 1.1 | https://github.com/hyper-type/hahmlet |
| IBM Plex Sans KR (@fontsource/ibm-plex-sans-kr) | Copyright 2018 IBM Corp. | SIL OFL 1.1 | https://github.com/IBM/plex |
| Nanum Myeongjo (@fontsource/nanum-myeongjo), 클럽 테이블 스킨 | Copyright © 2010 NHN Corporation. Font designed by FONTRIX | SIL OFL 1.1 | https://fonts.google.com/specimen/Nanum+Myeongjo |
| Gothic A1 (@fontsource/gothic-a1), 클럽 테이블 스킨 | (C) Copyright HanYang I&C Co.,Ltd. | SIL OFL 1.1 | https://fonts.google.com/specimen/Gothic+A1 |
| Do Hyeon (@fontsource/do-hyeon), 숫자 타일 스킨 | Copyright 2018 The Do Hyeon Project Authors | SIL OFL 1.1 | https://fonts.google.com/specimen/Do+Hyeon |
| Noto Sans KR (@fontsource-variable/noto-sans-kr), 숫자 타일 스킨 | Copyright Google Inc. | SIL OFL 1.1 | https://fonts.google.com/noto/specimen/Noto+Sans+KR |
| JetBrains Mono (@fontsource-variable/jetbrains-mono) | Copyright 2020 The JetBrains Mono Project Authors | SIL OFL 1.1 | https://github.com/JetBrains/JetBrainsMono |

폰트 CSS 는 빌드 라이선스 자동 수집(`licenses.txt`) 대상에서 빠질 수 있어 이 표로 고지합니다.

## 개발 도구 (사이트에 포함되지 않음)

Vite, Vitest, TypeScript, oxlint, Testing Library 등 개발 의존성은 빌드 결과물에 포함되지 않습니다. 각 라이선스는 `node_modules/<package>/LICENSE`를 참고하세요.
