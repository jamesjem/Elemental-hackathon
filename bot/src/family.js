// Family bot summaries: pure functions over an elder's quiz answers. Rule-based, no AI quota.
// An answer: { day: 'YYYY-MM-DD', qid, type: 'media'|'scam'|'news', correct: bool, question: short text, at?: ISO }
import { addDays, SITE } from './dailyQuiz.js'

export const TYPES = ['media', 'scam', 'news']
export const TYPE_NAME = { media: 'รูป/คลิป AI', scam: 'ข้อความหลอก', news: 'ข่าวปลอม' }

export const statsUrl = (token) => `${SITE}?tab=family&t=${token}`

const ADVICE = {
  news: 'ชวนคุยว่าก่อนแชร์ข่าว ให้เช็กกับ AFNC/Cofact หรือส่งให้บอทเช็กก่อน',
  media: 'เตือนเรื่องคลิปปลอม AI เลียนเสียง/หน้าคนในครอบครัว ตั้งคำลับในครอบครัวไว้ถามกันเวลาโทรมาขอเงิน',
  scam: 'ย้ำว่าหน่วยงานไม่โทรหรือส่ง SMS ให้โอนเงิน ให้วางสายแล้วโทรกลับเบอร์ทางการ หรือโทร 1441',
}
const PRAISE = 'ท่านจับของปลอมได้ดีมาก ลองชมท่าน และชวนเล่นต่อทุกวันนะคะ'
const START = 'ชวนท่านตอบควิซตอนเช้า วันละข้อ ใช้เวลาไม่ถึงนาที'
const EXTRA = 'ถ้าท่านได้ข้อความหรือข่าวแปลก ๆ บอกให้ส่งต่อให้บอทเช็กก่อนทุกครั้ง'

const pct = (c, n) => (n ? Math.round((c / n) * 100) : 0)

function countByType(answers) {
  const by = Object.fromEntries(TYPES.map((t) => [t, { answered: 0, correct: 0 }]))
  for (const a of answers) if (by[a.type]) { by[a.type].answered++; if (a.correct) by[a.type].correct++ }
  return by
}

/** Type with the lowest accuracy among those answered (ties: earlier in TYPES), or null. */
export function weakestType(byType) {
  let worst = null
  for (const t of TYPES) {
    const { answered, correct } = byType[t]
    if (!answered) continue
    if (!worst || correct / answered < byType[worst].correct / byType[worst].answered) worst = t
  }
  return worst
}

/** 2–3 concrete lines for the child. Weak types (< 70% right) first, weakest first. */
export function adviceFor(byType) {
  const answered = TYPES.filter((t) => byType[t].answered)
  if (!answered.length) return [START, EXTRA]
  const weak = answered
    .filter((t) => byType[t].correct / byType[t].answered < 0.7)
    .sort((a, b) => byType[a].correct / byType[a].answered - byType[b].correct / byType[b].answered)
  const lines = weak.length ? weak.map((t) => ADVICE[t]) : [PRAISE]
  if (lines.length < 2) lines.push(EXTRA)
  return lines.slice(0, 3)
}

/** Sent to the child right after the elder answers (instead of waiting for 20:00). */
export function answerNote({ elderName, correct, type, question, token }) {
  const name = elderName || 'ผู้ใช้'
  const head = correct ? `✅ ${name} ตอบควิซวันนี้ถูก! 👏` : `❌ ${name} ตอบควิซวันนี้ยังไม่ถูก`
  const what = question ? `\nข้อ: ${question} (${TYPE_NAME[type] ?? 'ควิซ'})` : ''
  const tip = correct ? 'ลองทักไปชมท่านสักหน่อยนะคะ 😊' : `ลองทักไปคุยเรื่องนี้กันค่ะ\n💡 ${ADVICE[type] ?? EXTRA}`
  return `${head}${what}\n\n${tip}\n\nดูสถิติ: ${statsUrl(token)}`
}

/** Consecutive Thai days with ≥ 1 answer, ending today or yesterday. */
export function streakOf(days, today) {
  const set = new Set(days)
  let d = set.has(today) ? today : addDays(today, -1)
  let n = 0
  while (set.has(d)) { n++; d = addDays(d, -1) }
  return n
}

const newestFirst = (a, b) => (a.day === b.day ? String(b.at ?? '').localeCompare(String(a.at ?? '')) : a.day < b.day ? 1 : -1)

/** JSON for GET /api/family (the web stats page is built against exactly this shape). */
/** One dashboard card: today, last 7 days, streak. */
export function overviewOf({ elderName, token, answers, today }) {
  const from = addDays(today, -6)
  const week = answers.filter((a) => a.day >= from && a.day <= today)
  const todays = answers.filter((a) => a.day === today)
  return {
    elder: elderName || 'ผู้ใช้',
    token,
    today: todays.length ? (todays.every((a) => a.correct) ? 'right' : 'wrong') : 'none',
    week: { answered: week.length, correct: week.filter((a) => a.correct).length },
    level: assessWeek(week.length, week.filter((a) => a.correct).length).level,
    streak: streakOf([...new Set(answers.map((a) => a.day))], today),
  }
}

export function familyStats({ elderName, linkedDay, answers, today }) {
  const sorted = [...answers].sort(newestFirst)
  const total = { answered: answers.length, correct: answers.filter((a) => a.correct).length }
  const perDay = new Map()
  for (const a of answers) {
    const d = perDay.get(a.day) ?? { answered: 0, correct: 0 }
    d.answered++
    if (a.correct) d.correct++
    perDay.set(a.day, d)
  }
  const days = []
  for (let i = 27; i >= 0; i--) {
    const day = addDays(today, -i)
    days.push({ day, ...(perDay.get(day) ?? { answered: 0, correct: 0 }) })
  }
  const byType = countByType(answers)
  const first = sorted.at(-1)?.day
  return {
    ok: true,
    elder: elderName || 'ผู้ใช้',
    since: first && first < linkedDay ? first : linkedDay,
    total,
    streak: streakOf([...perDay.keys()], today),
    days,
    byType,
    recent: sorted.slice(0, 14).map((a) => ({ day: a.day, qid: a.qid, type: a.type, correct: !!a.correct, question: String(a.question ?? '').slice(0, 80) })),
    advice: adviceFor(byType),
  }
}

const mark = (a) => `${a.correct ? '✅' : '❌'} ${a.question}`

/**
 * 20:00 log for one elder, or null when there is nothing worth a push
 * (no answer today and none in the last 7 days: skip, to save LINE quota).
 */
export function dailyLog({ elderName, answers, today, token }) {
  const name = elderName || 'ผู้ใช้'
  const todays = answers.filter((a) => a.day === today)
  if (todays.length) {
    return [`📋 วันนี้ ${name} ตอบควิซแล้ว`, ...todays.map(mark), '', `ดูสถิติทั้งหมด: ${statsUrl(token)}`].join('\n')
  }
  const week = answers.filter((a) => a.day < today && a.day >= addDays(today, -7))
  if (!week.length) return null
  return `🌙 วันนี้ ${name} ยังไม่ได้ตอบควิซ\nลองทักไปชวนคุย หรือชวนเล่นด้วยกันพรุ่งนี้เช้านะคะ 😊\n\nดูสถิติ: ${statsUrl(token)}`
}

/**
 * ประเมิน: one level from how many questions were answered and how many were right.
 * 7 questions go out a week (one a day).
 */
export function assessWeek(answered, correct) {
  if (!answered) return { level: 'none', text: '⚪ ยังไม่ได้เริ่ม: สัปดาห์นี้ท่านยังไม่ได้ตอบควิซเลย' }
  const p = correct / answered
  if (p >= 0.8 && answered >= 5) return { level: 'great', text: '🟢 เก่งมาก: ตอบบ่อยและจับของปลอมได้แม่น' }
  if (p >= 0.8) return { level: 'good', text: '🟢 แม่นดี: ตอบถูกเกือบหมด แต่ยังเล่นไม่บ่อย ลองชวนเล่นทุกวัน' }
  if (p >= 0.5) return { level: 'ok', text: '🟡 พอใช้: ยังพลาดบางเรื่อง ควรช่วยทบทวน' }
  return { level: 'risk', text: '🔴 ควรช่วยเพิ่ม: พลาดมากกว่าครึ่ง เสี่ยงถูกหลอกได้' }
}

/** Sunday summary of the last 7 Thai days (today included); answers may reach 14 days back for the comparison. */
export function weeklySummary({ elderName, answers, today, token }) {
  const name = elderName || 'ผู้ใช้'
  const from = addDays(today, -6)
  const week = answers.filter((a) => a.day >= from && a.day <= today)
  const before = answers.filter((a) => a.day >= addDays(from, -7) && a.day < from)
  const by = countByType(week)
  const right = week.filter((a) => a.correct).length
  const lines = [
    `📊 สรุปสัปดาห์ของ ${name}`,
    '',
    `ตอบ ${week.length} จาก 7 ข้อที่ส่งไป`,
    week.length ? `✅ ตอบถูก ${right} จาก ${week.length} ข้อ (${pct(right, week.length)}%)` : null,
    '',
    '📝 ประเมิน',
    assessWeek(week.length, right).text,
  ]
  if (before.length && week.length) {
    const now = pct(right, week.length)
    const then = pct(before.filter((a) => a.correct).length, before.length)
    lines.push(now > then ? `📈 ดีขึ้นจากสัปดาห์ก่อน (${then}% → ${now}%)` : now < then ? `📉 ลดลงจากสัปดาห์ก่อน (${then}% → ${now}%)` : `เท่ากับสัปดาห์ก่อน (${now}%)`)
  }
  if (week.length) {
    lines.push('', 'แยกตามเรื่อง')
    for (const t of TYPES) if (by[t].answered) lines.push(`• ${TYPE_NAME[t]}: ถูก ${by[t].correct}/${by[t].answered}`)
    const weak = weakestType(by)
    if (weak && by[weak].correct < by[weak].answered) lines.push(`จุดที่ควรช่วย: ${TYPE_NAME[weak]}`)
    const missed = week.filter((a) => !a.correct && a.question).slice(0, 3)
    if (missed.length) lines.push('', '❌ ข้อที่พลาด', ...missed.map((a) => `• ${a.question}`))
  }
  const advice = adviceFor(by)
  if (week.length && week.length < 4) advice.unshift('ชวนท่านตอบควิซทุกเช้า วันละข้อ ใช้เวลาไม่ถึงนาที')
  lines.push('', '💡 คำแนะนำ', ...advice.slice(0, 3).map((t, i) => `${i + 1}. ${t}`), '', `ดูสถิติ: ${statsUrl(token)}`)
  return lines.filter((l) => l !== null).join('\n')
}
