// Web app → the bot's /api/analyze (Workers AI). Any failure, timeout or rate limit = no AI opinion.
import { parseAiReply } from './ai.js'

const BOT_URL = import.meta.env.VITE_BOT_URL || 'https://check-before-send-bot.checkbot-2569.workers.dev'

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
