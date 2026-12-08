// We do not guess deepfakes: detectors are unreliable on re-shared media (see research report).
// We only read AI labels written in the file, then guide people to tools that find where a picture came from.
import { useState } from 'react'
import { checkFileLabel } from '../lib/imageMeta.js'
import { videoFrames } from '../lib/videoFrames.js'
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

/** Online check of a video: its start, middle and end frames; the most suspicious frame counts. */
async function checkVideoOnline(file) {
  const all = (await Promise.all((await videoFrames(file)).map((f) => checkImageOnline(f)))).filter(Boolean)
  if (!all.length) return null
  const max = (k) => Math.max(...all.map((r) => r[k] ?? 0))
  return {
    score: max('score'),
    likely: all.some((r) => r.likely),
    faceSwapScore: max('faceSwapScore'),
    faceSwap: all.some((r) => r.faceSwap),
  }
}

function Verdict({ tone, label, title, children }) {
  return (
    <div className={`verdict verdict-${tone}`} aria-live="polite">
      <span className="verdict-badge"><Icon name={tone === 'orange' ? 'alert' : 'question'} size={30} stroke={3} /></span>
      <div>
        <p className="verdict-label">ผลตรวจ: {label}</p>
        <h1>{title}</h1>
        <p className="verdict-reason">{children}</p>
      </div>
    </div>
  )
}

function ImageCheck() {
  const [state, setState] = useState(null) // null | 'busy' | { video, label, genai, unreadable } | 'error'

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // let the same file be picked again
    if (!file) return
    const video = file.type.startsWith('video/')
    setState('busy')
    try {
      // The label in the file is certain and stays on the phone; only without one ask the online checker.
      const label = await checkFileLabel(file)
      if (label) return setState({ video, label })
      if (!video) return setState({ video, genai: await checkImageOnline(file) })
      try {
        setState({ video, genai: await checkVideoOnline(file) })
      } catch {
        setState({ video, unreadable: true }) // the phone could not open the clip to take frames
      }
    } catch {
      setState('error')
    }
  }

  const done = state && typeof state === 'object' ? state : null
  const it = done?.video ? 'คลิปนี้' : 'รูปนี้'
  const unsure = 'แต่ยังปลอมได้ เครื่องตรวจพลาดได้ ให้เช็กว่ามาจากไหนด้านล่าง'
  return (
    <section className="card stack">
      <h2 className="section-title">ตรวจรูปหรือคลิปว่าทำด้วย AI ไหม</h2>
      <p className="note">ดูป้ายที่โปรแกรม AI ฝังไว้ในไฟล์ ถ้าไม่มี จะส่งรูป (หรือภาพนิ่ง 3 ภาพจากคลิป) ไปให้ระบบตรวจรูป AI ดู ไม่เก็บไว้</p>
      <label className="btn btn-primary">
        <Icon name="image" /> {state === 'busy' ? 'กำลังตรวจ…' : 'เลือกรูปหรือคลิปจากเครื่อง'}
        <input type="file" accept="image/*,video/*" onChange={onFile} hidden disabled={state === 'busy'} />
      </label>

      {state === 'error' && <p className="note">เปิดไฟล์นี้ไม่ได้ ลองไฟล์อื่น</p>}

      {done?.label && (
        <Verdict tone="orange" label="พบร่องรอย AI" title={`${it}${done.label.edited ? 'ถูกแก้' : 'สร้าง'}ด้วย AI`}>
          {done.label.tool ? `ในไฟล์เขียนว่าทำด้วย ${done.label.tool}` : 'ในไฟล์มีป้ายกำกับว่าทำด้วย AI'} อย่าเชื่อว่าเป็นเหตุการณ์จริง และอย่าส่งต่อ
        </Verdict>
      )}

      {done && !done.label && done.genai?.likely && (
        <Verdict tone="orange" label="น่าจะทำด้วย AI" title={`${it}น่าจะสร้างด้วย AI`}>
          ระบบตรวจรูปมั่นใจ {Math.round(done.genai.score * 100)}% อย่าเชื่อว่าเป็นเหตุการณ์จริง และอย่าส่งต่อ
        </Verdict>
      )}

      {done && !done.label && !done.genai?.likely && done.genai?.faceSwap && (
        <Verdict tone="orange" label="น่าจะเป็น deepfake" title={`หน้าคนใน${it}น่าจะถูกเปลี่ยนด้วย AI`}>
          ระบบตรวจมั่นใจ {Math.round(done.genai.faceSwapScore * 100)}% อย่าเชื่อว่าคนนี้พูดหรือทำแบบนั้นจริง และอย่าส่งต่อ
        </Verdict>
      )}

      {done && !done.label && !done.genai?.likely && !done.genai?.faceSwap && (
        <Verdict
          tone="grey"
          label="ไม่แน่ใจ"
          title={done.unreadable ? 'เปิดคลิปนี้ตรวจในเครื่องไม่ได้' : done.genai ? `ตรวจไม่พบว่า${it}ทำด้วย AI` : 'ไม่พบป้าย AI ในไฟล์'}
        >
          {done.video && !done.unreadable ? `คลิปเปลี่ยนหน้าคนบางแบบยังจับไม่ได้ ${unsure}` : unsure}
        </Verdict>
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
