// Web app → the bot's /api/analyze (Workers AI). Any failure, timeout or rate limit = no AI opinion.
import { parseAiReply } from './ai.js'

export const BOT_URL = import.meta.env.VITE_BOT_URL || 'https://check-before-send-bot.checkbot-2569.workers.dev'

export async function analyzeOnline(text, { timeoutMs = 9000 } = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${BOT_URL}/api/analyze`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 2000) }),
      signal: ctrl.signal,
    })
    if (!res.ok) return null
    const { ai } = await res.json()
    return ai ? parseAiReply(ai) : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const MAX_UPLOAD = 8 * 1024 * 1024 // same cap as the bot

/** Big photos are shrunk on the phone first, so they upload fast and fit the bot's limit. */
async function uploadable(file) {
  if (file.size <= MAX_UPLOAD) return file
  const img = await createImageBitmap(file)
  const k = Math.min(1, 2048 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * k)
  canvas.height = Math.round(img.height * k)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  return new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.9))
}

/** The bot's /api/image (Sightengine). Returns { score, likely } or null when there is no opinion. */
export async function checkImageOnline(file, { timeoutMs = 15000 } = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${BOT_URL}/api/image`, { method: 'POST', body: await uploadable(file), signal: ctrl.signal })
    if (!res.ok) return null
    return (await res.json()).genai ?? null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** 👍/👎 and an optional comment on a result. Only the verdict colour, vote and comment are sent, never the checked text. */
export async function sendFeedback({ verdict, vote = null, comment = '' }) {
  try {
    const res = await fetch(`${BOT_URL}/api/feedback`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ verdict, vote, comment }),
    })
    return res.ok
  } catch {
    return false
  }
}

const VISITOR_COOKIE = 'cbs_vid'

/** Random id kept in a first-party cookie for a year, so we can count people, not page loads. */
export function visitorId(doc = document) {
  const found = doc.cookie.match(new RegExp(`(?:^|; )${VISITOR_COOKIE}=([a-z0-9]{16,40})`))
  if (found) return found[1]
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')
  doc.cookie = `${VISITOR_COOKIE}=${id}; max-age=31536000; path=/; SameSite=Lax; Secure`
  return id
}

/** Counts one app open (bot /api/visit). Fire and forget: never blocks or breaks the app. */
export function sendVisit(page) {
  try {
    const app = /\bLine\//i.test(navigator.userAgent) ? 'line' : 'web'
    fetch(`${BOT_URL}/api/visit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ visitor: visitorId(), page, app }),
      keepalive: true,
    }).catch(() => {})
  } catch {
    /* no cookies or no network: skip counting */
  }
}

/** Our fact-check index (bot /api/factcheck): fact-checks that mean the same as text. Any failure = none. */
export async function searchIndexOnline(text, { timeoutMs = 8000 } = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${BOT_URL}/api/factcheck`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 1000) }),
      signal: ctrl.signal,
    })
    return res.ok ? ((await res.json()).matches ?? []) : []
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}
