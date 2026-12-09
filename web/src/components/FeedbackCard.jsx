import { useState } from 'react'
import { sendFeedback } from '../lib/aiClient.js'

const MAX_COMMENT = 500 // same limit as the bot

/**
 * "Was this result right?" 👍/👎 with a comment box under them.
 * Vote first, comment first, or both. Never sends the checked text.
 */
export default function FeedbackCard({ verdict }) {
  const [vote, setVote] = useState(null)
  const [comment, setComment] = useState('')
  const [state, setState] = useState('ask') // ask → (voted) → sent | failed

  async function onVote(v) {
    setVote(v)
    setState((await sendFeedback({ verdict, vote: v })) ? 'voted' : 'failed')
  }

  async function onComment(e) {
    e.preventDefault()
    if (!comment.trim()) return
    setState((await sendFeedback({ verdict, comment })) ? 'sent' : 'failed')
  }

  const title =
    state === 'ask' ? 'ผลตรวจนี้ถูกไหม?' : vote === 0 ? 'ขอบคุณค่ะ ผิดตรงไหน บอกเราได้' : 'ขอบคุณค่ะ 🙏 อยากบอกอะไรเพิ่มไหม'

  return (
    <section className="card feedback" aria-live="polite">
      {(state === 'ask' || state === 'voted') && (
        <>
          <h2 className="section-title">{title}</h2>
          {state === 'ask' && (
            <div className="feedback-votes">
              <button className="btn btn-secondary" onClick={() => onVote(1)}>👍 ถูก</button>
              <button className="btn btn-secondary" onClick={() => onVote(0)}>👎 ผิด</button>
            </div>
          )}
          <form onSubmit={onComment}>
            <label className="note" htmlFor="feedback-comment">
              {state === 'ask' ? 'หรือพิมพ์บอกเราได้เลย' : 'พิมพ์ความเห็น'}
            </label>
            <textarea
              id="feedback-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={MAX_COMMENT}
              placeholder="เช่น ข้อความนี้จริง เพราะ… (ไม่ต้องใส่ข้อมูลส่วนตัว)"
            />
            <button className="btn btn-secondary" type="submit" disabled={!comment.trim()}>
              ส่งความเห็น
            </button>
          </form>
        </>
      )}
      {state === 'sent' && <p className="note center">ได้รับความเห็นแล้ว ขอบคุณมากค่ะ 🙏</p>}
      {state === 'failed' && <p className="note center">ส่งไม่สำเร็จ ลองใหม่ภายหลังนะคะ</p>}
    </section>
  )
}
