// The AI reading (Workers AI). Any failure or slow answer just means "no AI opinion".
import { AI_PROMPT, parseAiReply } from '../../web/src/lib/ai.js'

const MODEL = '@cf/meta/llama-4-scout-17b-16e-instruct' // tested best on Thai scam/normal messages
const MAX_CHARS = 2000
const TIMEOUT_MS = 9000

export async function analyzeText(ai, text) {
  if (!ai || !text?.trim()) return null
  const run = ai.run(MODEL, {
    messages: [
      { role: 'system', content: AI_PROMPT },
      { role: 'user', content: `Message:\n"""\n${text.slice(0, MAX_CHARS)}\n"""` },
    ],
    max_tokens: 300,
    temperature: 0.1,
  })
  const timeout = new Promise((ok) => setTimeout(() => ok(null), TIMEOUT_MS))
  try {
    const out = await Promise.race([run, timeout])
    return out ? parseAiReply(out.response) : null
  } catch (e) {
    console.error('analyze failed', String(e))
    return null
  }
}

const WHISPER = '@cf/openai/whisper-large-v3-turbo'

/** Voice message → Thai text ('' if nothing clear was said). */
export async function transcribe(ai, bytes) {
  let bin = ''
  const u8 = new Uint8Array(bytes)
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  const out = await ai.run(WHISPER, { audio: btoa(bin), language: 'th' })
  return clearThai((out?.text ?? '').trim())
}

/** Whisper's Thai is shaky: drop transcripts that mix in other scripts or are mostly Latin gibberish. */
export function clearThai(text) {
  const letters = text.replace(/[\s\d\p{P}]/gu, '')
  if (letters.length < 8) return ''
  if (/[\p{Script=Han}\p{Script=Hangul}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return ''
  const thai = (letters.match(/[\u0E00-\u0E7F]/g) ?? []).length
  return thai / letters.length >= 0.85 ? text : ''
}
