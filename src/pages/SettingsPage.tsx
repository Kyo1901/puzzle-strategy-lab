import { AppearanceSection } from '../features/settings/AppearanceSection'
import { DataSection } from '../features/settings/DataSection'
import styles from '../features/settings/Settings.module.css'

/** 설정 화면 (/settings, plan.md 16.5): 디자인·명암·기록 데이터 */
export function SettingsPage() {
  return (
    <div className={styles.page}>
      <h1>설정</h1>
      <p className={styles.lead}>여기서 바꾼 디자인과 명암은 이 브라우저에 저장되고, 고르는 즉시 적용됩니다.</p>
      <AppearanceSection />
      <DataSection />
    </div>
  )
}
