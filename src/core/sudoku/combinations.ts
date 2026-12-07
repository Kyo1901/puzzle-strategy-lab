/**
 * 배열에서 k 개를 고르는 모든 조합을 차례로 만든다.
 * 서브셋·피시 기법의 후보 조합 탐색에 사용한다.
 * @param items 원소 목록
 * @param k 고를 개수
 */
export function* combinations<T>(items: readonly T[], k: number): Generator<T[]> {
  const n = items.length
  if (k > n || k <= 0) return
  const idx = Array.from({ length: k }, (_, i) => i)
  while (true) {
    yield idx.map((i) => items[i])
    // 오른쪽부터 증가시킬 수 있는 자리를 찾는다
    let p = k - 1
    while (p >= 0 && idx[p] === n - k + p) p--
    if (p < 0) return
    idx[p]++
    for (let q = p + 1; q < k; q++) idx[q] = idx[q - 1] + 1
  }
}
