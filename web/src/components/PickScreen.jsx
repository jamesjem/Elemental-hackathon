// Cofact's similarity search is loose, so a person confirms the match before we show red/green.
function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return ''
  }
}

export default function PickScreen({ matches, onPick, onNone }) {
  return (
    <div className="stack">
      <section className="hero small">
        <h1>เจอเรื่องที่คล้ายกัน</h1>
        <p>เรื่องไหนตรงกับข้อความที่คุณได้รับ?</p>
      </section>

      {matches.map((m) => (
        <article key={m.id} className="card match">
          <p className="eyebrow">
            {m.sourceName} · {formatDate(m.date)}
          </p>
          <p className="match-text">{m.title}</p>
          <button className="btn btn-secondary" onClick={() => onPick(m)}>
            ใช่ เรื่องนี้
          </button>
        </article>
      ))}

      <button className="btn btn-ghost" onClick={onNone}>
        ไม่ตรงกับเรื่องไหนเลย
      </button>
    </div>
  )
}
