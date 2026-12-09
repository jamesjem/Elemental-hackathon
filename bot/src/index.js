// LINE webhook: people forward a suspicious message to the bot and get a verdict back.
// Reuses the web app's rules, fact-check search and verdict logic (single source of truth).
import { checkMessage, firedIds } from '../../web/src/lib/check.js'
import { highlight, rulesFromIds } from '../../web/src/lib/rules.js'
import { decide } from '../../web/src/lib/verdict.js'
import { parseAiReply } from '../../web/src/lib/ai.js'
import { getContent, reply, showLoading, verifySignature } from './line.js'
import { readImageText } from './ocr.js'
import { analyzeText, transcribe } from './analyze.js'
import { aiImageScore, MAX_IMAGE_BYTES } from './genai.js'
import { saveFeedback } from './feedback.js'
import { saveVisit } from './visits.js'
import { commandMessages, commandOf } from './commands.js'
import { searchIndex } from './factcheck.js'
import { answerQuiz, morningPush, subscribe, todayMessages, unsubscribe } from './quiz.js'
import { installMenu } from './richmenu.js'
import { createFamilyCode, eveningPush, familyWebhook, statsFor } from './familyBot.js'
import { familyCodeMessage, quizUnavailableMessage, subscribedMessage, unsubscribedMessage } from './quizMessages.js'
import { COMMENT_PREFIX, commentHowToMessage, commentThanksMessage, feedbackThanksMessage, aiImageMessage, faceSwapMessage, notAiImageMessage, videoMessages, askTextMessage, imageReadMessage, voiceReadMessage, voiceUnclearMessage, groupHowToMessage, quotedTextHowToMessage, groupWelcomeMessage, mediaMessages, pickMessages, resultMessage, welcomeMessages } from './messages.js'

const SOURCES = {
  c: { name: 'Cofact ประเทศไทย', url: (id) => `https://cofact.org/article/${id}` },
  a: { name: 'ศูนย์ต่อต้านข่าวปลอม (AFNC)', url: (id) => `https://www.antifakenewscenter.com/?p=${id}` },
}

/** Postback data: the chosen fact-check (if any), which weak rules fired and the AI's risk/type. Fits LINE's 300-char limit. */
function encodePick(match, signalIds, ai) {
  const q = new URLSearchParams({ k: 'pick', r: signalIds.join(',') })
  if (ai) q.set('a', `${ai.risk}.${ai.type ?? ''}`)
  if (match) {
    const cut = match.id.indexOf('-') // "cofact-<id>" / "afnc-<id>"; ids may contain "-"
    q.set('s', match.id.slice(0, cut) === 'cofact' ? 'c' : 'a')
    q.set('i', match.id.slice(cut + 1))
    q.set('v', match.verdict)
  }
  return q.toString()
}

function decodePick(data) {
  const q = new URLSearchParams(data)
  const rules = rulesFromIds((q.get('r') || '').split(',').filter(Boolean))
  const src = SOURCES[q.get('s')]
  const id = q.get('i')
  const match = src && id ? { sourceName: src.name, url: src.url(id), verdict: q.get('v') } : null
  const [risk, type] = (q.get('a') || '').split('.')
  const ai = parseAiReply({ risk, type, reasons: [] })
  return { rules, match, ai }
}

/** A short request to the bot that commands.js has no phrase for ("มีแอปให้โหลดไหม"): the how-to, not a verdict. */
function talksToBot(input, rules, ai) {
  const anyRule = rules.strong.length || rules.caution?.length || rules.signals.length || rules.known?.length
  return ai?.toBot && ai.risk === 'low' && !anyRule && input.length <= 80 && !/https?:|www\.|\.[a-z]{2,}\b/i.test(input)
}

export async function checkText(input, liffUrl, env = {}) {
  const { rules, search, ai } = await checkMessage(input, { analyze: (t) => analyzeText(env.AI, t), searchIndex: (t) => searchIndex(env, t) })
  if (talksToBot(input, rules, ai)) return welcomeMessages(liffUrl)
  if (search.matches.length) {
    const weak = [...(rules.caution ?? []), ...rules.signals].map((r) => r.id)
    return pickMessages(search.matches, (m) => encodePick(m, weak, ai))
  }
  return [resultMessage(decide(rules, null, ai), { parts: highlight(input, firedIds(rules)), liffUrl })]
}

async function checkImageText(env, text, liffUrl, genai = null) {
  // checked + low score: say so, but never call the picture "real"; no opinion: say nothing
  const flag = !genai ? []
    : genai.likely ? [aiImageMessage(genai.score)]
    : genai.faceSwap ? [faceSwapMessage(genai.faceSwapScore)]
    : [notAiImageMessage()]
  if (!text) return [...flag, ...mediaMessages(liffUrl)].slice(0, 5)
  const result = await checkText(text, liffUrl, env)
  return [...flag, imageReadMessage(text), ...result].slice(0, 5) // LINE allows 5 messages per reply
}

/** Read the picture's text and ask whether it was made by AI, at the same time. */
async function checkImageBytes(env, bytes, liffUrl) {
  if (!bytes) return checkImageText(env, '', liffUrl)
  const [text, genai] = await Promise.all([readSafely(env, bytes), aiImageScore(env, bytes)])
  return checkImageText(env, text, liffUrl, genai)
}

async function readSafely(env, bytes) {
  try {
    return await readImageText(env.AI, bytes)
  } catch (e) {
    console.error('image read failed', String(e))
    return ''
  }
}

/** Screenshot → read its text → same check as a typed message. Photos without text get the guide. */
export async function checkImage(env, event, liffUrl) {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN
  await showLoading(token, event.source.userId)
  let bytes = null
  try {
    bytes = await getContent(token, event.message.id)
  } catch (e) {
    console.error('image download failed', String(e))
  }
  return checkImageBytes(env, bytes, liffUrl)
}

const MAX_VOICE_MS = 3 * 60 * 1000

/** Voice message (often a forwarded "news" clip) → text → same check as a typed message. */
export async function checkVoice(env, event, liffUrl) {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN
  if ((event.message.duration ?? 0) > MAX_VOICE_MS) return mediaMessages(liffUrl)
  await showLoading(token, event.source.userId)
  let said = ''
  try {
    said = await transcribe(env.AI, await getContent(token, event.message.id))
  } catch (e) {
    console.error('voice read failed', String(e))
  }
  if (!said) return [voiceUnclearMessage()]
  return [voiceReadMessage(said), ...(await checkText(said, liffUrl, env))].slice(0, 5)
}

/** In a group: the tagged message quotes another one. Only pictures can be downloaded. */
export async function checkQuoted(env, quotedId, liffUrl) {
  let bytes
  try {
    bytes = await getContent(env.LINE_CHANNEL_ACCESS_TOKEN, quotedId)
  } catch {
    return [quotedTextHowToMessage()] // quoted a text message (its text isn't available to bots) or an expired picture
  }
  return checkImageBytes(env, bytes, liffUrl)
}

export function answerPick(data, liffUrl) {
  const { rules, match, ai } = decodePick(data)
  const v = decide(rules, match, ai)
  return [resultMessage(v.basis === 'source' ? { ...v, source: match } : v, { liffUrl })]
}

/** 👍/👎/💬 under a result (postback k=fb). */
export async function answerFeedback(env, data) {
  const q = new URLSearchParams(data)
  if (q.get('c')) return [commentHowToMessage()]
  const vote = q.get('y') === '1' ? 1 : 0
  await saveFeedback(env.DB, { channel: 'line', verdict: q.get('v'), vote })
  return [feedbackThanksMessage(vote)]
}

const COMMENT = new RegExp(`^\\s*(?:${COMMENT_PREFIX}|feedback)(?:\\s*[:：]\\s*|\\s+)([\\s\\S]+)$`, 'i')

/** "ความเห็น …" typed in chat: the comment, or null if the text is not one. */
export function typedComment(t) {
  return COMMENT.exec(t)?.[1].trim() || null
}

async function answerComment(env, comment) {
  await saveFeedback(env.DB, { channel: 'line', comment })
  return [commentThanksMessage()]
}

/** Text without the @mentions of the bot (LINE gives their position and length). */
function withoutBotMention(m) {
  const own = (m.mention?.mentionees ?? []).filter((x) => x.isSelf).sort((a, b) => b.index - a.index)
  let t = m.text
  for (const x of own) t = t.slice(0, x.index) + t.slice(x.index + x.length)
  return t.trim()
}

/** Daily-quiz and family commands; they need D1 and know who/where. */
async function quizCommand(kind, env, event, inGroup) {
  try {
    if (kind === 'dailyNow') return await todayMessages(env)
    if (kind === 'dailyOn') return (await subscribe(env.DB, event.source)) ? [subscribedMessage(inGroup)] : [quizUnavailableMessage()]
    if (kind === 'dailyOff') return (await unsubscribe(env.DB, event.source)) ? [unsubscribedMessage()] : [quizUnavailableMessage()]
    if (kind === 'family') {
      // The code links someone to this person's answers: never post it where the whole group can read it.
      if (inGroup) return [{ type: 'text', text: 'รหัสครอบครัวเป็นของส่วนตัว พิมพ์ "ลิงก์ครอบครัว" ในแชทส่วนตัวกับเช็กก่อนส่งนะครับ' }]
      const code = await createFamilyCode(env.DB, event.source?.userId)
      return code ? [familyCodeMessage(code, env.FAMILY_ADD_URL)] : [quizUnavailableMessage()]
    }
  } catch (e) {
    console.error('quiz command failed', kind, String(e))
    return [quizUnavailableMessage()]
  }
  return null
}

async function answerCommand(kind, env, event, inGroup) {
  const quiz = await quizCommand(kind, env, event, inGroup)
  if (quiz) return quiz
  if (kind !== 'help') return commandMessages(kind, env.LIFF_URL)
  return inGroup ? [groupHowToMessage()] : welcomeMessages(env.LIFF_URL)
}

async function handleEvent(event, env) {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN
  const liffUrl = env.LIFF_URL
  if (!event.replyToken) return
  const inGroup = event.source?.type === 'group' || event.source?.type === 'room'

  if (event.type === 'follow') return reply(token, event.replyToken, welcomeMessages(liffUrl))
  if (event.type === 'join') return reply(token, event.replyToken, [groupWelcomeMessage()])
  if (event.type === 'postback' && event.postback.data.startsWith('k=pick')) {
    return reply(token, event.replyToken, answerPick(event.postback.data, liffUrl))
  }
  if (event.type === 'postback' && event.postback.data.startsWith('k=dq')) {
    const messages = await answerQuiz(env, event)
    return messages.length ? reply(token, event.replyToken, messages) : undefined
  }
  if (event.type === 'postback' && event.postback.data.startsWith('k=fb')) {
    return reply(token, event.replyToken, await answerFeedback(env, event.postback.data))
  }
  if (event.type !== 'message') return

  const m = event.message
  // In a family group, only answer when someone tags the bot, so it doesn't reply to every message.
  if (inGroup) {
    if (m.type !== 'text' || !m.mention?.mentionees?.some((x) => x.isSelf)) return
    const typed = withoutBotMention(m)
    if (typedComment(typed)) return reply(token, event.replyToken, await answerComment(env, typedComment(typed)))
    if (commandOf(typed)) return reply(token, event.replyToken, await answerCommand(commandOf(typed), env, event, true))
    if (typed) return reply(token, event.replyToken, await checkText(typed, liffUrl, env))
    // "Reply" to a picture + tag the bot: check that picture only.
    if (m.quotedMessageId) return reply(token, event.replyToken, await checkQuoted(env, m.quotedMessageId, liffUrl))
    return reply(token, event.replyToken, [groupHowToMessage()])
  }

  // Short requests ("วิธีใช้" from the rich menu, "ขอเว็บแอปหน่อย") get a link, not a check.
  if (m.type === 'text' && commandOf(m.text)) {
    return reply(token, event.replyToken, await answerCommand(commandOf(m.text), env, event, false))
  }
  if (m.type === 'text' && typedComment(m.text)) {
    return reply(token, event.replyToken, await answerComment(env, typedComment(m.text)))
  }
  if (m.type === 'text') {
    await showLoading(token, event.source.userId)
    return reply(token, event.replyToken, await checkText(m.text, liffUrl, env))
  }
  if (m.type === 'image') return reply(token, event.replyToken, await checkImage(env, event, liffUrl))
  if (m.type === 'audio') return reply(token, event.replyToken, await checkVoice(env, event, liffUrl))
  if (m.type === 'video') return reply(token, event.replyToken, videoMessages(liffUrl))
  if (m.type === 'file') return reply(token, event.replyToken, mediaMessages(liffUrl))
  return reply(token, event.replyToken, [askTextMessage()])
}

// The web app (GitHub Pages / LIFF) asks for the AI reading here. Text is analysed and dropped, never stored.
const WEB_ORIGINS = ['https://jamesjem.github.io', 'http://localhost:5173', 'http://localhost:4173']

/** CORS, origin check and per-IP rate limit shared by the web API routes. Returns a Response to send back early, or null. */
async function webGuard(request, env, cors) {
  const origin = request.headers.get('origin') ?? ''
  cors['access-control-allow-origin'] = WEB_ORIGINS.includes(origin) ? origin : WEB_ORIGINS[0]
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (request.method !== 'POST' || !WEB_ORIGINS.includes(origin)) return new Response('forbidden', { status: 403, headers: cors })
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
  if (env.AI_LIMIT && !(await env.AI_LIMIT.limit({ key: ip })).success) {
    return Response.json({ limited: true }, { status: 429, headers: cors })
  }
  return null
}

const corsHeaders = (methods = 'POST, OPTIONS') => ({
  'access-control-allow-methods': methods,
  'access-control-allow-headers': 'content-type',
  vary: 'origin',
})

async function webAnalyze(request, env) {
  const cors = corsHeaders()
  const early = await webGuard(request, env, cors)
  if (early) return early
  let text = ''
  try {
    text = String((await request.json()).text ?? '').slice(0, 2000)
  } catch {
    return new Response('bad json', { status: 400, headers: cors })
  }
  return Response.json({ ai: await analyzeText(env.AI, text) }, { headers: cors })
}

// The web app sends a picture (raw bytes) when its file has no AI label. Checked and dropped, never stored.
async function webImage(request, env) {
  const cors = corsHeaders()
  const early = await webGuard(request, env, cors)
  if (early) return early
  const bytes = new Uint8Array(await request.arrayBuffer())
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) return new Response('bad image', { status: 400, headers: cors })
  return Response.json({ genai: await aiImageScore(env, bytes) }, { headers: cors })
}

// One web app open: random visitor id from the browser cookie, which page, inside LINE or not.
async function webVisit(request, env) {
  const cors = corsHeaders()
  const early = await webGuard(request, env, cors)
  if (early) return early
  let body
  try {
    body = await request.json()
  } catch {
    return new Response('bad json', { status: 400, headers: cors })
  }
  const saved = await saveVisit(env.DB, body)
  return Response.json({ saved }, { status: saved ? 200 : 400, headers: cors })
}

// The web app's 👍/👎 and comment box. Only the verdict colour, the vote and the comment are kept.
async function webFeedback(request, env) {
  const cors = corsHeaders()
  const early = await webGuard(request, env, cors)
  if (early) return early
  let body
  try {
    body = await request.json()
  } catch {
    return new Response('bad json', { status: 400, headers: cors })
  }
  const saved = await saveFeedback(env.DB, { ...body, channel: 'web' })
  return Response.json({ saved }, { status: saved ? 200 : 400, headers: cors })
}

// The web app's search of our fact-check index (bot/src/factcheck.js).
async function webFactcheck(request, env) {
  const cors = corsHeaders()
  const early = await webGuard(request, env, cors)
  if (early) return early
  let text = ''
  let min
  try {
    const body = await request.json()
    text = String(body.text ?? '').slice(0, 1000)
    // scripts/eval-factchecks.mjs asks for raw scores (lower cut-off, no judge); this never changes a verdict
    if (Number.isFinite(body.min)) min = Math.min(0.95, Math.max(0.3, body.min))
  } catch {
    return new Response('bad json', { status: 400, headers: cors })
  }
  return Response.json({ matches: text.trim() ? await searchIndex(env, text, min === undefined ? {} : { min, judge: false }) : [] }, { headers: cors })
}

// The family stats page (?tab=family&t=<token>). GET, so not webGuard (which is POST-only); same origins and rate limit.
async function webFamily(request, env) {
  const cors = corsHeaders('GET, OPTIONS')
  const origin = request.headers.get('origin') ?? ''
  cors['access-control-allow-origin'] = WEB_ORIGINS.includes(origin) ? origin : WEB_ORIGINS[0]
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (request.method !== 'GET') return new Response('method not allowed', { status: 405, headers: cors })
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
  if (env.AI_LIMIT && !(await env.AI_LIMIT.limit({ key: ip })).success) return Response.json({ ok: false, limited: true }, { status: 429, headers: cors })
  let stats = null
  try {
    stats = await statsFor(env.DB, new URL(request.url).searchParams.get('t'))
  } catch (e) {
    console.error('family stats failed', String(e))
    return Response.json({ ok: false }, { status: 500, headers: cors })
  }
  return Response.json(stats ?? { ok: false }, { status: stats ? 200 : 404, headers: { ...cors, 'cache-control': 'no-store' } })
}

// Cron jobs, also fired by hand for the demo: POST /api/quiz/run?job=morning|evening|weekly with header x-admin-key.
const JOBS = {
  morning: (env) => morningPush(env),
  evening: (env) => eveningPush(env, { weekly: false }),
  weekly: (env) => eveningPush(env, { weekly: true }),
}

const isAdmin = (request, env) => {
  const key = request.headers.get('x-admin-key') ?? ''
  return !!env.ADMIN_KEY && request.method === 'POST' && key.length === env.ADMIN_KEY.length && key === env.ADMIN_KEY
}

async function runJob(request, env) {
  if (!isAdmin(request, env)) return new Response('not found', { status: 404 })
  const job = JOBS[new URL(request.url).searchParams.get('job')]
  if (!job) return Response.json({ ok: false, jobs: Object.keys(JOBS) }, { status: 400 })
  return Response.json({ ok: true, result: await job(env) })
}

// One-time setup: POST /api/richmenu?bot=family|main with header x-admin-key.
async function setRichMenu(request, env) {
  if (!isAdmin(request, env)) return new Response('not found', { status: 404 })
  const bot = new URL(request.url).searchParams.get('bot')
  const token = bot === 'family' ? env.FAMILY_CHANNEL_ACCESS_TOKEN : bot === 'main' ? env.LINE_CHANNEL_ACCESS_TOKEN : null
  if (!token) return Response.json({ ok: false, bots: ['family', 'main'] }, { status: 400 })
  try {
    return Response.json({ ok: true, ...(await installMenu(token, bot)) })
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 502 })
  }
}

export default {
  // 0 1 * * * = 08:00 Thai (morning question), 0 13 * * * = 20:00 Thai (family log; Sunday = weekly summary).
  async scheduled(event, env, ctx) {
    const job = event.cron === '0 1 * * *' ? JOBS.morning : event.cron === '0 13 * * *' ? (e) => eveningPush(e) : null
    if (!job) return console.warn('unknown cron', event.cron)
    ctx.waitUntil(job(env).catch((e) => console.error('cron failed', event.cron, String(e))))
  },

  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname
    if (path === '/family') return familyWebhook(request, env, ctx)
    if (path === '/api/family') return webFamily(request, env)
    if (path === '/api/quiz/run') return runJob(request, env)
    if (path === '/api/richmenu') return setRichMenu(request, env)
    if (path === '/api/analyze') return webAnalyze(request, env)
    if (path === '/api/image') return webImage(request, env)
    if (path === '/api/feedback') return webFeedback(request, env)
    if (path === '/api/visit') return webVisit(request, env)
    if (path === '/api/factcheck') return webFactcheck(request, env)
    if (request.method !== 'POST') return new Response('เช็กก่อนส่ง LINE bot is running', { status: 200 })
    const body = await request.text()
    if (!(await verifySignature(body, request.headers.get('x-line-signature'), env.LINE_CHANNEL_SECRET))) {
      // Diagnose setup mistakes without logging the secret itself (a LINE channel secret is 32 chars).
      console.warn('bad signature', { secretLength: env.LINE_CHANNEL_SECRET?.length ?? 0, hasSignature: request.headers.has('x-line-signature') })
      return new Response('bad signature', { status: 401 })
    }
    let events = []
    try {
      events = JSON.parse(body).events ?? []
    } catch {
      return new Response('bad json', { status: 400 })
    }
    // Answer LINE right away; do the (slow) searching in the background.
    ctx.waitUntil(
      Promise.allSettled(events.map((e) => handleEvent(e, env))).then((rs) =>
        rs.filter((r) => r.status === 'rejected').forEach((r) => console.error('event failed', r.reason)),
      ),
    )
    return new Response('ok')
  },
}
