// We do not auto-detect deepfakes: detectors are unreliable on re-shared media (see research report).
// Instead we guide people to tools that find where a picture really came from.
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

export default function MediaScreen({ onBack }) {
  return (
    <div className="stack">
      <section className="hero small">
        <span className="pill">ตรวจรูป · คลิป · เสียง</span>
        <h1>รูป คลิป หรือเสียงน่าสงสัย</h1>
        <p>คลิปปลอมเนียนมาก ดูไม่ออกก็ไม่แปลก ให้เช็กว่ามาจากไหน</p>
      </section>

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
