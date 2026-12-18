import { DocCardList } from '../../../components/learn/LearnLayout'
import styles from '../../../components/learn/LearnLayout.module.css'
import { CHESS_GROUPS } from './docs'

/**
 * 체스 학습 첫 화면: 영역별 문서 목록과 공부 순서 안내 (가이드 15장 요약)
 */
export default function ChessLearnIndex() {
  return (
    <>
      <p className={styles.eyebrow}>체스 학습</p>
      <h1 className={styles.docTitle}>보드 읽기부터 엔드게임까지</h1>
      <p className={styles.lead}>
        처음에는 <b>오프닝 5원칙으로 10수를 두는 것</b>, 그리고 <b>백 오프닝 하나와 흑 대응 둘</b>만 익히면 충분합니다. 수를
        외우기보다 수마다 이유를 한 줄로 말할 수 있는지가 중요하고, 이론에서 벗어나면 원칙으로 돌아갑니다. 초중급에서는
        오프닝 지식보다 전술 실수를 줄이는 쪽이 승패에 훨씬 크게 작용하므로, 전술 문서와 퍼즐도 함께 보는 것을 권합니다.
      </p>

      <DocCardList base="/chess/learn" groups={CHESS_GROUPS} />

      <p className={styles.lead} style={{ marginTop: 'var(--space-6)' }}>
        전술·메이트 패턴·연습 문제, 중반 전략, 엔드게임 문서는 이어서 추가됩니다.
      </p>
    </>
  )
}
