import { useState } from 'react'
import { tipOfTheDay } from '../lib/tips.js'
import Icon from './Icon.jsx'

const EXAMPLE =
  'ด่วน! ศูนย์ AOC 1441 แจ้งว่าบัญชีของท่านพัวพันกับการฟอกเงิน กรุณาแอดไลน์ @aoc-police เพื่อยืนยันตัวตน และโอนเงินเข้าบัญชีปลอดภัยภายใน 24 ชม.'

const canPaste = typeof navigator !== 'undefined' && !!navigator.clipboard?.readText

export default function HomeScreen({ text, onText, onCheck, onMedia, onQuiz }) {
  const tip = tipOfTheDay()
  const [pasteFailed, setPasteFailed] = useState(false)

  async function paste() {
    try {
      const t = await navigator.clipboard.readText()
      if (t) onText(t)
      else setPasteFailed(true)
    } catch {
      setPasteFailed(true) // e.g. LINE's in-app browser blocks it: fall back to long-press
    }
  }

  return (
    <div className="stack">
      <section className="hero hero-band">
        <div className="hero-art" aria-hidden>
          <Icon name="shield" size={64} stroke={1.6} />
          <Icon name="check" size={30} stroke={3} className="hero-check" />
        </div>
        <h1>
          ได้ข้อความแปลก ๆ มา?
          <span>เช็กก่อนส่งต่อให้คนที่รัก</span>
        </h1>
        <ul className="hero-points">
          <li>ฟรี</li>
          <li>ไม่ต้องสมัคร</li>
          <li>ไม่เก็บข้อความ</li>
        </ul>
      </section>

      <form
        className="card input-card"
        onSubmit={(e) => {
          e.preventDefault()
          onCheck()
        }}
      >
        <div className="label-row">
          <label htmlFor="claim" className="label">
            วางข้อความ ข่าว หรือลิงก์ที่สงสัย
          </label>
          {canPaste && !text && (
            <button type="button" className="chip" onClick={paste}>
              <Icon name="paste" size={20} /> วาง
            </button>
          )}
        </div>
        <textarea
          id="claim"
          value={text}
          onChange={(e) => onText(e.target.value)}
          placeholder="กดค้างในช่องนี้ แล้วเลือก “วาง”"
          rows={5}
        />
        {pasteFailed && <p className="note">วางอัตโนมัติไม่ได้ ให้กดค้างในช่องด้านบน แล้วเลือก “วาง”</p>}
        <button type="submit" className="btn btn-primary btn-big" disabled={!text.trim()}>
          ตรวจเลย <Icon name="arrow" />
        </button>
        <div className="input-foot">
          {text ? (
            <button type="button" className="link" onClick={() => onText('')}>
              ล้างข้อความ
            </button>
          ) : (
            <button type="button" className="link" onClick={() => onText(EXAMPLE)}>
              ลองดูตัวอย่าง
            </button>
          )}
        </div>
      </form>

      <div className="tiles">
        <button className="card tile" onClick={onMedia}>
          <span className="tile-icon tile-blue"><Icon name="image" size={28} /></span>
          <strong>รูป คลิป เสียง</strong>
          <small>วิธีเช็กว่าของจริงไหม</small>
        </button>
        <button className="card tile" onClick={onQuiz}>
          <span className="tile-icon tile-amber"><Icon name="quiz" size={28} /></span>
          <strong>ฝึกจับโกง</strong>
          <small>5 ข้อ ใช้เวลา 2 นาที</small>
        </button>
      </div>

      <aside className="card tip">
        <p className="eyebrow">
          <Icon name="book" size={18} /> รู้ทันกลโกงวันนี้
        </p>
        <h2>{tip.title}</h2>
        <p>{tip.body}</p>
      </aside>

      <a className="hotline" href="tel:1441">
        <Icon name="phone" />
        <span>
          <strong>ถูกหลอกโอนเงิน? โทร 1441</strong>
          <small>สายด่วนตำรวจไซเบอร์ ตลอด 24 ชั่วโมง</small>
        </span>
      </a>

      <p className="disclaimer">เครื่องมืออัตโนมัติ อาจผิดพลาดได้ · ข้อมูลจาก Cofact และศูนย์ต่อต้านข่าวปลอม</p>
    </div>
  )
}
