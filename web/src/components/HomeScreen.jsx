import { useState } from 'react'
import { tipOfTheDay } from '../lib/tips.js'
import Icon from './Icon.jsx'

const EXAMPLE =
  'ด่วน! ศูนย์ AOC 1441 แจ้งว่าบัญชีของท่านพัวพันกับการฟอกเงิน กรุณาแอดไลน์ @aoc-police เพื่อยืนยันตัวตน และโอนเงินเข้าบัญชีปลอดภัยภายใน 24 ชม.'

const canPaste = typeof navigator !== 'undefined' && !!navigator.clipboard?.readText

export default function HomeScreen({ text, onText, onCheck }) {
  const tip = tipOfTheDay()
  const [pasteFailed, setPasteFailed] = useState(false)

  async function paste() {
    try {
      const t = await navigator.clipboard.readText()
      if (t) onText(t)
      else setPasteFailed(true)
    } catch {
      setPasteFailed(true) // LINE's in-app browser may block it: fall back to long-press
    }
  }

  return (
    <div className="stack">
      <form
        className="hero-band"
        onSubmit={(e) => {
          e.preventDefault()
          onCheck()
        }}
      >
        <span className="pill pill-hero">ตรวจข่าวปลอม · กลโกง · ลิงก์</span>
        <h1>
          <label htmlFor="claim">
            ได้ข้อความ<span className="hl">แปลก ๆ</span> มา?
          </label>
        </h1>
        <p className="hero-sub">วางข้อความหรือลิงก์ แล้วกดตรวจ</p>
        <div className="claim-wrap">
          <textarea
            id="claim"
            value={text}
            onChange={(e) => onText(e.target.value)}
            placeholder="กดค้างตรงนี้ แล้วเลือก “วาง”"
            rows={3}
          />
          {canPaste && !text && (
            <button type="button" className="chip paste" onClick={paste}>
              <Icon name="paste" size={20} /> วาง
            </button>
          )}
          {text && (
            <button type="button" className="clear" onClick={() => onText('')} aria-label="ล้างข้อความ">
              <Icon name="x" size={18} />
            </button>
          )}
        </div>
        {pasteFailed && <p className="hero-note">วางอัตโนมัติไม่ได้ ให้กดค้างในช่อง แล้วเลือก “วาง”</p>}
        <button type="submit" className="btn btn-light btn-big" disabled={!text.trim()}>
          ตรวจเลย <Icon name="arrow" className="nudge" />
        </button>
        <div className="hero-foot">
          <span>ฟรี · ไม่ต้องสมัคร · ไม่เก็บข้อความ</span>
          {!text && (
            <button type="button" className="hero-link" onClick={() => onText(EXAMPLE)}>
              ลองตัวอย่าง
            </button>
          )}
        </div>
      </form>

      {/* รูป/คลิป, รู้ทัน AI and ควิซ live in the bottom bar now; the hotline stays here, one tap away. */}
      <a className="learn-card call-card" href="tel:1441">
        <span className="tile-icon tile-red"><Icon name="phone" size={24} /></span>
        <span>
          <strong>โทร 1441 สายด่วนกลโกงออนไลน์</strong>
          <small>ถูกหลอก หรือสงสัย โทรถามได้ 24 ชั่วโมง</small>
        </span>
        <Icon name="arrow" className="nudge" />
      </a>

      <a className="learn-card app-card" href="./android.html">
        <span className="tile-icon tile-blue"><Icon name="shield" size={24} /></span>
        <span>
          <strong>แอปเตือนเว็บหลอก</strong>
          <small>Android · เด้งเตือนเมื่อเปิดเว็บปลอม</small>
        </span>
        <Icon name="arrow" className="nudge" />
      </a>

      <details className="tip">
        <summary>
          <span className="tile-icon tile-blue small"><Icon name="bulb" size={20} /></span>
          <span className="tip-title">{tip.title}</span>
          <Icon name="chevron" size={20} className="tip-chev" />
        </summary>
        <p>{tip.body}</p>
      </details>

      <p className="legal">
        <a href="./privacy.html">ความเป็นส่วนตัว</a> · <a href="./terms.html">ข้อกำหนดการใช้งาน</a>
      </p>
    </div>
  )
}
