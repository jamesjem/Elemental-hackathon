import { useState } from 'react'
import { GLOSSARY } from '../lib/glossary.js'
import { LESSONS } from '../lib/lessons.js'
import Icon from './Icon.jsx'

export default function LearnScreen({ onBack, onQuiz }) {
  // Tabs: the lessons, then the word list (i === LESSONS.length).
  const [i, setI] = useState(0)
  const words = i === LESSONS.length
  const l = LESSONS[i]

  return (
    <div className="stack">
      <section className="hero small">
        <span className="pill">รู้ทัน AI · {words ? 'คำศัพท์' : `${i + 1} จาก ${LESSONS.length}`}</span>
        <h1>
          รู้ทัน <span className="hl-ink">AI</span> และสื่อปลอม
        </h1>
      </section>

      <nav className="learn-steps" aria-label="หัวข้อ">
        {LESSONS.map((x, k) => (
          <button key={x.id} aria-current={k === i} onClick={() => setI(k)}>
            {x.tab}
          </button>
        ))}
        <button aria-current={words} onClick={() => setI(LESSONS.length)}>
          คำศัพท์
        </button>
      </nav>

      {words ? (
        <Glossary />
      ) : (
        <article className="card lesson" key={l.id}>
          <span className={`pill ${l.tone}`}>{l.pill}</span>
          <h2>{l.title}</h2>
          <p>{l.intro}</p>

          {l.media && <LessonMedia m={l.media} />}

          {l.example && (
            <p className="example">
              <strong>{l.example.label}</strong>
              {l.example.text}
            </p>
          )}

          {l.points && (
            <ul className="reasons">
              {l.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}

          {l.signs && (
            <>
              <h3 className="section-title">สังเกตจาก</h3>
              <ul className="signs-list">
                {l.signs.map((s) => (
                  <li key={s}>
                    <Icon name="alert" size={18} /> {s}
                  </li>
                ))}
              </ul>
            </>
          )}

          <p className="do-box">
            <strong>{l.todo ? 'ควรทำ: ' : 'จำไว้: '}</strong>
            {l.todo ?? l.remember}
          </p>
        </article>
      )}

      <button type="button" className="learn-card" onClick={() => onQuiz('media')}>
        <span className="tile-icon tile-amber"><Icon name="image" size={24} /></span>
        <span>
          <strong>ทายรูป/คลิป: จริงหรือปลอม?</strong>
          <small>ฝึกดูรูป AI และคลิป Deepfake ของจริง</small>
        </span>
        <Icon name="arrow" className="nudge" />
      </button>

      <div className="learn-nav">
        <button className="btn btn-ghost" onClick={() => (i ? setI(i - 1) : onBack())}>
          {i ? 'ย้อนกลับ' : 'หน้าแรก'}
        </button>
        {words ? (
          <button className="btn btn-amber" onClick={() => onQuiz('mix')}>
            ลองฝึกจับโกง
          </button>
        ) : (
          <button className="btn btn-amber" onClick={() => setI(i + 1)}>
            ถัดไป <Icon name="arrow" className="nudge" />
          </button>
        )}
      </div>
    </div>
  )
}

function Glossary() {
  return (
    <article className="card lesson">
      <span className="pill">คำศัพท์ {GLOSSARY.length} คำ</span>
      <h2>คำที่ควรรู้ เรื่อง AI และกลโกง</h2>
      <dl className="glossary">
        {GLOSSARY.map((g) => (
          <div key={g.term}>
            <dt>
              {g.term} <small lang="en">{g.en}</small>
            </dt>
            <dd>{g.meaning}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

function LessonMedia({ m }) {
  return (
    <figure className="lesson-media">
      <div className="media-frame">
        <span className="fake-badge">ของปลอม · ตัวอย่าง</span>
        {m.type === 'video' ? (
          <video src={m.src} poster={m.poster} controls playsInline preload="none" aria-label={m.alt} />
        ) : (
          <img src={m.src} alt={m.alt} loading="lazy" />
        )}
      </div>
      <figcaption>
        {m.caption}
        <small>
          ที่มา:{' '}
          {m.creditUrl ? (
            <a href={m.creditUrl} target="_blank" rel="noopener noreferrer">
              {m.credit}
            </a>
          ) : (
            m.credit
          )}
        </small>
      </figcaption>
    </figure>
  )
}
