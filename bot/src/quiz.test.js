// Daily quiz (bot 1) and family bot (bot 2). D1 is played by node:sqlite with the real migrations.
import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from './index.js'
import { addDays, answerData, newsLists, newsPick, parseAnswer, perm, slotOf, thaiDay, START_DAY } from './dailyQuiz.js'
import { adviceFor, assessWeek, dailyLog, overviewOf, familyStats, streakOf, weeklySummary, weakestType } from './family.js'
import { familyReply, eveningPush, createFamilyCode, statsFor } from './familyBot.js'
import { answerQuiz, morningPush, questionFor } from './quiz.js'
import { answerMessage, questionMessages } from './quizMessages.js'
import { commandOf } from './commands.js'
import { groupWelcomeMessage } from './messages.js'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

/** Minimal D1 on node:sqlite: prepare().bind().first()/all()/run(). */
function fakeD1() {
  const db = new DatabaseSync(':memory:')
  const dir = new URL('../migrations/', import.meta.url)
  for (const f of readdirSync(dir).sort()) db.exec(readFileSync(new URL(f, dir), 'utf8'))
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
  })
  return { prepare: (sql) => stmt(sql), raw: db }
}

function addNews(DB, n = 40) {
  const ins = DB.raw.prepare('INSERT INTO factchecks (words, id, source, title, explanation, verdict, date, url) VALUES (?,?,?,?,?,?,?,?)')
  for (let i = 1; i <= n; i++) {
    ins.run('w', `afnc-${i}`, 'afnc', `หัวข้อข่าวทดสอบหมายเลข ${i} เรื่องสุขภาพ`, `คำอธิบาย ${i}`, i % 3 ? 'false' : 'true', '2026-01-01', `https://www.antifakenewscenter.com/?p=${i}`)
  }
  ins.run('w', 'afnc-999', 'afnc', 'ข่าวปลอม อย่าแชร์! ดื่มน้ำมะนาวรักษามะเร็ง', 'x', 'false', '2026-01-01', 'u') // gives the answer away
  ins.run('w', 'cofact-1', 'cofact', 'ข่าวจาก cofact ที่ไม่ควรถูกเลือก', 'x', 'false', '2026-01-01', 'u')
}

describe('question of the day', () => {
  const media = Array.from({ length: 12 }, (_, i) => ({ id: `m${String(i + 1).padStart(2, '0')}`, kind: 'image', src: 'a.jpg', fake: true }))
  const scam = Array.from({ length: 50 }, () => ({ scam: true, text: 'x', why: 'y' }))

  it('rotates media → scam → news from 2026-12-10', () => {
    expect([0, 1, 2, 3].map((i) => slotOf(addDays(START_DAY, i), { media, scam }).type)).toEqual(['media', 'scam', 'news', 'media'])
  })

  it('never repeats over 400 days (banks run out → news; news slots are all different)', () => {
    const ids = new Set()
    for (let i = 0; i < 400; i++) {
      const s = slotOf(addDays(START_DAY, i), { media, scam })
      const id = s.qid ?? `news#${s.newsIndex}`
      expect(ids.has(id)).toBe(false)
      ids.add(id)
    }
    expect(ids.size).toBe(400)
    // every media and scam item was used once before falling back
    expect([...ids].filter((x) => x.startsWith('m')).length).toBe(12)
    expect([...ids].filter((x) => x.startsWith('t')).length).toBe(50)
  })

  it('also never repeats with the real banks, and news indexes count up 0,1,2…', () => {
    const ids = []
    const news = []
    for (let i = 0; i < 400; i++) {
      const s = slotOf(addDays(START_DAY, i))
      ids.push(s.qid ?? `news#${s.newsIndex}`)
      if (s.type === 'news') news.push(s.newsIndex)
    }
    expect(new Set(ids).size).toBe(400)
    expect(news).toEqual(news.map((_, i) => i))
  })

  it('perm is a one-to-one shuffle; newsPick alternates real/fake without repeats', () => {
    for (const n of [1, 2, 7, 50, 3496]) expect(new Set(Array.from({ length: n }, (_, i) => perm(i, n))).size).toBe(n)
    const seen = new Set()
    for (let k = 0; k < 30; k++) seen.add(JSON.stringify(newsPick(k, 10, 20)))
    expect(seen.size).toBe(30)
    expect([0, 1, 2, 3].map((k) => newsPick(k, 10, 20).fake)).toEqual([false, true, false, true])
  })

  it('news questions are AFNC headlines that do not give the answer away', () => {
    const { trueList, fakeList } = newsLists([
      { id: 'afnc-1', source: 'afnc', title: 'ข่าวปลอม อย่าแชร์! น้ำมะนาวรักษามะเร็ง', verdict: 'false' },
      { id: 'afnc-2', source: 'afnc', title: 'กรมทางหลวงยกเว้นค่าผ่านทางช่วงปีใหม่', verdict: 'true' },
      { id: 'afnc-3', source: 'afnc', title: 'ดื่มน้ำร้อนตอนเช้าฆ่าไวรัสได้ทุกชนิด', verdict: 'false' },
      { id: 'cofact-4', source: 'cofact', title: 'ข้อความทั่วไปจาก cofact ที่ยาวพอ', verdict: 'false' },
      { id: 'afnc-5', source: 'afnc', title: 'บางอย่างที่ไม่รู้ผลการตรวจสอบ', verdict: 'unknown' },
    ])
    expect(trueList.map((r) => r.id)).toEqual(['afnc-2'])
    expect(fakeList.map((r) => r.id)).toEqual(['afnc-3'])
  })

  it('Thai date is UTC+7', () => {
    expect(thaiDay(new Date('2026-12-09T16:59:00Z'))).toBe('2026-12-09')
    expect(thaiDay(new Date('2026-12-09T17:00:00Z'))).toBe('2026-12-10')
  })
})

describe('answer postback', () => {
  it('round-trips and rejects junk', () => {
    const d = answerData('2026-12-10', 'f:afnc-95678', true)
    expect(d.length).toBeLessThanOrEqual(300)
    expect(parseAnswer(d)).toEqual({ day: '2026-12-10', qid: 'f:afnc-95678', type: 'news', saidFake: true })
    expect(parseAnswer(answerData('2026-12-11', 't3', false))).toMatchObject({ type: 'scam', saidFake: false })
    expect(parseAnswer('k=dq&d=2026-12-10&q=m01&a=2')).toBeNull()
    expect(parseAnswer('k=dq&d=yesterday&q=m01&a=1')).toBeNull()
    expect(parseAnswer('k=dq&d=2026-12-10&q=x;drop&a=1')).toBeNull()
    expect(parseAnswer('k=fb&v=up')).toBeNull()
  })
})

describe('quiz messages', () => {
  it('media: picture first, then a card with two postback buttons', () => {
    const msgs = questionMessages({ day: '2026-12-10', qid: 'm01', type: 'media', fake: true, question: '' })
    expect(msgs[0].type).toBe('image')
    expect(msgs[0].originalContentUrl).toMatch(/^https:\/\/jamesjem\.github\.io\/Elemental-hackathon\//)
    const buttons = msgs[1].contents.footer.contents.filter((c) => c.type === 'button')
    expect(buttons.map((b) => b.action.label)).toEqual(['ของจริง', 'ปลอม / AI'])
    expect(buttons[1].action.data).toBe('k=dq&d=2026-12-10&q=m01&a=1')
  })

  it('video question sends a video with its poster', () => {
    const msgs = questionMessages({ day: '2026-12-10', qid: 'm02', type: 'media', fake: true, question: '' })
    expect(msgs[0]).toMatchObject({ type: 'video' })
    expect(msgs[0].previewImageUrl).toMatch(/\.jpg$/)
  })

  it('news and scam use their own button words', () => {
    const news = questionMessages({ day: '2026-12-12', qid: 'f:afnc-1', type: 'news', fake: true, question: 'หัวข่าว' })
    expect(news).toHaveLength(1)
    expect(news[0].contents.footer.contents.filter((c) => c.type === 'button').map((b) => b.action.label)).toEqual(['ข่าวจริง', 'ข่าวปลอม'])
    const scam = questionMessages({ day: '2026-12-11', qid: 't0', type: 'scam', fake: true, question: 'โอนเงินด่วน' })
    expect(scam[0].contents.footer.contents.filter((c) => c.type === 'button').map((b) => b.action.label)).toEqual(['ไม่หลอก', 'หลอก'])
  })

  it('in a group the answer names the person with a textV2 mention', () => {
    const m = answerMessage({ type: 'news', fake: true, correct: true, why: 'w', sourceUrl: 'https://x' }, { userId: 'U1', inGroup: true })
    expect(m.type).toBe('textV2')
    expect(m.text).toContain('{user} ตอบถูก')
    expect(m.substitution.user).toEqual({ type: 'mention', mentionee: { type: 'user', userId: 'U1' } })
    expect(m.text).toContain('ลิงก์ครอบครัว')
    const solo = answerMessage({ type: 'scam', fake: true, correct: false, why: 'w' }, { userId: 'U1', inGroup: false })
    expect(solo.type).toBe('text')
    expect(solo.text).toContain('คำตอบ: หลอก')
  })

  it('the answer explains why, sums up the lesson and names the source', () => {
    const news = answerMessage({ type: 'news', fake: true, correct: true, why: 'ไม่จริง', sourceUrl: 'https://www.antifakenewscenter.com/x' })
    for (const s of ['🔎 ทำไม\nไม่จริง', '📌 สรุป', '📚 ที่มา', 'AFNC']) expect(news.text).toContain(s)
    const media = answerMessage({ type: 'media', fake: true, correct: false, why: 'w', credit: 'Wikimedia Commons' })
    expect(media.text).toContain('📚 ที่มา\nWikimedia Commons')
    const scam = answerMessage({ type: 'scam', fake: false, correct: true, why: 'w' })
    expect(scam.text).toContain('ทีมเช็กก่อนส่งทำขึ้น')
  })
})

describe('commands', () => {
  it('quiz phrases are commands only when nothing else is said', () => {
    expect(commandOf('ควิซรายวัน')).toBe('dailyOn')
    expect(commandOf('สมัครควิซ')).toBe('dailyOn')
    expect(commandOf('เปิดควิซรายวันหน่อยค่ะ')).toBe('dailyOn')
    expect(commandOf('ยกเลิกควิซ')).toBe('dailyOff')
    expect(commandOf('ควิซ')).toBe('dailyNow')
    expect(commandOf('ขอควิซ')).toBe('dailyNow')
    for (const s of ['ควิช', 'ควิส', 'ควิซ์', 'ขอควิช', 'ควิชรายวัน']) expect(commandOf(s)).not.toBeNull()
    expect(commandOf('สมัครควิช')).toBe('dailyOn')
    expect(commandOf('ลิงก์ครอบครัว')).toBe('family')
    expect(commandOf('เชื่อมลูกหลาน')).toBe('family')
    expect(commandOf('ฝึกจับโกง')).toBe('quiz')
  })

  it('a forwarded scam that mentions ควิซ is still checked', () => {
    expect(commandOf('ร่วมตอบควิซรายวันรับเงินรางวัล 5,000 บาท กดลิงก์ bit.ly/abc ด่วน')).toBeNull()
    expect(commandOf('ตอบควิซง่ายๆ ได้ทองคำ แอดไลน์ @promo')).toBeNull()
    expect(commandOf('ลิงก์ครอบครัวรับเงินช่วยเหลือ กรอกเลขบัตรประชาชน')).toBeNull()
  })

  it('the group welcome mentions how to turn on the quiz', () => {
    expect(groupWelcomeMessage().text).toContain('@เช็กก่อนส่ง ควิซรายวัน')
  })
})

const SECRET = 'test-secret'
async function sign(body, secret = SECRET) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)))))
}

function lineSpy(status = {}) {
  const calls = []
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    const u = String(url)
    if (u.includes('/profile/')) return Response.json({ displayName: 'ยายมาลี' })
    const body = init?.body ? JSON.parse(init.body) : null
    calls.push({ url: u, body, auth: init?.headers?.authorization })
    const s = body?.to && status[body.to]
    return s ? new Response('no', { status: s }) : Response.json({})
  }))
  return calls
}

async function post(env, events, { path = '/', secret = SECRET } = {}) {
  const body = JSON.stringify({ events })
  const waits = []
  const res = await worker.fetch(new Request(`https://x${path}`, { method: 'POST', body, headers: { 'x-line-signature': await sign(body, secret) } }), env, { waitUntil: (p) => waits.push(p) })
  await Promise.all(waits)
  return res
}

const userText = (text, userId = 'U_ELDER') => ({ type: 'message', replyToken: 'r', source: { type: 'user', userId }, message: { type: 'text', id: '1', text } })

describe('daily quiz in bot 1', () => {
  it('subscribe, stop, and the question now: all by reply', async () => {
    const DB = fakeD1()
    addNews(DB)
    const env = { LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 't', LIFF_URL: 'https://liff', DB }
    const calls = lineSpy()
    await post(env, [userText('ควิซรายวัน')])
    expect(DB.raw.prepare('SELECT chat_id, kind FROM quiz_subs').all()).toEqual([{ chat_id: 'U_ELDER', kind: 'user' }])
    expect(calls.at(-1).body.messages[0].text).toContain('8 โมงเช้า')
    await post(env, [userText('ควิซ')])
    const last = calls.at(-1)
    expect(last.url).toContain('/reply')
    expect(last.body.messages.at(-1).type).toBe('flex')
    await post(env, [userText('ยกเลิกควิซ')])
    expect(DB.raw.prepare('SELECT * FROM quiz_subs').all()).toEqual([])
  })

  it('in a group: only when tagged, and stores the group id', async () => {
    const DB = fakeD1()
    const env = { LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 't', LIFF_URL: 'https://liff', DB }
    lineSpy()
    const ev = (text, mention) => ({ type: 'message', replyToken: 'r', source: { type: 'group', groupId: 'G1', userId: 'U1' }, message: { type: 'text', id: '1', text, ...(mention && { mention: { mentionees: [{ index: 0, length: 12, isSelf: true }] } }) } })
    await post(env, [ev('ควิซรายวัน', false)])
    expect(DB.raw.prepare('SELECT * FROM quiz_subs').all()).toEqual([])
    await post(env, [ev('@เช็กก่อนส่ง ควิซรายวัน', true)])
    expect(DB.raw.prepare('SELECT chat_id, kind FROM quiz_subs').all()).toEqual([{ chat_id: 'G1', kind: 'group' }])
  })

  it('the day question is kept in D1, and news days use an AFNC headline', async () => {
    const DB = fakeD1()
    addNews(DB)
    const env = { DB }
    const day = addDays(START_DAY, 2) // a news day
    const q = await questionFor(env, day)
    expect(q.type).toBe('news')
    expect(q.qid).toMatch(/^f:afnc-\d+$/)
    expect(q.qid).not.toBe('f:afnc-999')
    expect(q.why).toMatch(/^คำอธิบาย/)
    expect(await questionFor(env, day)).toEqual(q)
    // the next news day gets a different headline
    expect((await questionFor(env, addDays(START_DAY, 5))).qid).not.toBe(q.qid)
  })

  it('answers count once per person, late answers count on their day', async () => {
    const DB = fakeD1()
    const env = { DB }
    const q = await questionFor(env, START_DAY)
    const tap = (fake, userId = 'U1') => answerQuiz(env, { type: 'postback', source: { type: 'user', userId }, postback: { data: answerData(START_DAY, q.qid, fake) } })
    const [first] = await tap(q.fake)
    expect(first.text).toContain('✅')
    const [second] = await tap(!q.fake)
    expect(second.text).toContain('ตอบข้อนี้ไปแล้ว')
    const rows = DB.raw.prepare('SELECT day, user_id, qid, type, correct FROM quiz_answers').all()
    expect(rows).toEqual([{ day: START_DAY, user_id: 'U1', qid: q.qid, type: 'media', correct: 1 }])
    const [wrong] = await tap(!q.fake, 'U2')
    expect(wrong.text).toContain('❌')
  })

  it('news answers show the fact-check link; future days are ignored', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-12T05:00:00Z'))
    const DB = fakeD1()
    addNews(DB)
    const env = { DB }
    const day = addDays(START_DAY, 2)
    const q = await questionFor(env, day)
    const [m] = await answerQuiz(env, { type: 'postback', source: { type: 'user', userId: 'U1' }, postback: { data: answerData(day, q.qid, q.fake) } })
    expect(m.text).toContain('antifakenewscenter.com')
    const ahead = await answerQuiz(env, { type: 'postback', source: { type: 'user', userId: 'U1' }, postback: { data: answerData('2026-12-20', 't1', true) } })
    expect(ahead).toEqual([])
  })

  it('morning push: one request per chat, drops chats that blocked the bot, survives errors', async () => {
    const DB = fakeD1()
    for (const id of ['U_OK', 'G_GONE', 'U_ERR']) DB.raw.prepare('INSERT INTO quiz_subs VALUES (?, ?, ?)').run(id, 'user', 'now')
    const calls = lineSpy({ G_GONE: 403, U_ERR: 500 })
    const res = await morningPush({ DB, LINE_CHANNEL_ACCESS_TOKEN: 't' })
    expect(res).toEqual({ sent: 1, failed: 1, dropped: 1 })
    expect(calls.filter((c) => c.url.endsWith('/message/push'))).toHaveLength(3)
    expect(calls[0].body.messages.length).toBeLessThanOrEqual(5)
    expect(DB.raw.prepare('SELECT chat_id FROM quiz_subs ORDER BY chat_id').all().map((r) => r.chat_id)).toEqual(['U_ERR', 'U_OK'])
  })

  it('scheduled() runs the job for each cron', async () => {
    const DB = fakeD1()
    DB.raw.prepare('INSERT INTO quiz_subs VALUES (?, ?, ?)').run('U1', 'user', 'now')
    const calls = lineSpy()
    const waits = []
    await worker.scheduled({ cron: '0 1 * * *' }, { DB, LINE_CHANNEL_ACCESS_TOKEN: 't' }, { waitUntil: (p) => waits.push(p) })
    await Promise.all(waits)
    expect(calls.some((c) => c.url.endsWith('/message/push') && c.body.to === 'U1')).toBe(true)
  })
})

describe('family summaries', () => {
  const today = '2026-12-20' // a Sunday
  const ans = (day, type, correct, question = 'q') => ({ day, qid: `t${day}${type}`, type, correct, question })

  it('advice targets the weakest type, praise when all is good', () => {
    const weakNews = { media: { answered: 2, correct: 2 }, scam: { answered: 2, correct: 2 }, news: { answered: 3, correct: 1 } }
    expect(weakestType(weakNews)).toBe('news')
    expect(adviceFor(weakNews)[0]).toContain('AFNC/Cofact')
    const allGood = { media: { answered: 2, correct: 2 }, scam: { answered: 1, correct: 1 }, news: { answered: 0, correct: 0 } }
    expect(adviceFor(allGood)[0]).toContain('ชม')
    const weakAll = { media: { answered: 2, correct: 0 }, scam: { answered: 2, correct: 1 }, news: { answered: 2, correct: 0 } }
    const a = adviceFor(weakAll)
    expect(a).toHaveLength(3)
    expect(a.join()).toContain('1441')
    expect(a.join()).toContain('คำลับ')
    expect(adviceFor({ media: { answered: 0, correct: 0 }, scam: { answered: 0, correct: 0 }, news: { answered: 0, correct: 0 } }).length).toBeGreaterThanOrEqual(2)
  })

  it('streak counts back from today or yesterday', () => {
    expect(streakOf(['2026-12-18', '2026-12-19', '2026-12-20'], today)).toBe(3)
    expect(streakOf(['2026-12-18', '2026-12-19'], today)).toBe(2)
    expect(streakOf(['2026-12-17', '2026-12-18'], today)).toBe(0)
  })

  it('daily log: today\'s answers, a gentle note, or nothing (save quota)', () => {
    const log = dailyLog({ elderName: 'ยาย', answers: [ans(today, 'scam', true, 'โอนเงินด่วน')], today, token: 'TOK' })
    expect(log).toContain('✅ โอนเงินด่วน')
    expect(log).toContain('?tab=family&t=TOK')
    expect(dailyLog({ elderName: 'ยาย', answers: [ans('2026-12-17', 'scam', true)], today, token: 'TOK' })).toContain('ยังไม่ได้ตอบ')
    expect(dailyLog({ elderName: 'ยาย', answers: [ans('2026-12-01', 'scam', true)], today, token: 'TOK' })).toBeNull()
  })

  it('weekly summary: days, %, per type, weakest, advice, link', () => {
    const answers = [ans('2026-12-14', 'media', true), ans('2026-12-16', 'news', false), ans('2026-12-18', 'news', false), ans('2026-12-20', 'scam', true), ans('2026-12-01', 'scam', false)]
    const s = weeklySummary({ elderName: 'ยาย', answers, today, token: 'TOK' })
    expect(s).toContain('ตอบ 4 จาก 7 ข้อที่ส่งไป')
    expect(s).toContain('ตอบถูก 2 จาก 4 ข้อ (50%)')
    expect(s).toContain('🟡 พอใช้')
    expect(s).toContain('ข่าวปลอม: ถูก 0/2')
    expect(s).toContain('❌ ข้อที่พลาด')
    expect(s).toContain('💡 คำแนะนำ')
    expect(s).toContain('จุดที่ควรช่วย: ข่าวปลอม')
    expect(s).toContain('AFNC/Cofact')
    expect(s).toContain('?tab=family&t=TOK')
  })

  it('weekly assessment levels and comparison with last week', () => {
    expect(assessWeek(0, 0).level).toBe('none')
    expect(assessWeek(6, 5).level).toBe('great')
    expect(assessWeek(2, 2).level).toBe('good')
    expect(assessWeek(4, 2).level).toBe('ok')
    expect(assessWeek(5, 1).level).toBe('risk')
    const answers = [ans('2026-12-10', 'scam', false), ans('2026-12-11', 'scam', false), ans('2026-12-19', 'scam', true), ans('2026-12-20', 'news', true)]
    expect(weeklySummary({ elderName: 'ยาย', answers, today, token: 'T' })).toContain('📈 ดีขึ้นจากสัปดาห์ก่อน (0% → 100%)')
    expect(weeklySummary({ elderName: 'ยาย', answers: [], today, token: 'T' })).toContain('⚪ ยังไม่ได้เริ่ม')
  })

  it('dashboard card per elder: today, week, level, streak', () => {
    const c = overviewOf({ elderName: 'ปู่', token: 'T', today, answers: [ans('2026-12-19', 'scam', true), ans(today, 'news', false), ans('2026-12-01', 'scam', true)] })
    expect(c).toEqual({ elder: 'ปู่', token: 'T', today: 'wrong', week: { answered: 2, correct: 1 }, level: 'ok', streak: 2 })
    expect(overviewOf({ elderName: '', token: 'T', today, answers: [] })).toMatchObject({ elder: 'ผู้ใช้', today: 'none', level: 'none', streak: 0 })
  })

  it('stats JSON has exactly the shape the web page expects', () => {
    const answers = [ans('2026-12-19', 'media', true, 'รูป'), ans('2026-12-20', 'news', false, 'ข่าว'.repeat(50))]
    const s = familyStats({ elderName: '', linkedDay: '2026-12-15', answers, today })
    expect(Object.keys(s).sort()).toEqual(['advice', 'byType', 'days', 'elder', 'ok', 'recent', 'since', 'streak', 'total']) // + family, added by statsFor
    expect(s).toMatchObject({ ok: true, elder: 'ผู้ใช้', since: '2026-12-15', total: { answered: 2, correct: 1 }, streak: 2 })
    expect(s.days).toHaveLength(28)
    expect(s.days[0].day).toBe(addDays(today, -27))
    expect(s.days.at(-1)).toEqual({ day: today, answered: 1, correct: 0 })
    expect(s.byType).toEqual({ media: { answered: 1, correct: 1 }, scam: { answered: 0, correct: 0 }, news: { answered: 1, correct: 0 } })
    expect(s.recent[0]).toEqual({ day: today, qid: answers[1].qid, type: 'news', correct: false, question: 'ข่าว'.repeat(20) })
    expect(s.recent[0].question.length).toBeLessThanOrEqual(80)
    expect(s.advice.length).toBeGreaterThanOrEqual(2)
  })
})

describe('family bot (bot 2)', () => {
  const famEnv = (DB) => ({ LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 'bot1', FAMILY_CHANNEL_SECRET: 'fam-secret', FAMILY_CHANNEL_ACCESS_TOKEN: 'fam', FAMILY_ADD_URL: 'https://line.me/R/ti/p/@fam', LIFF_URL: 'https://liff', DB })

  it('elder gets a code in bot 1; child redeems it in the family bot; stats API works', async () => {
    const DB = fakeD1()
    const env = famEnv(DB)
    const calls = lineSpy()
    await post(env, [userText('ลิงก์ครอบครัว')])
    const card = calls.at(-1).body.messages[0]
    const code = card.altText.match(/\d{6}/)[0]
    const share = card.contents.footer.contents[0].action.uri
    expect(share.length).toBeLessThanOrEqual(1000)
    expect(decodeURIComponent(share)).toContain(`https://line.me/R/oaMessage/@fam/?${code}`)

    await post(env, [userText(code, 'U_CHILD')], { path: '/family', secret: 'fam-secret' })
    const welcome = calls.at(-1)
    expect(welcome.auth).toBe('Bearer fam')
    expect(welcome.body.messages[0].text).toContain('ยายมาลี')
    const link = DB.raw.prepare('SELECT * FROM family_links').get()
    expect(link).toMatchObject({ elder_id: 'U_ELDER', child_id: 'U_CHILD', elder_name: 'ยายมาลี' })
    expect(link.token).toMatch(/^[A-Za-z0-9_-]{24,}$/)
    expect(welcome.body.messages[0].text).toContain(`?tab=family&t=${link.token}`)

    // the elder hears that a child is linked
    expect(calls.find((c) => c.body.to === 'U_ELDER' && c.auth === 'Bearer bot1').body.messages[0].text).toContain('เชื่อมกับคุณแล้ว')

    // the elder answers a question: the child gets it right away, once
    const q = await questionFor(env, thaiDay())
    const answer = { type: 'postback', source: { type: 'user', userId: 'U_ELDER' }, postback: { data: answerData(q.day, q.qid, q.fake) } }
    await answerQuiz(env, answer)
    const note = calls.filter((c) => c.body.to === 'U_CHILD' && c.auth === 'Bearer fam' && c.url.includes('/push')).at(-1)
    expect(note.body.messages[0].text).toContain('ยายมาลี ตอบควิซวันนี้ถูก')
    const before = calls.length
    await answerQuiz(env, answer)
    expect(calls.length).toBe(before)

    const res = await worker.fetch(new Request(`https://x/api/family?t=${link.token}`, { headers: { origin: 'https://jamesjem.github.io' } }), env, {})
    expect(res.status).toBe(200)
    expect(res.headers.get('access-control-allow-origin')).toBe('https://jamesjem.github.io')
    const stats = await res.json()
    expect(stats).toMatchObject({ ok: true, elder: 'ยายมาลี', total: { answered: 1, correct: 1 }, streak: 1 })
    expect(stats.recent[0].question.length).toBeGreaterThan(0)
    expect(stats.family).toEqual([expect.objectContaining({ elder: 'ยายมาลี', token: link.token, today: 'right', week: { answered: 1, correct: 1 } })])

    // a second elder links to the same child: one page shows both, another child's elder never shows
    DB.raw.prepare('INSERT INTO family_links (elder_id, child_id, token, elder_name, created_at) VALUES (?,?,?,?,?)').run('U_GRANDPA', 'U_CHILD', 'g'.repeat(32), 'ตาชม', 'now')
    DB.raw.prepare('INSERT INTO family_links (elder_id, child_id, token, elder_name, created_at) VALUES (?,?,?,?,?)').run('U_OTHER', 'U_STRANGER', 's'.repeat(32), 'คนอื่น', 'now')
    const both = await (await worker.fetch(new Request(`https://x/api/family?t=${link.token}`), env, {})).json()
    expect(both.family.map((f) => f.elder)).toEqual(['ยายมาลี', 'ตาชม'])
    expect(both.family[1]).toMatchObject({ today: 'none', level: 'none' })

    const bad = await worker.fetch(new Request('https://x/api/family?t=nope-nope-nope-nope-nope-nope'), env, {})
    expect(bad.status).toBe(404)
    expect(await bad.json()).toEqual({ ok: false })

    // summary command and cancel
    const [today] = await familyReply(env, userText('สรุปวันนี้', 'U_CHILD'))
    expect(today.text).toContain('✅')
    await familyReply(env, userText('ยกเลิกครอบครัว', 'U_CHILD'))
    expect(DB.raw.prepare("SELECT * FROM family_links WHERE child_id = 'U_CHILD'").all()).toEqual([])
  })

  it('wrong or expired code, how-to for anything else', async () => {
    const DB = fakeD1()
    const env = famEnv(DB)
    lineSpy()
    const code = await createFamilyCode(DB, 'U_ELDER', new Date('2026-12-01T00:00:00Z'))
    const [m] = await familyReply(env, userText(code, 'U_CHILD'))
    expect(m.text).toContain('หมดอายุ')
    const [h] = await familyReply(env, userText('สวัสดี', 'U_CHILD'))
    expect(h.text).toContain('ลิงก์ครอบครัว')
  })

  it('without family secrets /family answers 200 and does nothing', async () => {
    const calls = lineSpy()
    const res = await post({ LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 't' }, [userText('123456')], { path: '/family' })
    expect(res.status).toBe(200)
    expect(calls).toEqual([])
  })

  it('family webhook rejects bot 1 signatures', async () => {
    lineSpy()
    const res = await post(famEnv(fakeD1()), [userText('123456')], { path: '/family', secret: SECRET })
    expect(res.status).toBe(401)
  })

  it('evening push: log for active elders, skips quiet ones, Sunday = weekly', async () => {
    const DB = fakeD1()
    const env = famEnv(DB)
    const ins = DB.raw.prepare('INSERT INTO family_links (elder_id, child_id, token, elder_name, created_at) VALUES (?,?,?,?,?)')
    ins.run('E_ACTIVE', 'C1', 'a'.repeat(32), 'ตา', 'now')
    ins.run('E_QUIET', 'C2', 'b'.repeat(32), 'ยาย', 'now')
    const day = thaiDay()
    ins.run('E_TODAY', 'C3', 'c'.repeat(32), 'ปู่', 'now')
    const yesterday = addDays(day, -1)
    DB.raw.prepare('INSERT INTO quiz_answers (day, user_id, qid, type, correct, created_at) VALUES (?,?,?,?,?,?)').run(yesterday, 'E_ACTIVE', 't1', 'scam', 1, 'now')
    DB.raw.prepare('INSERT INTO quiz_answers (day, user_id, qid, type, correct, created_at) VALUES (?,?,?,?,?,?)').run(day, 'E_TODAY', 't2', 'scam', 1, 'now')
    const calls = lineSpy()
    const res = await eveningPush(env, { weekly: false })
    // E_TODAY's child already heard at answer time; E_QUIET has been quiet all week
    expect(res).toMatchObject({ sent: 1, skipped: 2, failed: 0 })
    expect(calls[0].body.to).toBe('C1')
    expect(calls[0].body.messages[0].text).toContain('ยังไม่ได้ตอบ')
    expect(calls[0].auth).toBe('Bearer fam')
    await eveningPush(env, { weekly: true })
    expect(calls.at(-1).body.messages[0].text).toContain('สรุปสัปดาห์')
  })

  it('manual trigger needs ADMIN_KEY', async () => {
    const DB = fakeD1()
    lineSpy()
    const run = (env, key) => worker.fetch(new Request('https://x/api/quiz/run?job=morning', { method: 'POST', headers: key ? { 'x-admin-key': key } : {} }), env, {})
    expect((await run({ DB }, 'x')).status).toBe(404)
    expect((await run({ DB, ADMIN_KEY: 'k' }, 'wrong')).status).toBe(404)
    const ok = await run({ DB, ADMIN_KEY: 'k', LINE_CHANNEL_ACCESS_TOKEN: 't' }, 'k')
    expect(ok.status).toBe(200)
    expect(await ok.json()).toMatchObject({ ok: true, result: { sent: 0 } })
  })

  it('statsFor ignores malformed tokens', async () => {
    expect(await statsFor(fakeD1(), "' OR 1=1 --")).toBeNull()
  })
})

describe('visits', () => {
  it('counts the family and quiz pages by name', async () => {
    const { cleanVisit } = await import('./visits.js')
    expect(cleanVisit({ visitor: 'abc123def456ghi789', page: 'family' }).page).toBe('family')
    expect(cleanVisit({ visitor: 'abc123def456ghi789', page: 'quiz' }).page).toBe('quiz')
  })
})
