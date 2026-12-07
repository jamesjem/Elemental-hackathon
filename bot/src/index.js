// LINE webhook: people forward a suspicious message to the bot and get a verdict back.
// Reuses the web app's rules, fact-check search and verdict logic (single source of truth).
import { checkRules, highlight, rulesFromIds } from '../../web/src/lib/rules.js'
import { searchAll } from '../../web/src/lib/sources.js'
import { decide } from '../../web/src/lib/verdict.js'
import { getContent, reply, showLoading, verifySignature } from './line.js'
import { readImageText } from './ocr.js'
import { askTextMessage, imageReadMessage, groupHowToMessage, quotedTextHowToMessage, groupWelcomeMessage, mediaMessages, pickMessages, resultMessage, welcomeMessages } from './messages.js'

const SOURCES = {
  c: { name: 'Cofact ประเทศไทย', url: (id) => `https://cofact.org/article/${id}` },
  a: { name: 'ศูนย์ต่อต้านข่าวปลอม (AFNC)', url: (id) => `https://www.antifakenewscenter.com/?p=${id}` },
}

/** Postback data: the chosen fact-check (if any) + which weak rules fired. Fits LINE's 300-char limit. */
function encodePick(match, signalIds) {
  const q = new URLSearchParams({ k: 'pick', r: signalIds.join(',') })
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
  return { rules, match }
}

export async function checkText(input, liffUrl) {
  const rules = checkRules(input)
  const ids = [...rules.strong, ...rules.signals].map((r) => r.id)
  const parts = highlight(input, ids)
  if (!rules.strong.length) {
    const { matches } = await searchAll(input)
    if (matches.length) return pickMessages(matches, (m) => encodePick(m, rules.signals.map((r) => r.id)))
  }
  return [resultMessage(decide(rules, null), { parts, liffUrl })]
}

async function checkImageText(env, text, liffUrl) {
  if (!text) return mediaMessages(liffUrl)
  const result = await checkText(text, liffUrl)
  return [imageReadMessage(text), ...result].slice(0, 5) // LINE allows 5 messages per reply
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
  return checkImageText(env, bytes ? await readSafely(env, bytes) : '', liffUrl)
}

/** In a group: the tagged message quotes another one. Only pictures can be downloaded. */
export async function checkQuoted(env, quotedId, liffUrl) {
  let bytes
  try {
    bytes = await getContent(env.LINE_CHANNEL_ACCESS_TOKEN, quotedId)
  } catch {
    return [quotedTextHowToMessage()] // quoted a text message (its text isn't available to bots) or an expired picture
  }
  return checkImageText(env, await readSafely(env, bytes), liffUrl)
}

export function answerPick(data, liffUrl) {
  const { rules, match } = decodePick(data)
  const v = decide(rules, match)
  return [resultMessage(v.basis === 'source' ? { ...v, source: match } : v, { liffUrl })]
}

/** Text without the @mentions of the bot (LINE gives their position and length). */
function withoutBotMention(m) {
  const own = (m.mention?.mentionees ?? []).filter((x) => x.isSelf).sort((a, b) => b.index - a.index)
  let t = m.text
  for (const x of own) t = t.slice(0, x.index) + t.slice(x.index + x.length)
  return t.trim()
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
  if (event.type !== 'message') return

  const m = event.message
  // In a family group, only answer when someone tags the bot, so it doesn't reply to every message.
  if (inGroup) {
    if (m.type !== 'text' || !m.mention?.mentionees?.some((x) => x.isSelf)) return
    const typed = withoutBotMention(m)
    if (typed) return reply(token, event.replyToken, await checkText(typed, liffUrl))
    // "Reply" to a picture + tag the bot: check that picture only.
    if (m.quotedMessageId) return reply(token, event.replyToken, await checkQuoted(env, m.quotedMessageId, liffUrl))
    return reply(token, event.replyToken, [groupHowToMessage()])
  }

  if (m.type === 'text') {
    await showLoading(token, event.source.userId)
    return reply(token, event.replyToken, await checkText(m.text, liffUrl))
  }
  if (m.type === 'image') return reply(token, event.replyToken, await checkImage(env, event, liffUrl))
  if (['video', 'audio', 'file'].includes(m.type)) return reply(token, event.replyToken, mediaMessages(liffUrl))
  return reply(token, event.replyToken, [askTextMessage()])
}

export default {
  async fetch(request, env, ctx) {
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
