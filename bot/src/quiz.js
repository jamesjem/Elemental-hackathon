// Daily quiz in bot 1: the day's question (cached in D1), subscriptions, answers and the 08:00 push.
import { QUIZ } from '../../web/src/lib/quiz.js'
import { bankItem, newsLists, newsPick, parseAnswer, slotOf, thaiDay, addDays } from './dailyQuiz.js'
import { push } from './line.js'
import { answerMessage, questionMessages } from './quizMessages.js'
import { notifyFamily } from './familyBot.js'

const nowIso = () => new Date().toISOString()

/** Chat id + kind of an event's source (where the quiz goes). */
export function chatOf(source = {}) {
  if (source.type === 'group') return { chatId: source.groupId, kind: 'group' }
  if (source.type === 'room') return { chatId: source.roomId, kind: 'room' }
  return { chatId: source.userId, kind: 'user' }
}

const recordOf = (day, qid) => {
  const b = bankItem(qid)
  return { day, qid, type: b.type, fake: b.fake, question: b.type === 'scam' ? b.item.text : '', url: null, why: null }
}

async function usedElsewhere(db, qid, day) {
  return !!(await db.prepare('SELECT 1 FROM quiz_days WHERE qid = ?1 AND day <> ?2').bind(qid, day).first())
}

/** The news question for news slot k, skipping any headline already used (the index can change when it is refreshed). */
async function pickNews(db, day, k) {
  // Small columns only (~5k AFNC rows, once a day); the chosen row's explanation is read after.
  const { results } = await db.prepare("SELECT id, source, title, verdict FROM factchecks WHERE source = 'afnc' ORDER BY id").all()
  const { trueList, fakeList } = newsLists(results ?? [])
  for (let j = 0; j < 30; j++) {
    const p = newsPick(k + j * 1009, trueList.length, fakeList.length)
    if (!p) return null
    const row = (p.fake ? fakeList : trueList)[p.index]
    const qid = `f:${row.id}`
    if (await usedElsewhere(db, qid, day)) continue
    const more = await db.prepare('SELECT explanation, url FROM factchecks WHERE id = ?1 LIMIT 1').bind(row.id).first()
    return { day, qid, type: 'news', fake: p.fake, question: row.title, url: more?.url ?? null, why: shorten(more?.explanation) }
  }
  return null
}

const shorten = (t) => {
  const s = String(t ?? '').replace(/\s+/g, ' ').trim()
  return s ? (s.length > 300 ? `${s.slice(0, 299)}…` : s) : null
}

/** No D1 or no news index (tests, local dev): a scam question instead, so the quiz still works. */
const fallback = (day, k) => recordOf(day, `t${k % QUIZ.length}`)

/** The question for a Thai date: { day, qid, type, fake, question, url }. Chosen once per day and kept in D1. */
export async function questionFor(env, day = thaiDay()) {
  const slot = slotOf(day)
  const db = env.DB
  if (!db) return slot.qid ? recordOf(day, slot.qid) : fallback(day, slot.newsIndex)
  try {
    const kept = await db.prepare('SELECT day, qid, type, fake, question, url, why FROM quiz_days WHERE day = ?1').bind(day).first()
    if (kept) return { ...kept, fake: !!kept.fake }
    let q = slot.qid && !(await usedElsewhere(db, slot.qid, day)) ? recordOf(day, slot.qid) : null
    if (!q) q = (await pickNews(db, day, slot.newsIndex ?? dayIndexForNews(day))) ?? fallback(day, slot.newsIndex ?? 0)
    // Two callers at once (cron + someone typing "ควิซ"): the first insert wins, both return it.
    await db.prepare('INSERT OR IGNORE INTO quiz_days (day, qid, type, fake, question, url, why) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
      .bind(day, q.qid, q.type, q.fake ? 1 : 0, q.question, q.url, q.why).run()
    const row = await db.prepare('SELECT day, qid, type, fake, question, url, why FROM quiz_days WHERE day = ?1').bind(day).first()
    return row ? { ...row, fake: !!row.fake } : q
  } catch (e) {
    console.error('quiz question failed', String(e))
    return slot.qid ? recordOf(day, slot.qid) : fallback(day, slot.newsIndex)
  }
}

// A media/scam slot whose item was already used (the bank changed): use a news slot far from the normal ones.
const dayIndexForNews = (day) => 50000 + Math.abs(Date.parse(day) / 86400000)

export const todayMessages = async (env) => questionMessages(await questionFor(env))

export async function subscribe(db, source) {
  const { chatId, kind } = chatOf(source)
  if (!db || !chatId) return false
  await db.prepare('INSERT OR IGNORE INTO quiz_subs (chat_id, kind, created_at) VALUES (?1, ?2, ?3)').bind(chatId, kind, nowIso()).run()
  return true
}

export async function unsubscribe(db, source) {
  const { chatId } = chatOf(source)
  if (!db || !chatId) return false
  await db.prepare('DELETE FROM quiz_subs WHERE chat_id = ?1').bind(chatId).run()
  return true
}

/** Correct answer, why, and source link for a question id. */
async function truthOf(env, day, qid) {
  const b = bankItem(qid)
  if (b) return { type: b.type, fake: b.fake, why: b.item.why, credit: b.item.credit }
  if (!env.DB) return null
  const kept = await env.DB.prepare('SELECT fake, url, why FROM quiz_days WHERE qid = ?1 LIMIT 1').bind(qid).first()
  if (kept) return { type: 'news', fake: !!kept.fake, why: kept.why ?? '', sourceUrl: kept.url }
  const row = await env.DB.prepare('SELECT verdict, explanation, url FROM factchecks WHERE id = ?1 LIMIT 1').bind(qid.slice(2)).first()
  return row ? { type: 'news', fake: row.verdict === 'false', why: shorten(row.explanation) ?? '', sourceUrl: row.url } : null
}

/** Postback k=dq: check, save once per person per question, reply. Late answers count on the question's day. */
export async function answerQuiz(env, event) {
  const a = parseAnswer(event.postback?.data)
  if (!a || a.day > addDays(thaiDay(), 1)) return []
  const truth = await truthOf(env, a.day, a.qid)
  if (!truth) return []
  const correct = a.saidFake === truth.fake
  const userId = event.source?.userId
  let already = false
  if (env.DB && userId) {
    try {
      const res = await env.DB.prepare(
        'INSERT OR IGNORE INTO quiz_answers (day, user_id, qid, type, correct, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
      ).bind(a.day, userId, a.qid, truth.type, correct ? 1 : 0, nowIso()).run()
      already = res?.meta?.changes === 0
    } catch (e) {
      console.error('quiz answer save failed', String(e))
    }
  }
  if (!already && env.DB && userId) {
    await notifyFamily(env, userId, { qid: a.qid, type: truth.type, correct }).catch((e) => console.error('family notify failed', String(e)))
  }
  const inGroup = event.source?.type === 'group' || event.source?.type === 'room'
  return [answerMessage({ ...truth, correct, already }, { userId, inGroup })]
}

/**
 * 08:00 Thai: push today's question to every subscribed chat. One push request each (≤ 5 messages = 1 message of quota
 * per recipient). LINE's free plan in Thailand is about 300 push messages a month, and a group push counts every member.
 */
export async function morningPush(env) {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN
  if (!env.DB || !token) return { sent: 0, failed: 0, dropped: 0 }
  const messages = questionMessages(await questionFor(env))
  const { results } = await env.DB.prepare('SELECT chat_id FROM quiz_subs').all()
  let sent = 0, failed = 0, dropped = 0
  for (const { chat_id: to } of results ?? []) {
    const status = await push(token, to, messages)
    if (status >= 200 && status < 300) sent++
    else if (status === 403 || status === 404) {
      // the bot was blocked or removed from the group: stop sending there
      await env.DB.prepare('DELETE FROM quiz_subs WHERE chat_id = ?1').bind(to).run().catch(() => {})
      dropped++
    } else failed++
  }
  console.log('quiz morning push', { sent, failed, dropped })
  return { sent, failed, dropped }
}
