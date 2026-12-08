// We do not guess deepfakes: detectors are unreliable on re-shared media (see research report).
// We only read AI labels written in the file, then guide people to tools that find where a picture came from.
import { useState } from 'react'
import { checkImageFile } from '../lib/imageMeta.js'
import { checkImageOnline } from '../lib/aiClient.js'
import Icon from './Icon.jsx'

const TOOLS = [
  { name: 'Google Lens', url: 'https://lens.google.com/', how: 'ดูว่ารูปนี้เคยลงที่ไหน' },
  { name: 'TinEye', url: 'https://tineye.com/', how: 'หารูปเก่าที่เอามาเล่าใหม่' },
  { name: 'SynthID', url: 'https://synthid.com/', how: 'ตรวจลายน้ำ AI ของ Google' },
]

const SIGNS = [
  'ปากไม่ตรงกับเสียง',
  'ขอบหน้า ผม ฟัน เบลอหรือกระพริบ',
  'แสงบนหน้าไม่เข้ากับฉาก',
  'มือหรือนิ้วแปลก',
  'เสียงราบเรียบ ไม่มีเสียงหายใจ',
]

function ImageCheck() {
  const [state, setState] = useState(null) // null | 'busy' | { label, genai } | 'error'

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // let the same file be picked again
    if (!file) return
    setState('busy')
    try {
      // The label in the file is certain and stays on the phone; only without one ask the online checker.
      const label = await checkImageFile(file)
      setState({ label, genai: label ? null : await checkImageOnline(file) })
    } catch {
      setState('error')
    }
  }

  const label = state?.label
  const genai = state?.genai
  return (
    <section className="card stack">
      <h2 className="section-title">ตรวจไฟล์รูปว่าทำด้วย AI ไหม</h2>
      <p className="note">ดูป้ายที่โปรแกรม AI ฝังไว้ในไฟล์ ถ้าไม่มี จะส่งรูปไปให้ระบบตรวจรูป AI ดู (ไม่เก็บรูปไว้)</p>
      <label className="btn btn-primary">
        <Icon name="image" /> {state === 'busy' ? 'กำลังตรวจ…' : 'เลือกรูปจากเครื่อง'}
        <input type="file" accept="image/*" onChange={onFile} hidden />
      </label>

      {state === 'error' && <p className="note">เปิดไฟล์นี้ไม่ได้ ลองรูปอื่น</p>}

      {state && typeof state === 'object' && label && (
        <div className="verdict verdict-orange" aria-live="polite">
          <span className="verdict-badge"><Icon name="alert" size={30} stroke={3} /></span>
          <div>
            <p className="verdict-label">ผลตรวจ: พบร่องรอย AI</p>
            <h1>{label.edited ? 'รูปนี้ถูกแก้ด้วย AI' : 'รูปนี้สร้างด้วย AI'}</h1>
            <p className="verdict-reason">
              {label.tool ? `ในไฟล์เขียนว่าทำด้วย ${label.tool}` : 'ในไฟล์มีป้ายกำกับว่าทำด้วย AI'}
              {' '}อย่าเชื่อว่าเป็นเหตุการณ์จริง และอย่าส่งต่อ
            </p>
          </div>
        </div>
      )}

      {state && typeof state === 'object' && !label && genai?.likely && (
        <div className="verdict verdict-orange" aria-live="polite">
          <span className="verdict-badge"><Icon name="alert" size={30} stroke={3} /></span>
          <div>
            <p className="verdict-label">ผลตรวจ: น่าจะเป็นรูป AI</p>
            <h1>รูปนี้น่าจะสร้างด้วย AI</h1>
            <p className="verdict-reason">
              ระบบตรวจรูปมั่นใจ {Math.round(genai.score * 100)}% อย่าเชื่อว่าเป็นเหตุการณ์จริง และอย่าส่งต่อ
            </p>
          </div>
        </div>
      )}

      {state && typeof state === 'object' && !label && !genai?.likely && (
        <div className="verdict verdict-grey" aria-live="polite">
          <span className="verdict-badge"><Icon name="question" size={30} stroke={3} /></span>
          <div>
            <p className="verdict-label">ผลตรวจ: ไม่แน่ใจ</p>
            <h1>{genai ? 'ตรวจไม่พบว่าเป็นรูป AI' : 'ไม่พบป้าย AI ในไฟล์'}</h1>
            <p className="verdict-reason">
              แต่ยังปลอมได้ เครื่องตรวจพลาดได้ ให้เช็กว่ารูปมาจากไหนด้านล่าง
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

export default function MediaScreen({ onBack }) {
  return (
    <div className="stack">
      <section className="hero small">
        <span className="pill">ตรวจรูป · คลิป · เสียง</span>
        <h1>รูป คลิป หรือเสียงน่าสงสัย</h1>
        <p>คลิปปลอมเนียนมาก ดูไม่ออกก็ไม่แปลก ให้เช็กว่ามาจากไหน</p>
      </section>

      <ImageCheck />

      <section className="card call-warning">
        <span className="tile-icon tile-red"><Icon name="phone" size={24} /></span>
        <p>
          <strong>มีคนโทรมาขอเงิน เสียงเหมือนคนรู้จัก?</strong>
          <br />
          วางสาย แล้วโทรกลับเบอร์ที่บันทึกไว้เอง
        </p>
      </section>

      <section className="card">
        <h2 className="section-title">เช็กว่ารูปมาจากไหน</h2>
        <div className="tools">
          {TOOLS.map((t) => (
            <a key={t.name} className="tool" href={t.url} target="_blank" rel="noopener noreferrer">
              <span>
                <strong>{t.name}</strong>
                <small>{t.how}</small>
              </span>
              <Icon name="arrow" className="nudge" />
            </a>
          ))}
        </div>
      </section>

      <details className="card more">
        <summary>
          5 จุดที่คลิป AI มักพลาด <Icon name="chevron" size={20} className="tip-chev" />
        </summary>
        <ol className="signs">
          {SIGNS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="note">ไม่เจอจุดผิดก็ยังปลอมได้ ให้ดูว่าโพสต์จากบัญชีทางการไหม</p>
      </details>

      <button className="btn btn-ghost" onClick={onBack}>
        กลับหน้าแรก
      </button>
    </div>
  )
}
