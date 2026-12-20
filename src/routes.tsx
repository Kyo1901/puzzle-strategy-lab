/**
 * 라우트 정의.
 * GitHub Pages 는 SPA 경로 새로고침 시 404 를 반환하므로 해시 라우터(`#/...`)를 사용한다.
 */
import { createHashRouter, type RouteObject } from 'react-router'
import { Layout } from './components/Layout'
import { ChessPuzzlesPage } from './pages/ChessPuzzlesPage'
import { GamePage } from './pages/GamePage'
import { HomePage } from './pages/HomePage'
import { KakuroReplayPage } from './pages/KakuroReplayPage'
import { LearnPage } from './pages/LearnPage'
import { LicensesPage } from './pages/LicensesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PlayPage } from './pages/PlayPage'
import { SettingsPage } from './pages/SettingsPage'
import { StatsPage } from './pages/StatsPage'
import { SudokuReplayPage } from './pages/SudokuReplayPage'

/** 라우트 트리 (테스트에서 메모리 라우터로 재사용) */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'stats', element: <StatsPage /> },
      { path: 'licenses', element: <LicensesPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'chess/puzzles', element: <ChessPuzzlesPage /> },
      { path: 'sudoku/replay', element: <SudokuReplayPage /> },
      { path: 'kakuro/replay', element: <KakuroReplayPage /> },
      { path: ':gameId', element: <GamePage /> },
      { path: ':gameId/learn', element: <LearnPage /> },
      { path: ':gameId/learn/:docId', element: <LearnPage /> },
      { path: ':gameId/play/:difficulty', element: <PlayPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createHashRouter(routes)
