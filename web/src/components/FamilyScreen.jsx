import { useEffect, useState } from 'react'
import { TYPE_LABEL, TYPE_ORDER, activeDays, chartBars, fetchFamily, percent, thaiDate, weakestType } from '../lib/family.js'
import Icon from './Icon.jsx'

// Family stats (?tab=family&t=<token>): for the child/grandchild, how their parent does in the daily LINE quiz.
export default function FamilyScreen({ token, onHome }) {
  const [state, setState] = useState({ status: 'loading' })
  const [tries, setTries] = useState(0)

  useEffect(() => {
    let alive = true
    setState({ status: 'loading' })
    fetchFamily(token).then((r) => {
      if (alive) setState(r.ok ? { status: 'ok', data: r.data } : { status: 'error', reason: r.reason })
    })
    return () => {
      alive = false
    }
  }, [token, tries])

  if (state.status === 'loading') {
    return (
      <div className="checking" role="status" aria-live="polite">
        <div className="spinner" aria-hidden="true" />
        <h1>กำลังโหลดสถิติ…</h1>
      </div>
    )
  }

  if (state.status === 'error') {
    const bad = state.reason === 'bad'
    return (
      <div className="stack">
        <section className="verdict verdict-grey" role="alert">
          <span className="verdict-badge"><Icon name="alert" size={34} stroke={2.5} /></span>
          <div>
            <p className="verdict-label">{bad ? 'เปิดไม่ได้' : 'ต่อเน็ตไม่ได้'}</p>
            <h1>{bad ? 'ลิงก์นี้ใช้ไม่ได้ ขอลิงก์ใหม่จากบอทครอบครัว' : 'โหลดสถิติไม่ได้ ลองใหม่อีกครั้ง'}</h1>
          </div>
        </section>
        {!bad && (
          <button className="btn btn-primary" onClick={() => setTries((t) => t + 1)}>
            ลองใหม่
          </button>
        )}
        <button className="btn btn-ghost" onClick={onHome}>ไปหน้าแรก</button>
      </div>
    )
  }

  const d = state.data
  const pct = percent(d.total.correct, d.total.answered)
  const weak = weakestType(d.byType)
  const bars = chartBars(d.days)
  const nDays = activeDays(d.days)

  return (
    <div className="stack family">
      <section className="hero small">
        <span className="pill">ครอบครัว · ควิซรายวัน</span>
        <h1>สถิติของ {d.elder}</h1>
        {d.since && <p className="hero-sub">เริ่มเล่นตั้งแต่ {thaiDate(d.since, true)}</p>}
      </section>

      <section className="family-stats" aria-label="สรุป">
        <div className="card family-stat">
          <strong>{d.total.answered}</strong>
          <span>ข้อที่ตอบแล้ว</span>
        </div>
        <div className="card family-stat">
          <strong>{pct === null ? '–' : `${pct}%`}</strong>
          <span>ตอบถูก</span>
        </div>
        <div className="card family-stat">
          <strong>{d.streak}</strong>
          <span>วันติดต่อกัน</span>
        </div>
      </section>

      {d.total.answered === 0 && (
        <p className="card note">ยังไม่ได้ตอบควิซเลย ชวน{d.elder}ตอบควิซในไลน์วันละข้อ</p>
      )}

      {d.days.length > 0 && (
        <section className="card">
          <h2 className="section-title">{d.days.length} วันล่าสุด</h2>
          <p className="note">เล่น {nDays} จาก {d.days.length} วัน</p>
          <div
            className="family-chart"
            role="img"
            aria-label={`กราฟ ${d.days.length} วัน: เล่น ${nDays} วัน ตอบ ${d.days.reduce((a, x) => a + x.answered, 0)} ข้อ`}
          >
            {bars.map((b) => (
              <div
                key={b.day}
                className="family-bar"
                title={`${thaiDate(b.day)}: ตอบ ${b.answered} ถูก ${b.correct}`}
              >
                <span className="family-bar-all" style={{ height: `${b.h * 100}%` }}>
                  <span className="family-bar-ok" style={{ height: b.answered ? `${(b.correct / b.answered) * 100}%` : 0 }} />
                </span>
              </div>
            ))}
          </div>
          <div className="family-chart-axis" aria-hidden="true">
            <span>{thaiDate(d.days[0].day)}</span>
            <span>{thaiDate(d.days[d.days.length - 1].day)}</span>
          </div>
          <p className="family-legend" aria-hidden="true">
            <span><i className="family-key-ok" /> ตอบถูก</span>
            <span><i className="family-key-all" /> ตอบผิด</span>
          </p>
        </section>
      )}

      <section className="card">
        <h2 className="section-title">ถูกกี่ % แยกตามเรื่อง</h2>
        <ul className="family-types">
          {TYPE_ORDER.map((t) => {
            const x = d.byType[t]
            const p = percent(x.correct, x.answered)
            return (
              <li key={t} className={weak === t ? 'weak' : ''}>
                <div className="family-type-head">
                  <strong>{TYPE_LABEL[t]}</strong>
                  <span>{p === null ? 'ยังไม่มี' : `${p}% (${x.correct}/${x.answered})`}</span>
                </div>
                <div className="progress family-meter" aria-hidden="true">
                  <span style={{ width: `${p ?? 0}%` }} />
                </div>
                {weak === t && (
                  <p className="family-weak">
                    <Icon name="alert" size={20} /> เรื่องนี้พลาดบ่อยที่สุด ช่วยคุยเรื่องนี้กันหน่อย
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {d.advice.length > 0 && (
        <section className="card">
          <h2 className="section-title">คำแนะนำสำหรับลูกหลาน</h2>
          <ul className="todo-list todo-green">
            {d.advice.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>
      )}

      {d.recent.length > 0 && (
        <section className="card">
          <h2 className="section-title">คำตอบล่าสุด</h2>
          <ul className="family-recent">
            {d.recent.map((r, k) => (
              <li key={`${r.day}-${r.qid}-${k}`} className={r.correct ? 'ok' : 'bad'}>
                <span className="family-mark" aria-label={r.correct ? 'ถูก' : 'ผิด'}>
                  <Icon name={r.correct ? 'check' : 'x'} size={22} stroke={3} />
                </span>
                <span className="family-recent-text">
                  {r.question || TYPE_LABEL[r.type] || 'คำถาม'}
                  <small>
                    {thaiDate(r.day)} · {TYPE_LABEL[r.type] || ''}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <button className="btn btn-ghost" onClick={onHome}>ไปหน้าแรก</button>
    </div>
  )
}
