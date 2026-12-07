/**
 * 시드 고정 난수 생성기 (mulberry32).
 * 같은 시드면 같은 퍼즐이 나오므로 테스트·재현에 사용한다.
 * @param seed 32비트 정수 시드
 * @returns 0 이상 1 미만 난수를 돌려주는 함수
 */
export function createRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fisher–Yates 셔플 (새 배열 반환) */
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
