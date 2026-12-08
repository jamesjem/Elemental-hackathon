import { useEffect, useState } from 'react'
import { shareResult } from '../lib/share.js'
import { speak, stopSpeaking, useThaiVoice } from '../lib/speech.js'
import FeedbackCard from './FeedbackCard.jsx'
import Icon from './Icon.jsx'

const BADGE = { red: 'x', orange: 'alert', grey: 'question', green: 'check' }

export default function ResultScreen({ result, sourcesFailed, onAgain }) {
  const voice = useThaiVoice()
  const [speaking, setSpeaking] = useState(false)
  const [shareNote, setShareNote] = useState('')
  const danger = result.key === 'red' || result.key === 'orange'
  const marked = result.parts?.some((p) => p.hit)
  const more = result.reasons.length > 1 || result.source || sourcesFailed > 0

  useEffect(() => stopSpeaking, []) // stop when leaving the screen

  function toggleSpeak() {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    setSpeaking(true)
    speak([`ผลการตรวจ. ${result.title}.`, ...result.reasons.slice(0, 2), 'สิ่งที่ควรทำ.', ...result.todo], voice, () =>
      setSpeaking(false),
    )
  }

  async function onShare() {
    const how = await shareResult(result)
    if (how === 'line-url') setShareNote('เปิดหน้าแชร์ของ LINE แล้ว เลือกคนที่จะส่งได้เลย')
  }

  return (
    <div className="stack result">
      <section className={`verdict verdict-${result.key}`} aria-live="polite">
        <span className="verdict-badge">
          <Icon name={BADGE[result.key]} size={34} stroke={3} />
        </span>
        <div>
          <p className="verdict-label">ผลตรวจ: {result.short}</p>
          {result.kind && <span className="pill pill-kind">{result.kind}</span>}
          {/* Break only between phrases, never inside one ("อย่า / โอน") */}
          <h1>{result.title.split(' ').map((w, i) => [i ? ' ' : null, <span key={i} className="phrase">{w}</span>])}</h1>
          <p className="verdict-reason">{result.reasons.find((r) => !r.startsWith('AI ช่วยอ่าน')) ?? result.reasons[0]}</p>
        </div>
        {voice && (
          <button className="listen" onClick={toggleSpeak} aria-pressed={speaking} aria-label={speaking ? 'หยุดอ่าน' : 'ฟังเสียงอ่าน'}>
            <Icon name={speaking ? 'stop' : 'speaker'} size={22} />
          </button>
        )}
      </section>

      {marked && (
        <section className="card">
          <h2 className="section-title">คำที่น่าสงสัย</h2>
          <p className="marked">
            {result.parts.map((p, i) => (p.hit ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>))}
          </p>
        </section>
      )}

      <section className="card">
        <h2 className="section-title">ทำอย่างไรต่อ</h2>
        <ol className={`todo-list todo-${result.key}`}>
          {result.todo.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      {more && (
        <details className="card more">
          <summary>
            ดูเหตุผลและที่มา <Icon name="chevron" size={20} className="tip-chev" />
          </summary>
          <ul className="reasons">
            {result.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {result.source && (
            <a className="source" href={result.source.url} target="_blank" rel="noopener noreferrer">
              <strong>{result.source.sourceName}</strong>
              <span className="source-title">{result.source.title}</span>
              {result.source.explanation && <span className="source-why">{result.source.explanation}</span>}
              <span className="link">อ่านเต็ม ›</span>
            </a>
          )}
          {sourcesFailed > 0 && !result.source && (
            <p className="note">เชื่อมต่อแหล่งข้อมูลบางแห่งไม่ได้ ผลอาจไม่ครบ</p>
          )}
          <p className="note">ผลจากเครื่องมืออัตโนมัติ อาจผิดพลาดได้</p>
        </details>
      )}

      <FeedbackCard verdict={result.key} />

      {shareNote && <p className="note center">{shareNote}</p>}
      <button className="link center" onClick={onAgain}>
        ตรวจเรื่องอื่น
      </button>

      <div className="actionbar">
        <button className="btn btn-primary" onClick={onShare}>
          <Icon name="share" /> ส่งให้ลูกหลาน
        </button>
        {danger && (
          <a className="btn btn-danger" href="tel:1441">
            <Icon name="phone" /> โทร 1441
          </a>
        )}
      </div>
    </div>
  )
}
