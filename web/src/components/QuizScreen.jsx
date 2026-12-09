import { useEffect, useState } from 'react'
import { MODES, isMedia, lessonFor, mediaUrl, pickMixedRound, quizSource } from '../lib/quiz.js'
import { MEDIA_QUIZ } from '../lib/mediaQuiz.js'
import Icon from './Icon.jsx'

// Quiz: scam messages and "จริงหรือปลอม?" pictures/clips. Mixed by default (3 pictures/clips + 2 messages).
export default function QuizScreen({ onBack, initialMode = 'mix' }) {
  const [mode, setMode] = useState(initialMode)
  const [round, setRound] = useState(() => pickMixedRound(initialMode))
  const [i, setI] = useState(0)
  const [answer, setAnswer] = useState(null) // null | true (user said "fake/scam") | false
  const [score, setScore] = useState(0)
  const [zoom, setZoom] = useState(false)
  const done = i >= round.length

  function restart(m = mode) {
    setMode(m)
    setRound(pickMixedRound(m))
    setI(0)
    setScore(0)
    setAnswer(null)
    window.scrollTo({ top: 0 })
  }

  const modePicker = (
    <div className="learn-steps quiz-modes" role="group" aria-label="เลือกแบบควิซ">
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          aria-pressed={mode === m.id}
          aria-current={mode === m.id}
          disabled={m.id === 'media' && !MEDIA_QUIZ.length}
          onClick={() => mode !== m.id && restart(m.id)}
        >
          {m.label}
        </button>
      ))}
    </div>
  )

  if (done) {
    return (
      <div className="stack">
        <section className="verdict verdict-green">
          <span className="verdict-badge"><Icon name="check" size={34} stroke={3} /></span>
          <div>
            <p className="verdict-label">ฝึกครบแล้ว</p>
            <h1>ตอบถูก {score} จาก {round.length} ข้อ</h1>
          </div>
        </section>
        <section className="card">
          <h2 className="section-title">จำไว้ 3 ข้อ</h2>
          <ol className="todo-list todo-green">
            <li>หน่วยงานจริงไม่ขอ OTP ไม่ให้โอนเงิน</li>
            <li>รูปหรือคลิปที่ดูแปลก ให้ดูมือ ตา ปาก และขอบหน้า</li>
            <li>สงสัยเมื่อไหร่ เช็กก่อนส่ง</li>
          </ol>
        </section>
        <button className="btn btn-primary" onClick={() => restart()}>
          เล่นรอบใหม่ (สุ่ม {round.length} ข้อใหม่)
        </button>
        <p className="note center">หรือเลือกแบบอื่น</p>
        {modePicker}
        <button className="btn btn-ghost" onClick={onBack}>กลับหน้าแรก</button>
      </div>
    )
  }

  const q = round[i]
  const media = isMedia(q)
  const correct = answer !== null && answer === q.fake

  function choose(saysFake) {
    if (answer !== null) return
    setAnswer(saysFake)
    if (saysFake === q.fake) setScore((s) => s + 1)
  }

  return (
    <div className="stack">
      <section className="hero small">
        <span className="pill pill-amber">ควิซ · ข้อ {i + 1} จาก {round.length}</span>
        <h1>{media ? q.q || 'จริงหรือปลอม?' : 'ข้อความนี้หลอกหรือไม่?'}</h1>
        <p className="hero-sub">
          {media
            ? q.kind === 'video' ? 'กดเล่นคลิป แล้วดูให้ดี' : 'แตะรูปเพื่อดูใหญ่ขึ้น'
            : 'อ่านให้ดี แล้วเลือกคำตอบ'}
        </p>
        <div className="progress" aria-hidden><span style={{ width: `${(i / round.length) * 100}%` }} /></div>
      </section>

      {i === 0 && answer === null && modePicker}

      {media ? (
        <QuizMedia q={q} onZoom={() => setZoom(true)} />
      ) : (
        <blockquote className="card bubble">{q.text}</blockquote>
      )}

      {answer === null ? (
        <div className="choice">
          {media ? (
            <>
              <button className="btn btn-success" onClick={() => choose(false)}>
                <Icon name="check" /> ของจริง
              </button>
              <button className="btn btn-danger" onClick={() => choose(true)}>
                <Icon name="x" /> ปลอม / AI
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-danger" onClick={() => choose(true)}>
                <Icon name="x" /> หลอก / ปลอม
              </button>
              <button className="btn btn-success" onClick={() => choose(false)}>
                <Icon name="check" /> ไม่หลอก
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          <section className={`card feedback ${correct ? 'ok' : 'bad'}`} aria-live="polite">
            <strong>
              <Icon name={correct ? 'check' : 'x'} /> {correct ? 'ถูกต้อง!' : 'ยังไม่ถูก'}{' '}
              {media ? `ข้อนี้คือ “${q.type}”` : q.fake ? 'ข้อนี้เป็นกลโกง' : 'ข้อนี้ไม่ใช่กลโกง'}
            </strong>
            <h3 className="feedback-head">🔎 ทำไม</h3>
            <p>{q.why}</p>
            <h3 className="feedback-head">📌 สรุป</h3>
            <p>{lessonFor(media ? 'media' : 'scam', q.fake)}</p>
            {quizSource({ type: media ? 'media' : 'scam', credit: q.credit }) && (
              <>
                <h3 className="feedback-head">📚 ที่มา</h3>
                <p className="quiz-credit">{quizSource({ type: media ? 'media' : 'scam', credit: q.credit })}</p>
              </>
            )}
          </section>
          <button className="btn btn-primary" onClick={() => { setI(i + 1); setAnswer(null); window.scrollTo({ top: 0 }) }}>
            {i + 1 < round.length ? 'ข้อต่อไป' : 'ดูคะแนน'}
          </button>
        </>
      )}

      {zoom && media && q.kind === 'image' && <Zoom src={mediaUrl(q.src)} onClose={() => setZoom(false)} />}
    </div>
  )
}

function QuizMedia({ q, onZoom }) {
  const src = mediaUrl(q.src)
  if (q.kind === 'video') {
    return (
      <figure className="lesson-media quiz-media">
        <div className="media-frame">
          {/* playsInline: LINE's in-app browser would otherwise jump to full screen. muted lets it start on iOS. */}
          <video key={q.id} src={src} poster={q.poster ? mediaUrl(q.poster) : undefined} controls playsInline muted preload="metadata">
            เบราว์เซอร์นี้เล่นคลิปไม่ได้
          </video>
        </div>
      </figure>
    )
  }
  return (
    <figure className="lesson-media quiz-media">
      <button type="button" className="media-frame quiz-zoom-btn" onClick={onZoom} aria-label="ดูรูปใหญ่">
        <img key={q.id} src={src} alt="รูปในควิซ ทายว่าเป็นรูปจริงหรือรูปปลอม" />
        <span className="quiz-zoom-hint" aria-hidden="true"><Icon name="zoom" size={20} /> ดูใหญ่</span>
      </button>
    </figure>
  )
}

function Zoom({ src, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="quiz-zoom" role="dialog" aria-modal="true" aria-label="รูปขนาดใหญ่">
      <img src={src} alt="รูปในควิซ ขนาดใหญ่" />
      <button type="button" className="btn btn-light quiz-zoom-close" onClick={onClose} autoFocus>
        <Icon name="x" /> ปิด
      </button>
    </div>
  )
}
