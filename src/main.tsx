import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
// 자체 호스팅 폰트 (모두 OFL-1.1). fontsource 는 unicode-range 조각으로 나뉘어 화면에 쓰인 글자 조각만 내려받는다.
// 제목·판 위 숫자: Hahmlet / 본문·UI: IBM Plex Sans KR / 기보·좌표: JetBrains Mono (plan.md 15.1)
import '@fontsource-variable/hahmlet'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/500.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import '@fontsource-variable/jetbrains-mono'
import { gameFromPath, loadSkinFonts, resolveSkinFor, watchSystemTheme } from './lib/appearance'
import { router } from './routes'
import './styles/global.css'

// 저장된 스킨의 추가 글꼴을 불러오고, 시스템 명암 변경을 따라간다 (plan.md 16.4~16.5)
loadSkinFonts(resolveSkinFor(gameFromPath(location.hash.slice(1))))
watchSystemTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
