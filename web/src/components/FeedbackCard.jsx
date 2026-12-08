import { useState } from 'react'
import { sendFeedback } from '../lib/aiClient.js'

const MAX_COMMENT = 500 // same limit as the bot

/** "Was this result right?" 👍/👎, then an optional comment. Never sends the checked text. */
export default function FeedbackCard({ verdict }) {
  const [vote, setVote] = useState(null)
  const [comment, setComment] = useState('')
  const [state, setState] = useState('ask') // ask → voted → sent | failed

  async function onVote(v) {
    setVote(v)
    setState((await sendFeedback({ verdict, vote: v })) ? 'voted' : 'failed')
  }

  async function onComment(e) {
    e.preventDefault()
    if (!comment.trim()) return
    setState((await sendFeedback({ verdict, comment })) ? 'sent' : 'failed')
  }

  return (
    <section className="card feedback" aria-live="polite">
      {state === 'ask' && (
        <>
          <h2 className="section-title">ผลตรวจนี้ถูกไหม?</h2>
          <div className="feedback-votes">
            <button className="btn btn-secondary" onClick={() => onVote(1)}>👍 ถูก</button>
            <button className="btn btn-secondary" onClick={() => onVote(0)}>👎 ผิด</button>
          </div>
        </>
      )}
      {state === 'voted' && (
        <form onSubmit={onComment}>
          <h2 className="section-title">
            {vote === 0 ? 'ขอบคุณค่ะ ผิดตรงไหน บอกเราได้' : 'ขอบคุณค่ะ 🙏 อยากบอกอะไรเพิ่มไหม'}
          </h2>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={MAX_COMMENT}
            placeholder="พิมพ์ความเห็น (ไม่ต้องใส่ข้อมูลส่วนตัว)"
            aria-label="ความเห็น"
          />
          <button className="btn btn-secondary" type="submit" disabled={!comment.trim()}>
            ส่งความเห็น
          </button>
        </form>
      )}
      {state === 'sent' && <p className="note center">ได้รับความเห็นแล้ว ขอบคุณมากค่ะ 🙏</p>}
      {state === 'failed' && <p className="note center">ส่งไม่สำเร็จ ลองใหม่ภายหลังนะคะ</p>}
    </section>
  )
}
