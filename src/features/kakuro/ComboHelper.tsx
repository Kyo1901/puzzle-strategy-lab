import { useMemo } from 'react'
import { runName } from '../../core/kakuro/board'
import { kakuroGridFromState } from '../../core/kakuro/hint'
import play from '../sudoku/Sudoku.module.css'
import { digitsFromMask, runCombos } from './candidates'
import styles from './Kakuro.module.css'
import { useKakuroGame } from './useKakuroGame'

/**
 * 조합 도우미 (plan.md 14.5): 선택 칸의 가로·세로 런에 대해 길이·합으로 가능한 조합을 나열하고,
 * 이미 놓인 숫자·메모와 맞지 않는 조합은 흐리게 지운다.
 */
export function ComboHelper() {
  const { board, values, notes, selected } = useKakuroGame()
  const runs = useMemo(() => {
    if (!board || selected === null) return []
    // 메모가 있는 칸은 메모, 없는 칸은 같은 런에 놓인 숫자만 뺀 후보로 판단
    const { cands } = kakuroGridFromState(board, { values, candidates: notes })
    return board.runOf[selected].map((id) => runCombos(board.runs[id], values, cands))
  }, [board, values, notes, selected])

  return (
    <div className={play.panelBox}>
      <h2 className={play.panelTitle}>조합 도우미</h2>
      {!board || selected === null ? (
        <p className={play.muted}>칸을 고르면 그 칸의 가로·세로 런을 채울 수 있는 숫자 조합을 보여 줍니다.</p>
      ) : (
        <div className={styles.combos}>
          {runs.map((r) => {
            const fit = r.rows.filter((x) => x.fits).length
            return (
              <section key={r.run.id} aria-label={`${runName(board, r.run)} 조합`}>
                <div className={styles.runHead}>
                  <span>
                    <b>{runName(board, r.run)}</b> {r.run.dir === 'across' ? '가로' : '세로'} {r.run.cells.length}칸 합 {r.run.sum}
                  </span>
                  <span className={play.muted}>
                    {fit}/{r.rows.length}개 가능
                  </span>
                </div>
                <ul className={styles.comboList}>
                  {r.rows.map((x) => (
                    <li key={x.mask} className={`${styles.combo} ${x.fits ? styles.comboFit : styles.comboOut}`} aria-label={`${x.digits.join(', ')} ${x.fits ? '가능' : '불가능'}`}>
                      {x.digits.join('')}
                    </li>
                  ))}
                </ul>
                {fit > 0 && (
                  <p className={styles.comboSummary}>
                    쓰일 수 있는 숫자 {digitsFromMask(r.union).join(', ')}
                    {r.common ? ` · 꼭 들어가는 숫자 ${digitsFromMask(r.common).join(', ')}` : ''}
                  </p>
                )}
                {fit === 0 && <p className={styles.comboSummary}>맞는 조합이 없습니다. 놓은 숫자나 메모를 확인해 보세요.</p>}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
