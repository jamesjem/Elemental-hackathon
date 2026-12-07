// We do not auto-detect deepfakes: detectors are unreliable on re-shared media (see research report).
// Instead we guide people to tools that find where a picture really came from.
const TOOLS = [
  {
    name: 'Google Lens',
    url: 'https://lens.google.com/',
    how: 'กดรูปกล้อง แล้วเลือกรูปที่สงสัย ดูว่ารูปนี้เคยลงที่ไหน เมื่อไหร่',
  },
  {
    name: 'TinEye',
    url: 'https://tineye.com/',
    how: 'อัปโหลดรูป แล้วดูว่ามีรูปเก่ากว่านี้ไหม รูปเก่าที่เอามาเล่าใหม่ เป็นข่าวปลอมที่พบบ่อย',
  },
  {
    name: 'SynthID Detector (Google)',
    url: 'https://synthid.com/',
    how: 'ตรวจลายน้ำที่ AI บางเจ้าใส่ไว้ ถ้าไม่เจอลายน้ำ ไม่ได้แปลว่าเป็นของจริง',
  },
]

const SIGNS = [
  'ปากขยับไม่ตรงกับเสียงพูด',
  'ขอบหน้า ผม หรือฟันดูเบลอหรือกระพริบ',
  'แสงและเงาบนหน้าไม่เข้ากับฉากหลัง',
  'มือหรือนิ้วดูแปลก จำนวนนิ้วไม่ครบหรือเกิน',
  'เสียงราบเรียบผิดปกติ ไม่มีเสียงหายใจ',
]

export default function MediaScreen({ onBack }) {
  return (
    <div className="stack">
      <section className="hero small">
        <h1>รูป คลิป หรือเสียงน่าสงสัย</h1>
        <p>คลิปปลอมสมัยนี้เนียนมาก ดูด้วยตาไม่ออกก็ไม่แปลก สิ่งสำคัญคือเช็กว่ามาจากไหน</p>
      </section>

      <section className="card call-warning">
        <h2 className="section-title">📞 มีคนโทรมาขอเงิน เสียงเหมือนคนที่รู้จัก?</h2>
        <p>
          <strong>วางสาย แล้วโทรกลับเบอร์ที่บันทึกไว้ในเครื่องเอง</strong> มิจฉาชีพใช้ AI เลียนเสียงลูกหลานหรือเจ้าหน้าที่ได้
        </p>
      </section>

      <section className="card">
        <h2 className="section-title">เช็กว่ารูปมาจากไหน</h2>
        <div className="tools">
          {TOOLS.map((t) => (
            <a key={t.name} className="tool" href={t.url} target="_blank" rel="noopener noreferrer">
              <strong>{t.name} ›</strong>
              <span>{t.how}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="section-title">5 จุดที่คลิป AI มักพลาด</h2>
        <ol className="signs">
          {SIGNS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="note">ถ้าไม่เจอจุดผิดปกติ ก็ยังเป็นคลิปปลอมได้ ให้เช็กว่าเพจหรือคนที่โพสต์เป็นบัญชีทางการหรือไม่</p>
      </section>

      <button className="btn btn-ghost" onClick={onBack}>
        กลับไปตรวจข้อความ
      </button>
    </div>
  )
}
