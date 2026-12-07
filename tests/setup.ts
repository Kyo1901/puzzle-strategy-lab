// jsdom 에는 IndexedDB 가 없으므로 메모리 구현으로 대체한다.
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// vitest globals 를 쓰지 않으므로 Testing Library 자동 정리가 등록되지 않는다 → 직접 정리
afterEach(() => {
  cleanup()
})
