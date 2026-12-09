import { useState } from 'react'
import { QUIZ, pickRound } from '../lib/quiz.js'
import Icon from './Icon.jsx'

export default function QuizScreen({ onBack }) {
  const [round, setRound] = useState(() => pickRound())
  const [i, setI] = useState(0)
  const [answer, setAnswer] = useState(null) // null | true | false (user said "scam")
  const [score, setScore] = useState(0)
  const done = i >= round.length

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
            <li>ถูกเร่งให้รีบ = หยุดคิดก่อน</li>
            <li>สงสัยเมื่อไหร่ เช็กก่อนส่ง</li>
          </ol>
        </section>
        <button className="btn btn-primary" onClick={() => { setRound(pickRound()); setI(0); setScore(0); setAnswer(null) }}>
          เล่นรอบใหม่ (สุ่ม {round.length} ข้อใหม่)
        </button>
        <button className="btn btn-ghost" onClick={onBack}>กลับหน้าแรก</button>
      </div>
    )
  }

  const q = round[i]
  const correct = answer !== null && answer === q.scam

  function choose(saysScam) {
    if (answer !== null) return
    setAnswer(saysScam)
    if (saysScam === q.scam) setScore((s) => s + 1)
  }

  return (
    <div className="stack">
      <section className="hero small">
        <span className="pill pill-amber">ฝึกจับโกง · ข้อ {i + 1} จาก {round.length}</span>
        <h1>ข้อความนี้หลอกหรือไม่?</h1>
        <p className="hero-sub">สุ่มมา {round.length} ข้อ จากทั้งหมด {QUIZ.length} ข้อ</p>
        <div className="progress" aria-hidden><span style={{ width: `${(i / round.length) * 100}%` }} /></div>
      </section>

      <blockquote className="card bubble">{q.text}</blockquote>

      {answer === null ? (
        <div className="choice">
          <button className="btn btn-danger" onClick={() => choose(true)}>
            <Icon name="x" /> หลอก / ปลอม
          </button>
          <button className="btn btn-success" onClick={() => choose(false)}>
            <Icon name="check" /> ไม่หลอก
          </button>
        </div>
      ) : (
        <>
          <section className={`card feedback ${correct ? 'ok' : 'bad'}`} aria-live="polite">
            <strong>
              <Icon name={correct ? 'check' : 'x'} /> {correct ? 'ถูกต้อง!' : 'ยังไม่ถูก'} ข้อนี้
              {q.scam ? 'เป็นกลโกง' : 'ไม่ใช่กลโกง'}
            </strong>
            <p>{q.why}</p>
          </section>
          <button className="btn btn-primary" onClick={() => { setI(i + 1); setAnswer(null) }}>
            {i + 1 < round.length ? 'ข้อต่อไป' : 'ดูคะแนน'}
          </button>
        </>
      )}
    </div>
  )
}
