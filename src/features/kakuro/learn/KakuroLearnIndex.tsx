import { useMemo } from 'react'
import { DocCardList } from '../../../components/learn/LearnLayout'
import { LearnMap } from '../../../components/learn/LearnMap'
import styles from '../../../components/learn/LearnLayout.module.css'
import { kakuroMastery } from '../../stats/aggregate'
import { useDashboardData } from '../../stats/useDashboardData'
import { KAKURO_DOCS } from './docs'
import { buildKakuroLadderMap } from './ladderMap'

/** 가쿠로 학습 첫 화면: 기법 사다리 지도 + 문서 7편 */
export default function KakuroLearnIndex() {
  const stats = useDashboardData()
  const map = useMemo(() => buildKakuroLadderMap(stats ? kakuroMastery(stats.kakuro) : []), [stats])
  return (
    <>
      <p className={styles.eyebrow}>가쿠로 학습</p>
      <h1 className={styles.docTitle}>합으로 푸는 기법 사다리</h1>
      <p className={styles.lead}>
        가쿠로는 칸에 숫자를 주지 않고 <b>합</b>만 알려 줍니다. 그래서 모든 기법은 “이 칸 수와 이 합으로 만들 수 있는 숫자 묶음이 무엇인가”에서
        출발합니다. 아래 문서는 조합표부터 영역 합까지 쉬운 기법부터 차례로 다룹니다.
      </p>
      <LearnMap data={map} label="가쿠로 기법 사다리 지도: 1단계에서 5단계로, 기법별 내 숙련도" />
      <DocCardList base="/kakuro/learn" groups={[{ docs: KAKURO_DOCS }]} badge={(doc) => (doc.ladder ? `${doc.ladder}단계` : undefined)} />
    </>
  )
}
