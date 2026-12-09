// Family bot (bot 2, a second LINE channel on this Worker at /family): children and grandchildren
// link to an elder with a 6-digit code from bot 1, then get each answer as it happens, a 20:00 nudge for quiet days and a Sunday summary.
// Secrets: FAMILY_CHANNEL_SECRET, FAMILY_CHANNEL_ACCESS_TOKEN. Bot 1's token is only used to read the elder's name.
import { addDays, isSunday, shortQuestion, thaiDay } from './dailyQuiz.js'
import { answerNote, dailyLog, familyStats, overviewOf, statsUrl, weeklySummary } from './family.js'
import { getProfileName, push, reply, verifySignature } from './line.js'

const CODE_HOURS = 24
const text = (t) => ({ type: 'text', text: t })

const HOW_TO =
  'สวัสดีค่ะ 🙏 บอทครอบครัว “เช็กก่อนส่ง”\n\n' +
  'เริ่มใช้ 2 ขั้น\n' +
  '1. ให้ผู้ใหญ่ในบ้านกดปุ่ม “ให้ลูกหลานดูผล” (หรือพิมพ์ “ลิงก์ครอบครัว”) ในแชตเช็กก่อนส่ง\n' +
  '2. ส่งรหัส 6 หลักที่ได้มาที่นี่\n\n' +
  'หลังเชื่อมแล้ว กดปุ่มเมนูด้านล่างได้เลย\n• สรุปวันนี้: ท่านตอบควิซถูกไหม\n• หน้าสถิติ: ผลทั้งสัปดาห์\n\n' +
  'ท่านตอบควิซเมื่อไร ผลจะส่งมาที่นี่ทันที วันอาทิตย์ 2 ทุ่มจะสรุปทั้งสัปดาห์ พร้อมคำแนะนำ\n' +
  'เลิกรับ พิมพ์ “ยกเลิกครอบครัว”'

/** Random 6-digit code. */
const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0')

/** Random url-safe token (32 chars) for the stats page link. */
export function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(24))
  return btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

/** Bot 1: a fresh code for this elder (older codes of theirs are removed). */
export async function createFamilyCode(db, elderId, now = new Date()) {
  if (!db || !elderId) return null
  await db.prepare('DELETE FROM family_codes WHERE elder_id = ?1 OR expires_at < ?2').bind(elderId, now.toISOString()).run()
  const expires = new Date(now.getTime() + CODE_HOURS * 3600000).toISOString()
  for (let i = 0; i < 5; i++) {
    const code = newCode()
    const res = await db.prepare('INSERT OR IGNORE INTO family_codes (code, elder_id, expires_at) VALUES (?1, ?2, ?3)').bind(code, elderId, expires).run()
    if (res?.meta?.changes) return code
  }
  return null
}

/** Family bot: the child typed a code. Returns the link row, or null if the code is wrong or expired. */
export async function redeemCode(env, code, childId, now = new Date()) {
  const db = env.DB
  const row = await db.prepare('SELECT elder_id FROM family_codes WHERE code = ?1 AND expires_at >= ?2').bind(code, now.toISOString()).first()
  if (!row) return null
  const name = (await getProfileName(env.LINE_CHANNEL_ACCESS_TOKEN, row.elder_id)) || 'ผู้ใช้'
  await db.prepare(
    'INSERT OR IGNORE INTO family_links (elder_id, child_id, token, elder_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5)',
  ).bind(row.elder_id, childId, newToken(), name, now.toISOString()).run()
  await db.prepare('UPDATE family_links SET elder_name = ?1 WHERE elder_id = ?2 AND child_id = ?3').bind(name, row.elder_id, childId).run()
  return db.prepare('SELECT elder_id, child_id, token, elder_name, created_at FROM family_links WHERE elder_id = ?1 AND child_id = ?2')
    .bind(row.elder_id, childId).first()
}

/** Bot 1 → children: push the elder's fresh answer to every linked child right away. 1 push per child. */
export async function notifyFamily(env, elderId, { qid, type, correct }) {
  if (!env.DB || !env.FAMILY_CHANNEL_ACCESS_TOKEN || !elderId) return 0
  const { results } = await env.DB.prepare('SELECT child_id, token, elder_name FROM family_links WHERE elder_id = ?1').bind(elderId).all()
  if (!results?.length) return 0
  const kept = await env.DB.prepare('SELECT question FROM quiz_days WHERE qid = ?1 LIMIT 1').bind(qid).first().catch(() => null)
  const question = shortQuestion(qid, kept?.question ?? '')
  let sent = 0
  for (const l of results.slice(0, 5)) {
    const status = await push(env.FAMILY_CHANNEL_ACCESS_TOKEN, l.child_id, [text(answerNote({ elderName: l.elder_name, correct, type, question, token: l.token }))])
    if (status >= 200 && status < 300) sent++
  }
  return sent
}

/** All quiz answers of an elder, with a short question text. */
export async function answersOf(db, elderId, fromDay = '0000-00-00') {
  const { results } = await db.prepare(
    `SELECT a.day, a.qid, a.type, a.correct, a.created_at AS at, d.question
     FROM quiz_answers a LEFT JOIN quiz_days d ON d.qid = a.qid
     WHERE a.user_id = ?1 AND a.day >= ?2 ORDER BY a.day, a.created_at`,
  ).bind(elderId, fromDay).all()
  return (results ?? []).map((r) => ({ ...r, correct: !!r.correct, question: shortQuestion(r.qid, r.question) }))
}

const linksOfChild = async (db, childId) =>
  (await db.prepare('SELECT elder_id, token, elder_name FROM family_links WHERE child_id = ?1 ORDER BY id').bind(childId).all()).results ?? []

/** One summary text per linked elder ('day' | 'week'). */
async function summaries(db, links, kind, today) {
  const out = []
  for (const l of links) {
    const answers = await answersOf(db, l.elder_id, addDays(today, kind === 'week' ? -13 : -7))
    const args = { elderName: l.elder_name, answers, today, token: l.token }
    out.push(kind === 'week' ? weeklySummary(args) : dailyLog(args) ?? `วันนี้ ${l.elder_name || 'ผู้ใช้'} ยังไม่ได้ตอบควิซ และสัปดาห์นี้ยังไม่ได้เล่นเลย ลองชวนท่านพิมพ์ “ควิซ” ในแชตเช็กก่อนส่งนะคะ`)
  }
  return out
}

const clean = (t) => String(t ?? '').replace(/[\s!?.]+/g, '')

/** Bot 1 → elder: confirm that a child is now linked (1 push). */
async function tellElderLinked(env, link) {
  const child = (await getProfileName(env.FAMILY_CHANNEL_ACCESS_TOKEN, link.child_id)) || 'ลูกหลาน'
  await push(env.LINE_CHANNEL_ACCESS_TOKEN, link.elder_id, [text(`👨‍👩‍👧 ${child} เชื่อมกับคุณแล้วค่ะ\nทุกครั้งที่คุณตอบควิซ ${child} จะเห็นผลทันที (ไม่เห็นแชตหรือข้อความที่ส่งมาตรวจ)`)])
}

/** Replies of the family bot to one event. */
export async function familyReply(env, event) {
  const db = env.DB
  if (event.type === 'follow') return [text(HOW_TO)]
  if (event.type !== 'message' || event.message?.type !== 'text' || !db) return event.type === 'message' ? [text(HOW_TO)] : []
  const childId = event.source?.userId
  if (event.source?.type !== 'user' || !childId) return [text('ใช้บอทครอบครัวในแชตส่วนตัวนะคะ 🙏')]
  const t = clean(event.message.text)
  const today = thaiDay()

  if (/^\d{6}$/.test(t)) {
    const link = await redeemCode(env, t, childId)
    if (link) await tellElderLinked(env, link)
    if (!link) return [text('รหัสนี้ใช้ไม่ได้ หรือหมดอายุแล้วค่ะ 🙏\nให้ผู้ใหญ่พิมพ์ “ลิงก์ครอบครัว” ในแชตเช็กก่อนส่งเพื่อขอรหัสใหม่')]
    return [text(`เชื่อมกับ ${link.elder_name || 'ผู้ใช้'} แล้วค่ะ 🎉\n\nสิ่งที่จะได้รับ\n• ทันทีที่ท่านตอบควิซ: ถูกหรือผิด พร้อมวิธีช่วย\n• 2 ทุ่ม: เตือนถ้าวันนี้ท่านยังไม่ได้เล่น\n• วันอาทิตย์: สรุปทั้งสัปดาห์ พร้อมคำแนะนำ\n\nหน้าสถิติ: ${statsUrl(link.token)}\n\nพิมพ์ “สรุปวันนี้” ดูได้ทุกเมื่อ`)]
  }
  const links = await linksOfChild(db, childId)
  if (/^ยกเลิกครอบครัว/.test(t)) {
    await db.prepare('DELETE FROM family_links WHERE child_id = ?1').bind(childId).run()
    return [text(links.length ? 'ยกเลิกการเชื่อมแล้วค่ะ จะไม่ส่งสรุปมาอีก 🙏' : 'ยังไม่ได้เชื่อมกับใครค่ะ')]
  }
  const kind = /^สรุปวันนี้/.test(t) ? 'day' : /^สรุปสัปดาห์/.test(t) ? 'week' : /^สถิติ/.test(t) ? 'stats' : null
  if (!kind) return [text(HOW_TO)]
  if (!links.length) return [text('ยังไม่ได้เชื่อมกับผู้ใหญ่ในบ้านค่ะ\nให้ท่านพิมพ์ “ลิงก์ครอบครัว” ในแชตเช็กก่อนส่ง แล้วส่งรหัส 6 หลักมาที่นี่')]
  if (kind === 'stats') return [text(`📊 หน้าสถิติครอบครัว${links.length > 1 ? ` (${links.length} คน ในหน้าเดียว)` : ''}\n${statsUrl(links[0].token)}`)]
  return (await summaries(db, links.slice(0, 5), kind, today)).map(text)
}

let warned = false

/** POST /family: the family bot's webhook. Without its secrets it answers 200 and does nothing (bot 1 keeps working). */
export async function familyWebhook(request, env, ctx) {
  if (request.method !== 'POST') return new Response('เช็กก่อนส่ง family bot', { status: 200 })
  if (!env.FAMILY_CHANNEL_SECRET || !env.FAMILY_CHANNEL_ACCESS_TOKEN) {
    if (!warned) console.warn('family bot: FAMILY_CHANNEL_SECRET / FAMILY_CHANNEL_ACCESS_TOKEN not set')
    warned = true
    return new Response('ok')
  }
  const body = await request.text()
  if (!(await verifySignature(body, request.headers.get('x-line-signature'), env.FAMILY_CHANNEL_SECRET))) {
    return new Response('bad signature', { status: 401 })
  }
  let events = []
  try {
    events = JSON.parse(body).events ?? []
  } catch {
    return new Response('bad json', { status: 400 })
  }
  ctx.waitUntil(Promise.allSettled(events.map(async (e) => {
    if (!e.replyToken) return
    const messages = await familyReply(env, e)
    if (messages.length) await reply(env.FAMILY_CHANNEL_ACCESS_TOKEN, e.replyToken, messages)
  })).then((rs) => rs.filter((r) => r.status === 'rejected').forEach((r) => console.error('family event failed', r.reason))))
  return new Response('ok')
}

/**
 * 20:00 Thai: one push per child (all their elders in it, ≤ 5). Sundays (or weekly = true): the weekly summary.
 * Every push costs LINE quota (free plan ≈ 300 a month), so a quiet elder (no answer for 7 days) is skipped on weekdays.
 */
export async function eveningPush(env, { weekly } = {}) {
  const token = env.FAMILY_CHANNEL_ACCESS_TOKEN
  if (!env.DB || !token) return { sent: 0, skipped: 0, failed: 0 }
  const today = thaiDay()
  const week = weekly ?? isSunday(today)
  const { results } = await env.DB.prepare('SELECT elder_id, child_id, token, elder_name FROM family_links ORDER BY id').all()
  const byChild = new Map()
  for (const l of results ?? []) byChild.set(l.child_id, [...(byChild.get(l.child_id) ?? []), l])
  let sent = 0, skipped = 0, failed = 0
  for (const [child, links] of byChild) {
    const texts = []
    for (const l of links.slice(0, 5)) {
      const answers = await answersOf(env.DB, l.elder_id, addDays(today, week ? -13 : -7))
      const args = { elderName: l.elder_name, answers, today, token: l.token }
      // Answers already reached the child when they were given: the evening only nudges quiet elders.
      if (!week && answers.some((a) => a.day === today)) continue
      const t = week ? weeklySummary(args) : dailyLog(args)
      if (t) texts.push(text(t))
    }
    if (!texts.length) { skipped++; continue }
    const status = await push(token, child, texts)
    if (status >= 200 && status < 300) sent++
    else if (status === 403 || status === 404) {
      await env.DB.prepare('DELETE FROM family_links WHERE child_id = ?1').bind(child).run().catch(() => {})
      failed++
    } else failed++
  }
  console.log('family evening push', { week, sent, skipped, failed })
  return { week, sent, skipped, failed }
}

/** Data for GET /api/family?t=<token>, or null for an unknown token. */
export async function statsFor(db, token, today = thaiDay()) {
  if (!db || !/^[A-Za-z0-9_-]{24,64}$/.test(token ?? '')) return null
  const link = await db.prepare('SELECT elder_id, child_id, elder_name, created_at FROM family_links WHERE token = ?1').bind(token).first()
  if (!link) return null
  const answers = await answersOf(db, link.elder_id)
  // Every elder the same child follows, so one link shows the whole family.
  const family = []
  for (const l of (await linksOfChild(db, link.child_id)).slice(0, 10)) {
    const theirs = l.elder_id === link.elder_id ? answers : await answersOf(db, l.elder_id, addDays(today, -40))
    family.push(overviewOf({ elderName: l.elder_name, token: l.token, answers: theirs, today }))
  }
  return { ...familyStats({ elderName: link.elder_name, linkedDay: thaiDay(new Date(link.created_at)), answers, today }), family }
}
