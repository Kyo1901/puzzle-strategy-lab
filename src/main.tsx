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
import { router } from './routes'
import './styles/global.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
