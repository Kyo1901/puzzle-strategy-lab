import { fileURLToPath } from 'node:url'
import mdx from '@mdx-js/rollup'
import react from '@vitejs/plugin-react'
import license from 'rollup-plugin-license'
import remarkGfm from 'remark-gfm'
import { defineConfig } from 'vitest/config'

/** GitHub Pages 프로젝트 사이트 경로 (https://kyo1901.github.io/puzzle-strategy-lab/) */
const BASE = '/puzzle-strategy-lab/'

// https://vite.dev/config/
export default defineConfig({
  base: BASE,
  plugins: [
    // 학습 문서(MDX)를 React 컴포넌트로 컴파일한다. JSX 변환보다 먼저 실행되어야 하므로 pre.
    // remark-gfm: 표·취소선 등 GitHub 마크다운 문법 지원
    { enforce: 'pre', ...mdx({ remarkPlugins: [remarkGfm] }) },
    react({ include: /\.(mdx|[jt]sx?)$/ }),
    // 빌드 시 번들에 포함된 서드파티 라이선스 전문을 dist/licenses.txt 로 생성한다.
    license({
      thirdParty: {
        output: {
          file: fileURLToPath(new URL('./dist/licenses.txt', import.meta.url)),
          template(dependencies) {
            return dependencies
              .map((dep) => {
                const repo = typeof dep.repository === 'string' ? dep.repository : dep.repository?.url
                const header = [`${dep.name}@${dep.version}`, `License: ${dep.license ?? 'UNKNOWN'}`]
                if (repo) header.push(`Repository: ${repo}`)
                return `${header.join('\n')}\n\n${dep.licenseText ?? ''}`.trimEnd()
              })
              .join(`\n\n${'-'.repeat(72)}\n\n`)
          },
        },
      },
    }),
  ],
  // Worker 를 ES 모듈로 빌드해 사전 풀(JSON)을 필요할 때만 불러오도록 분리
  worker: { format: 'es' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
