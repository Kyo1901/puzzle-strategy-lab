import { useState } from 'react'
import { combosFor, digitsOf, maxSum, minSum, UNIQUE_COMBOS } from '../../../core/kakuro/combos'
import learn from '../../sudoku/learn/Learn.module.css'
import styles from './KakuroLearn.module.css'

/**
 * 조합 탐색기 (plan.md 14.6): 칸 수와 합을 고르면 가능한 조합, 쓰일 수 있는 숫자,
 * 모든 조합에 든 숫자를 보여 준다. 조합은 엔진의 조합표(COMBOS)에서 바로 읽는다.
 * @param props.length 처음 칸 수
 * @param props.sum 처음 합
 */
export function ComboExplorer({ length = 3, sum = 7 }: { length?: number; sum?: number }) {
  const [len, setLen] = useState(length)
  const [total, setTotal] = useState(sum)
  const lo = minSum(len)
  const hi = maxSum(len)
  const s = Math.min(hi, Math.max(lo, total))
  const list = combosFor(len, s)
  const union = list.reduce((m, x) => m | x, 0)
  const common = list.reduce((m, x) => m & x, 0x1ff)
  const none = digitsOf(0x1ff & ~union)

  return (
    <figure className={learn.figure}>
      <div className={styles.explorer}>
        <div className={styles.explorerRow}>
          <label>
            칸 수
            <select value={len} onChange={(e) => setLen(Number(e.target.value))}>
              {[2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <option key={n} value={n}>
                  {n}칸
                </option>
              ))}
            </select>
          </label>
          <label>
            합
            <select value={s} onChange={(e) => setTotal(Number(e.target.value))}>
              {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <dl className={styles.out} aria-live="polite">
          <dt>조합 {list.length}개</dt>
          <dd>
            {list.map((m) => (
              <span key={m} className={styles.chip}>
                {`{${digitsOf(m).join(',')}}`}
              </span>
            ))}
          </dd>
          <dt>쓰일 수 있는 숫자</dt>
          <dd>{digitsOf(union).join(', ')}</dd>
          <dt>쓰이지 않는 숫자 (런 전체에서 지울 수 있음)</dt>
          <dd>{none.length ? none.join(', ') : '없음'}</dd>
          <dt>모든 조합에 든 숫자 (런 어딘가에 반드시 들어감)</dt>
          <dd>{digitsOf(common).length ? digitsOf(common).join(', ') : '없음'}</dd>
        </dl>
      </div>
    </figure>
  )
}

/** 고유 조합표: 조합이 하나뿐인 (칸 수, 합) 전체. 엔진 조합표에서 자동 생성 (손으로 쓴 표가 아님) */
export function UniqueComboTable() {
  const lengths = [...new Set(UNIQUE_COMBOS.map((u) => u.length))]
  return (
    <div className={styles.tableWrap}>
      <table>
        <thead>
          <tr>
            <th scope="col">칸 수</th>
            <th scope="col">합 = 숫자</th>
          </tr>
        </thead>
        <tbody>
          {lengths.map((n) => (
            <tr key={n}>
              <th scope="row">{n}칸</th>
              <td>
                {UNIQUE_COMBOS.filter((u) => u.length === n).map((u) => (
                  <span key={u.sum} className={styles.chip}>
                    <b>{u.sum}</b> = {u.digits.join('')}
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
