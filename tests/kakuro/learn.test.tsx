import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { KakuroPuzzle } from '../../src/core/kakuro/board'
import { K_TECHNIQUES } from '../../src/core/kakuro/techniques'
import easy from '../../src/data/kakuro/easy.json'
import expert from '../../src/data/kakuro/expert.json'
import hard from '../../src/data/kakuro/hard.json'
import medium from '../../src/data/kakuro/medium.json'
import { docForKakuroTechnique, KAKURO_DOCS } from '../../src/features/kakuro/learn/docs'
import { buildKakuroLadderMap } from '../../src/features/kakuro/learn/ladderMap'
import { cropFor, nextAdvanced, stepCells, traceSolve } from '../../src/features/kakuro/learn/trace'
import { routes } from '../../src/routes'

const ALL = [...easy, ...medium, ...hard, ...expert] as unknown as KakuroPuzzle[]
const byId = (id: string) => ALL.find((p) => p.id === id)!

/** 주어진 경로로 앱을 렌더링하고 라우터를 돌려준다. */
function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

/** MDX 본문에 쓰인 예제 판 목록 */
function mdxExamples() {
  const dir = join(__dirname, '../../src/content/kakuro')
  const found: { file: string; puzzle: string; step: number; technique: string }[] = []
  for (const file of readdirSync(dir)) {
    const src = readFileSync(join(dir, file), 'utf8')
    for (const m of src.matchAll(/<KakuroExample puzzle="([^"]+)" step=\{(\d+)\} technique="([^"]+)"/g)) {
      found.push({ file, puzzle: m[1], step: Number(m[2]), technique: m[3] })
    }
  }
  return found
}

describe('풀이 기록 (trace)', () => {
  it('끝까지 풀고, 단계 수 + 1 개의 판 상태를 남긴다', () => {
    const t = traceSolve(byId('easy-05'))
    expect(t.solved).toBe(true)
    expect(t.grids).toHaveLength(t.steps.length + 1)
    // 캐시: 같은 객체
    expect(traceSolve(byId('easy-05'))).toBe(t)
  })

  it('예제 잘라내기 범위는 관련 칸을 모두 포함한다', () => {
    const t = traceSolve(byId('hard-06'))
    const step = t.steps[23]
    const crop = cropFor(t.board, step)
    for (const c of stepCells(t.board, step)) {
      const r = Math.floor(c / t.board.cols)
      const col = c % t.board.cols
      expect(r).toBeGreaterThanOrEqual(crop.r[0])
      expect(r).toBeLessThanOrEqual(crop.r[1])
      expect(col).toBeGreaterThanOrEqual(crop.c[0])
      expect(col).toBeLessThanOrEqual(crop.c[1])
    }
  })

  it('다음 고급 기법은 1단계 기법(single·uniqueCombo)을 건너뛴다', () => {
    const { steps } = traceSolve(byId('hard-06'))
    const i = nextAdvanced(steps, 0)
    expect(i).toBeGreaterThan(0)
    if (i < steps.length) expect(['single', 'uniqueCombo']).not.toContain(steps[i].technique)
  })
})

describe('학습 문서 예제', () => {
  const examples = mdxExamples()

  it('문서 예제가 9개 이상이고 8개 기법을 모두 다룬다', () => {
    expect(examples.length).toBeGreaterThanOrEqual(9)
    const techs = new Set(examples.map((e) => e.technique))
    for (const t of K_TECHNIQUES) expect(techs.has(t.id), t.id).toBe(true)
  })

  it.each(examples.map((e) => [`${e.file} ${e.puzzle}#${e.step}`, e] as const))(
    '%s 는 엔진 기록의 같은 기법 단계다',
    (_name, e) => {
      const step = traceSolve(byId(e.puzzle)).steps[e.step]
      expect(step?.technique).toBe(e.technique)
    },
  )

  it('모든 기법은 설명 문서가 있다 (힌트·재생기 링크)', () => {
    for (const t of K_TECHNIQUES) expect(docForKakuroTechnique(t.id), t.id).toBeDefined()
  })

  it('학습 지도는 기법 8개를 사다리 열에 놓는다', () => {
    const map = buildKakuroLadderMap()
    expect(map.nodes).toHaveLength(8)
    expect(map.columns).toHaveLength(5)
    for (const n of map.nodes) expect(n.href).toMatch(/^\/kakuro\/learn\/\w+/)
  })
})

describe('가쿠로 학습 화면', () => {
  it('목록 화면에 문서 7편을 표시한다', async () => {
    renderAt('/kakuro/learn')
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('기법 사다리')
    for (const doc of KAKURO_DOCS) {
      expect(document.querySelector(`a[href="/kakuro/learn/${doc.slug}"]`)).toHaveTextContent(doc.title)
    }
  })

  it.each(KAKURO_DOCS.map((d) => [d.slug, d] as const))('%s 문서가 렌더링된다', async (_slug, doc) => {
    renderAt(`/kakuro/learn/${doc.slug}`)
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(doc.title)
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(1))
    // 예제 판이 모두 정상 로드 (찾지 못하면 role=alert)
    await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull())
    expect(screen.queryByRole('alert')).toBeNull()
    for (const t of doc.techniques) expect(document.getElementById(t), t).not.toBeNull()
  })

  it('예제 판은 판 상태 → 근거 → 결론으로 넘겨 본다', async () => {
    renderAt('/kakuro/learn/crossing')
    expect(await screen.findByText(/3\/3 · 결론/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: '이전 단계' })[0])
    expect(screen.getByText(/2\/3 · 근거/)).toBeInTheDocument()
  })

  it('풀이 재생 화면: 단계를 넘기고 기법 문서로 연결한다', async () => {
    renderAt('/kakuro/replay?p=easy-05')
    const next = await screen.findByRole('button', { name: '다음 단계' })
    const slider = screen.getByRole('slider', { name: '단계' })
    expect(slider).toHaveValue('0')
    fireEvent.click(next)
    expect(slider).toHaveValue('1')
    fireEvent.click(screen.getByRole('button', { name: '끝' }))
    expect(next).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: '처음' }))
    const link = document.querySelector('a[href^="/kakuro/learn/"]')
    expect(link).not.toBeNull()
  })

  it('없는 문제 id 는 안내 문구를 보인다', async () => {
    renderAt('/kakuro/replay?p=nope')
    expect(await screen.findByRole('alert')).toHaveTextContent('문제 정보가 없습니다')
  })

  it('없는 문서는 404', () => {
    renderAt('/kakuro/learn/nope')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('페이지를 찾을 수 없습니다')
  })
})
