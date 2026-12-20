import { BookOpen, Check, ChevronRight, X } from 'lucide-react'
import { Link } from 'react-router'
import { K_TECHNIQUE_BY_ID } from '../../core/kakuro/techniques'
import styles from '../sudoku/Sudoku.module.css'
import { docForKakuroTechnique } from './learn/docs'
import { useKakuroGame } from './useKakuroGame'

/** 힌트 3단계 패널: 기법 이름 → 관련 런 → 정확한 확정/제거 */
export function HintPanel() {
  const { hint, hintStage, nextHintStage, applyHint, closeHint } = useKakuroGame()
  if (!hint || hintStage === 0) {
    return (
      <div className={`${styles.panelBox} ${styles.hintIdle}`}>
        <h2 className={styles.panelTitle}>힌트</h2>
        <p className={styles.muted}>막히면 힌트(H)를 누르세요. 기법 이름 → 관련 런 → 정확한 답 순서로 조금씩 알려 줍니다.</p>
      </div>
    )
  }
  const tech = hint.technique ? K_TECHNIQUE_BY_ID[hint.technique] : null
  return (
    <div className={`${styles.panelBox} ${styles.hintBox}`} aria-live="polite">
      <div className={styles.panelHead}>
        <h2 className={styles.panelTitle}>
          힌트 {hintStage}/3{tech ? ` · 사다리 ${tech.ladder}단계` : ''}
        </h2>
        <button type="button" className={styles.iconOnly} onClick={closeHint} aria-label="힌트 닫기">
          <X size={16} />
        </button>
      </div>
      <ol className={styles.hintStages}>
        {hint.stages.slice(0, hintStage).map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ol>
      <div className={styles.hintActions}>
        {hintStage < 3 && (
          <button type="button" className={styles.secondary} onClick={nextHintStage}>
            더 알려 주기 <ChevronRight size={14} />
          </button>
        )}
        {hintStage === 3 && hint.step && (
          <button type="button" className={styles.primary} onClick={applyHint}>
            <Check size={14} /> 적용하기
          </button>
        )}
        {tech && (
          <Link to={`/kakuro/learn/${docForKakuroTechnique(tech.id)?.slug ?? ''}`} className={styles.learnLink}>
            <BookOpen size={14} /> {tech.name} 배우기
          </Link>
        )}
      </div>
    </div>
  )
}
