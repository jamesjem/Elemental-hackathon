import { useEffect, useState } from 'react'
import { shareResult } from '../lib/share.js'
import { speak, stopSpeaking, useThaiVoice } from '../lib/speech.js'
import Icon from './Icon.jsx'

const BADGE = { red: 'x', orange: 'alert', grey: 'question', green: 'check' }

export default function ResultScreen({ result, sourcesFailed, onAgain }) {
  const voice = useThaiVoice()
  const [speaking, setSpeaking] = useState(false)
  const [shareNote, setShareNote] = useState('')
  const danger = result.key === 'red' || result.key === 'orange'
  const marked = result.parts?.some((p) => p.hit)

  useEffect(() => stopSpeaking, []) // stop when leaving the screen

  function toggleSpeak() {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    setSpeaking(true)
    speak(
      [`ผลการตรวจ. ${result.title}.`, ...result.reasons.slice(0, 2), 'สิ่งที่ควรทำ.', ...result.todo],
      voice,
      () => setSpeaking(false),
    )
  }

  async function onShare() {
    const how = await shareResult(result)
    if (how === 'line-url') setShareNote('เปิดหน้าแชร์ของ LINE แล้ว เลือกคนที่จะส่งได้เลย')
    if (how === 'copied') setShareNote('คัดลอกผลแล้ว นำไปวางในแชตได้เลย')
  }

  return (
    <div className="stack">
      <section className={`verdict verdict-${result.key}`} aria-live="polite">
        <span className="verdict-badge">
          <Icon name={BADGE[result.key]} size={40} stroke={3} />
        </span>
        <p className="verdict-label">ผลการตรวจ: {result.short}</p>
        <h1>{result.title}</h1>
        {voice && (
          <button className="listen" onClick={toggleSpeak} aria-pressed={speaking}>
            <Icon name={speaking ? 'stop' : 'speaker'} size={22} /> {speaking ? 'หยุดอ่าน' : 'กดฟังเสียงอ่าน'}
          </button>
        )}
      </section>

      {marked && (
        <section className="card">
          <h2 className="section-title">จุดที่น่าสงสัยในข้อความ</h2>
          <p className="marked">
            {result.parts.map((p, i) => (p.hit ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>))}
          </p>
        </section>
      )}

      <section className="card">
        <h2 className="section-title">ทำไมถึงได้ผลนี้</h2>
        <ul className="reasons">
          {result.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        {result.source && (
          <a className="source" href={result.source.url} target="_blank" rel="noopener noreferrer">
            <span className="eyebrow">ที่มา</span>
            <strong>{result.source.sourceName}</strong>
            <span className="source-title">{result.source.title}</span>
            {result.source.explanation && <span className="source-why">{result.source.explanation}</span>}
            <span className="link">อ่านคำอธิบายเต็ม ›</span>
          </a>
        )}
        {sourcesFailed > 0 && !result.source && (
          <p className="note">ตอนนี้เชื่อมต่อแหล่งข้อมูลบางแห่งไม่ได้ ผลนี้จึงอาจไม่ครบ ลองตรวจอีกครั้งภายหลังได้</p>
        )}
      </section>

      <section className={`card todo todo-${result.key}`}>
        <h2 className="section-title">สิ่งที่ควรทำตอนนี้</h2>
        <ol>
          {result.todo.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      <div className="actions">
        <button className="btn btn-primary" onClick={onShare}>
          <Icon name="share" /> ส่งให้ลูกหลานช่วยดู
        </button>
        {danger && (
          <a className="btn btn-danger" href="tel:1441">
            <Icon name="phone" /> โทร 1441 สายด่วนแจ้งถูกหลอก
          </a>
        )}
        {shareNote && <p className="note">{shareNote}</p>}
        <button className="btn btn-ghost" onClick={onAgain}>
          ตรวจเรื่องอื่น
        </button>
      </div>

      <p className="disclaimer">ผลนี้มาจากเครื่องมืออัตโนมัติ อาจผิดพลาดได้ ไม่มีข่าวไหนที่ระบบรับรองได้ 100%</p>
    </div>
  )
}
