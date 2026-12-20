import { Download, RotateCcw, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { clearAll, importAll } from '../../lib/storage'
import { downloadBackup, parseBackup } from '../stats/loadAll'
import styles from './Settings.module.css'

/**
 * 기록 데이터 관리: JSON 내보내기·가져오기·전체 초기화 (plan.md 16.5 3번).
 * Phase 4 에서 기록 페이지 하단에 있던 것을 설정 화면으로 옮겼다.
 * 가져오기·초기화는 되돌릴 수 없으므로 브라우저 확인 대화상자를 거친다.
 */
export function DataSection() {
  const [message, setMessage] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  /** 백업 파일 선택 → 검증 → 확인 후 교체 */
  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // 같은 파일을 다시 골라도 change 가 일어나게
    if (!file) return
    const backup = parseBackup(await file.text())
    if (typeof backup === 'string') {
      setMessage(`가져오지 못했습니다: ${backup}`)
      return
    }
    if (!window.confirm('지금 기록을 모두 지우고 파일의 기록으로 바꿉니다. 계속할까요?')) return
    await importAll(backup)
    setMessage(`기록 ${backup.entries.length}건을 가져왔습니다.`)
  }

  /** 확인 후 모든 기록·진행 중인 판 삭제 */
  async function handleReset() {
    if (!window.confirm('모든 기록과 진행 중인 판을 지웁니다. 되돌릴 수 없으니 먼저 내보내기를 해 두세요. 계속할까요?')) return
    await clearAll()
    setMessage('기록을 모두 지웠습니다.')
  }

  return (
    <section className={styles.section} aria-labelledby="settings-data">
      <h2 id="settings-data">기록 데이터</h2>
      <p className={styles.lead}>
        풀이 기록은 이 브라우저에만 저장됩니다. 다른 기기로 옮길 때는 파일로 내보낸 뒤 그 기기에서 가져오세요. 디자인과 명암
        설정은 파일에 들어가지 않습니다.
      </p>
      <div className={styles.actions}>
        <button type="button" onClick={() => void downloadBackup()}>
          <Download size={16} aria-hidden="true" /> 내보내기 (JSON)
        </button>
        <button type="button" onClick={() => fileInput.current?.click()}>
          <Upload size={16} aria-hidden="true" /> 가져오기
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="기록 파일 선택"
          onChange={(e) => void handleImport(e)}
        />
        <button type="button" className={styles.danger} onClick={() => void handleReset()}>
          <RotateCcw size={16} aria-hidden="true" /> 전체 초기화
        </button>
      </div>
      <p className={styles.note}>가져오기는 지금 기록을 파일 내용으로 바꿉니다 (합치지 않음).</p>
      {message && (
        <p role="status" className={styles.message}>
          {message}
        </p>
      )}
    </section>
  )
}
