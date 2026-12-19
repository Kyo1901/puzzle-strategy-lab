import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import mdx from '@mdx-js/rollup'
import react from '@vitejs/plugin-react'
import license from 'rollup-plugin-license'
import remarkGfm from 'remark-gfm'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** GitHub Pages 프로젝트 사이트 경로 (https://kyo1901.github.io/puzzle-strategy-lab/) */
const BASE = '/puzzle-strategy-lab/'

/** Stockfish 19 lite-single (GPL-3.0): 대국 화면에서만 Worker 로 불러온다 (plan.md 11.1) */
const ENGINE_FILES = ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']
const ENGINE_DIR = new URL('./node_modules/stockfish/', import.meta.url)

/**
 * 엔진 파일을 번들에 넣지 않고 그대로 engine/ 아래에 내보낸다.
 * (.js 가 같은 이름의 .wasm 을 옆에서 찾으므로 파일명을 바꾸지 않는다)
 * 개발 서버에서는 같은 경로로 node_modules 파일을 내어 준다.
 */
function stockfishEngine(): Plugin {
  const read = (name: string) => readFileSync(new URL(`bin/${name}`, ENGINE_DIR))
  return {
    name: 'stockfish-engine',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.split('?')[0].split('/engine/')[1]
        if (!name || !ENGINE_FILES.includes(name)) return next()
        res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
        res.end(read(name))
      })
    },
    generateBundle() {
      for (const name of ENGINE_FILES) this.emitFile({ type: 'asset', fileName: `engine/${name}`, source: read(name) })
      // GPL-3.0 고지: 엔진과 함께 라이선스 전문을 배포
      this.emitFile({ type: 'asset', fileName: 'engine/COPYING.txt', source: readFileSync(new URL('Copying.txt', ENGINE_DIR)) })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: BASE,
  plugins: [
    // 학습 문서(MDX)를 React 컴포넌트로 컴파일한다. JSX 변환보다 먼저 실행되어야 하므로 pre.
    // remark-gfm: 표·취소선 등 GitHub 마크다운 문법 지원
    { enforce: 'pre', ...mdx({ remarkPlugins: [remarkGfm] }) },
    react({ include: /\.(mdx|[jt]sx?)$/ }),
    stockfishEngine(),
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
